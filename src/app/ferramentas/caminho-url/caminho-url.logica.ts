export type Terminal = 'powershell' | 'unix';

export type Endereco =
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'erro'; readonly mensagem: string }
  | { readonly tipo: 'url'; readonly url: string; readonly host: string; readonly ehIp: boolean };

export interface Resposta {
  readonly status: number;
  /** Nomes em minúsculas, na ordem recebida. Um nome pode se repetir. */
  readonly cabecalhos: readonly (readonly [nome: string, valor: string])[];
  readonly corpo: string;
}

/** O que se sabe de uma consulta, venha de onde vier. */
export interface Coleta {
  /** Do nome consultado ao último para onde o DNS apontou. */
  readonly nomes: readonly string[];
  readonly ips: readonly string[];
  readonly nomeInexistente: boolean;
  /** Uma por redirecionamento. A última é a definitiva. */
  readonly respostas: readonly Resposta[];
  readonly tempos: Readonly<Record<string, string>>;
  readonly erroCurl: { readonly codigo: number; readonly mensagem: string } | null;
}

export type Certeza = 'confirmado' | 'provavel' | 'sem-evidencia' | 'falhou';

export interface Etapa {
  readonly nome: 'DNS' | 'Akamai' | 'Sensedia' | 'Servidor';
  readonly certeza: Certeza;
  readonly pistas: readonly string[];
}

export interface Analise {
  readonly diagnostico: { readonly tom: 'success' | 'warning' | 'error'; readonly texto: string };
  readonly etapas: readonly Etapa[];
  readonly detalhes: readonly { readonly rotulo: string; readonly valor: string }[];
}

const DNS_AKAMAI =
  /\.(?:edgekey(?:-staging)?|edgesuite(?:-staging)?|akamaiedge(?:-staging)?|akamai|akamaized|akamaihd)\.net$/i;
const DNS_SENSEDIA = /\.sensedia(?:-eng)?\.com(?:\.br)?$/i;
/** Texto do erro de chave inválida, publicado na documentação da Sensedia. */
const ERRO_SENSEDIA = /identified by .{1,120} is invalid\. Check docs\.sensedia\.com/i;
const ERRO_AKAMAI = /Reference\s*(?:#|&#35;)\s*[0-9a-f]+(?:\.|&#46;)[0-9a-f]+/i;

export function lerUrl(texto: string): Endereco {
  const limpo = texto.trim();
  if (!limpo) {
    return { tipo: 'vazio' };
  }
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(limpo) ? limpo : `https://${limpo}`);
  } catch {
    return erro('Este endereço não é válido. Use algo como https://www.example.com/pagina.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return erro('Só endereços http e https podem ser analisados.');
  }
  if (url.username || url.password) {
    return erro('Retire o usuário e a senha do endereço.');
  }
  const ehIp = /^\[[\da-f:.]+\]$|^\d+(?:\.\d+){3}$/i.test(url.hostname);
  // O nome entra em um comando de terminal: nada além de letras, números, ponto, hífen e sublinhado.
  if (!ehIp && !/^[a-z\d_](?:[a-z\d._-]*[a-z\d_.])?$/i.test(url.hostname)) {
    return erro('O domínio tem um caractere que não é aceito.');
  }
  url.hash = '';
  return { tipo: 'url', url: url.href.replaceAll("'", '%27'), host: url.hostname, ehIp };
}

function erro(mensagem: string): Endereco {
  return { tipo: 'erro', mensagem };
}

/** Comandos que coletam o DNS e a resposta. A URL vai entre aspas simples, que os dois terminais leem sem interpretar. */
export function montarComando(endereco: Endereco, terminal: Terminal, comCorpo: boolean): string {
  if (endereco.tipo !== 'url') {
    return '';
  }
  const [curl, descarte] = terminal === 'powershell' ? ['curl.exe', 'NUL'] : ['curl', '/dev/null'];
  const saida = comCorpo ? '-i' : `-D - -o ${descarte}`;
  const tempos =
    '\\nTEMPOS dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ' +
    'resposta=%{time_starttransfer} total=%{time_total} ip=%{remote_ip}\\n';
  return [
    ...(endereco.ehIp ? [] : [`nslookup '${endereco.host}'`]),
    // `-g` impede que o curl trate colchetes e chaves da URL como uma lista de endereços.
    `${curl} -gsSL --max-time 30 ${saida} -w '${tempos}' '${endereco.url}'`,
  ].join('\n');
}

/** Lê a saída do `nslookup`, do `dig` e do `curl`, em qualquer combinação. Devolve `null` se não reconhecer nada. */
export function lerSaida(texto: string): Coleta | null {
  // O `curl -v` marca os cabeçalhos recebidos com "< ".
  const linhas = texto.split(/\r?\n/).map((linha) => linha.replace(/^< ?/, ''));
  const inicio = linhas.findIndex((linha) => INICIO_RESPOSTA.test(linha));
  const dns = lerDns(inicio < 0 ? linhas : linhas.slice(0, inicio));
  const respostas = inicio < 0 ? [] : lerRespostas(linhas.slice(inicio));

  const tempos: Record<string, string> = {};
  const linhaTempos = /^TEMPOS (.+)$/m.exec(linhas.join('\n'))?.[1] ?? '';
  for (const [, nome, valor] of linhaTempos.matchAll(/(\w+)=(\S+)/g)) {
    tempos[nome] = valor;
  }
  const falha = /^curl(?:\.exe)?: \((\d+)\) *(.*)$/m.exec(linhas.join('\n'));
  const erroCurl = falha ? { codigo: Number(falha[1]), mensagem: falha[2].trim() } : null;

  const vazia = !dns.nomes.length && !dns.ips.length && !dns.nomeInexistente && !respostas.length;
  return vazia && !erroCurl ? null : { ...dns, respostas, tempos, erroCurl };
}

const INICIO_RESPOSTA = /^HTTP\/[\d.]+ (\d{3})(?: |$)/;

function lerRespostas(linhas: readonly string[]): Resposta[] {
  const respostas: { status: number; cabecalhos: [string, string][]; corpo: string }[] = [];
  let atual: (typeof respostas)[number] | null = null;
  let noCorpo = false;
  for (const linha of linhas) {
    const inicio = INICIO_RESPOSTA.exec(linha);
    if (inicio) {
      atual = { status: Number(inicio[1]), cabecalhos: [], corpo: '' };
      noCorpo = false;
      // As 1xx são avisos, e "Connection established" é de um proxy da rede de quem consultou.
      if (atual.status >= 200 && !/connection established/i.test(linha)) {
        respostas.push(atual);
      }
    } else if (atual && !noCorpo) {
      const cabecalho = /^([\w!#$%&'*+.^`|~-]+):\s*(.*)$/.exec(linha);
      if (cabecalho) {
        atual.cabecalhos.push([cabecalho[1].toLowerCase(), cabecalho[2].trim()]);
      } else if (!linha.trim()) {
        noCorpo = true;
      }
    } else if (atual && !/^(?:TEMPOS |curl(?:\.exe)?: \()/.test(linha)) {
      atual.corpo += `${linha}\n`;
    }
  }
  return respostas;
}

function lerDns(linhas: readonly string[]): Pick<Coleta, 'nomes' | 'ips' | 'nomeInexistente'> {
  const cadeia: string[] = [];
  const apelidos: string[] = [];
  const ips: string[] = [];
  let nomeFinal = '';
  let lista: 'ips' | 'apelidos' | null = null;
  const limpar = (nome: string) => nome.replace(/\.$/, '').toLowerCase();

  for (const linha of linhas) {
    // `a canonical name = b.` no nslookup do Linux e do macOS; `a. 300 IN CNAME b.` no dig.
    const canonico =
      /^(\S+)\s+canonical name = (\S+)/i.exec(linha) ??
      /^(\S+)\s+\d+\s+IN\s+CNAME\s+(\S+)/i.exec(linha);
    const registro = /^(\S+)\s+\d+\s+IN\s+(?:A|AAAA)\s+(\S+)/i.exec(linha);
    const nome = /^(?:Name|Nome):\s*(\S+)/i.exec(linha);
    const enderecos = /^Address(?:es)?:\s*(\S+)/i.exec(linha);
    const aliases = /^Aliases:\s*(\S+)/i.exec(linha);
    const continuacao = /^\s+(\S+)\s*$/.exec(linha);
    if (canonico) {
      cadeia.push(limpar(canonico[1]), limpar(canonico[2]));
    } else if (registro) {
      nomeFinal = limpar(registro[1]);
      ips.push(registro[2]);
    } else if (nome) {
      nomeFinal = limpar(nome[1]);
      lista = null;
    } else if (enderecos) {
      // Antes do primeiro nome, o endereço é o do servidor de DNS usado na consulta.
      lista = nomeFinal ? 'ips' : null;
      if (nomeFinal) {
        ips.push(enderecos[1]);
      }
    } else if (aliases) {
      lista = 'apelidos';
      apelidos.push(limpar(aliases[1]));
    } else if (continuacao && lista) {
      if (lista === 'ips') {
        ips.push(continuacao[1]);
      } else {
        apelidos.push(limpar(continuacao[1]));
      }
    } else {
      lista = null;
    }
  }
  const nomes = [...cadeia, ...apelidos, ...(nomeFinal ? [nomeFinal] : [])];
  return {
    nomes: [...new Set(nomes)],
    ips: [...new Set(ips)],
    nomeInexistente:
      !ips.length && linhas.some((linha) => /NXDOMAIN|Non-existent domain/i.test(linha)),
  };
}

export function analisar(coleta: Coleta): Analise {
  const final = coleta.respostas.at(-1);
  const etapas = [
    etapaDns(coleta),
    etapaAkamai(coleta, final),
    etapaSensedia(coleta, final),
    etapaServidor(final),
  ];
  return {
    diagnostico: diagnosticar(coleta, final, etapas),
    etapas,
    detalhes: detalhar(coleta, final),
  };
}

function valores(resposta: Resposta | undefined, nome: string): string[] {
  return resposta?.cabecalhos.filter(([item]) => item === nome).map(([, valor]) => valor) ?? [];
}

const erroDaAkamai = (resposta: Resposta | undefined) =>
  !!resposta &&
  resposta.status >= 400 &&
  (ERRO_AKAMAI.test(resposta.corpo) || valores(resposta, 'server').some(ehServidorAkamai));
const erroDaSensedia = (resposta: Resposta | undefined) =>
  !!resposta && resposta.status >= 400 && ERRO_SENSEDIA.test(resposta.corpo);
const ehServidorAkamai = (valor: string) => /^Akamai/i.test(valor);
/** Cabeçalho que o Application Insights acrescenta dentro da própria aplicação. */
const daAplicacao = (resposta: Resposta | undefined) =>
  valores(resposta, 'request-context').some((valor) => /appId=cid-v1:/i.test(valor));
const doCache = (resposta: Resposta | undefined) =>
  valores(resposta, 'server-timing').some((valor) => /cdn-cache;\s*desc="?HIT/i.test(valor)) ||
  valores(resposta, 'x-cache').some((valor) => /^TCP_\w*HIT/i.test(valor));

function etapaDns({ nomes, ips, nomeInexistente }: Coleta): Etapa {
  if (nomeInexistente) {
    return { nome: 'DNS', certeza: 'falhou', pistas: ['O domínio não existe neste DNS.'] };
  }
  const pistas = [
    ...(nomes.length > 1 ? [`${nomes.join(' → ')}.`] : []),
    ...(ips.length ? [`Aponta para ${ips.join(', ')}.`] : []),
  ];
  return { nome: 'DNS', certeza: pistas.length ? 'confirmado' : 'sem-evidencia', pistas };
}

function etapaAkamai({ nomes }: Coleta, final: Resposta | undefined): Etapa {
  const pistas: string[] = [];
  const nome = nomes.find((item) => DNS_AKAMAI.test(item));
  if (nome) {
    pistas.push(`O DNS aponta para ${nome}.`);
  }
  const cabecalhos = new Set(
    final?.cabecalhos
      .filter(
        ([item, valor]) =>
          /^(?:akamai-|x-akam)/.test(item) ||
          (item === 'server' && ehServidorAkamai(valor)) ||
          (item === 'server-timing' && /\bak_p\b/.test(valor)) ||
          (item === 'x-cache' && /akamai/i.test(valor)),
      )
      .map(([item]) => item),
  );
  if (cabecalhos.size) {
    pistas.push(`Cabeçalhos dela na resposta: ${[...cabecalhos].join(', ')}.`);
  }
  if (final && final.status >= 400 && ERRO_AKAMAI.test(final.corpo)) {
    pistas.push('A página de erro traz o número de referência dela.');
  }
  if (!pistas.length) {
    return { nome: 'Akamai', certeza: 'sem-evidencia', pistas };
  }
  const origem = temposDaOrigem(final);
  if (origem.length > 1) {
    pistas.push(
      `Há ${origem.length} grupos de tempo de borda e origem: a requisição parece ter passado por ela ${origem.length} vezes, com algo no meio, como um gateway.`,
    );
  }
  return { nome: 'Akamai', certeza: 'confirmado', pistas };
}

function etapaSensedia({ nomes }: Coleta, final: Resposta | undefined): Etapa {
  if (erroDaSensedia(final)) {
    const pistas = ['O corpo do erro traz o texto padrão dela, com “Check docs.sensedia.com”.'];
    return { nome: 'Sensedia', certeza: 'confirmado', pistas };
  }
  const pistas: string[] = [];
  const nome = nomes.find((item) => DNS_SENSEDIA.test(item));
  if (nome) {
    pistas.push(`O DNS aponta para ${nome}.`);
  }
  // Links e políticas de segurança citam endereços por onde a requisição não passou.
  const cabecalho = final?.cabecalhos.find(
    ([item, valor]) =>
      !/^(?:link|location|content-security-policy.*|set-cookie)$/.test(item) &&
      /sensedia/i.test(`${item} ${valor}`),
  );
  if (cabecalho) {
    pistas.push(`O cabeçalho ${cabecalho[0]} cita a Sensedia.`);
  }
  return { nome: 'Sensedia', certeza: pistas.length ? 'provavel' : 'sem-evidencia', pistas };
}

function etapaServidor(final: Resposta | undefined): Etapa {
  if (doCache(final)) {
    const pistas = ['A resposta veio do cache da Akamai: o servidor pode não ter sido consultado.'];
    return { nome: 'Servidor', certeza: 'sem-evidencia', pistas };
  }
  const pistas: string[] = [];
  if (daAplicacao(final)) {
    pistas.push('A aplicação se identificou pelo request-context, do Application Insights.');
  }
  // Um erro criado no caminho não prova que o servidor foi alcançado.
  if (!erroDaAkamai(final) && !erroDaSensedia(final)) {
    for (const nome of ['server', 'x-powered-by']) {
      const valor = valores(final, nome).find((item) => !ehServidorAkamai(item));
      if (valor) {
        pistas.push(`${nome}: ${valor} (pode ser de um intermediário).`);
      }
    }
    const origem = temposDaOrigem(final).at(-1);
    if (origem !== undefined) {
      pistas.push(`O que está atrás da borda respondeu em ${origem} ms.`);
    }
  }
  const certeza = daAplicacao(final) ? 'confirmado' : pistas.length ? 'provavel' : 'sem-evidencia';
  return { nome: 'Servidor', certeza, pistas };
}

/** Um valor por passagem: cada borda acrescenta o seu `origin; dur=` ao fim, então o último é o da borda mais próxima. */
function temposDaOrigem(resposta: Resposta | undefined): number[] {
  return valores(resposta, 'server-timing').flatMap((valor) =>
    [...valor.matchAll(/(?:^|,)\s*origin;\s*dur=([\d.]+)/gi)].map(([, tempo]) => Number(tempo)),
  );
}

const FALHAS_CURL: Readonly<Record<number, string>> = {
  5: 'O endereço do proxy da sua rede não foi encontrado.',
  6: 'O DNS não encontrou o domínio.',
  7: 'A conexão foi recusada ou não chegou ao primeiro ponto do caminho.',
  28: 'O tempo acabou antes de a resposta terminar.',
  35: 'A conexão segura (TLS) falhou.',
  52: 'A conexão abriu, mas nenhuma resposta veio.',
  56: 'A conexão caiu durante a resposta.',
  60: 'O certificado do site não foi aceito.',
};

function diagnosticar(
  { erroCurl, nomeInexistente }: Coleta,
  final: Resposta | undefined,
  etapas: readonly Etapa[],
): Analise['diagnostico'] {
  const akamaiNoCaminho = etapas[1].certeza === 'confirmado';
  if (erroCurl) {
    const motivo = FALHAS_CURL[erroCurl.codigo] ?? `O curl falhou: ${erroCurl.mensagem}`;
    const onde =
      !final && akamaiNoCaminho && [7, 28, 35, 52, 56].includes(erroCurl.codigo)
        ? ' O DNS aponta para a Akamai: a falha está entre a sua rede e ela, ou no que ela esperava. Teste de outra rede.'
        : '';
    return { tom: 'error', texto: motivo + onde };
  }
  if (nomeInexistente) {
    return {
      tom: 'error',
      texto: 'O DNS não encontrou o domínio. Se ele for interno, repita na rede ou VPN da empresa.',
    };
  }
  if (!final) {
    return {
      tom: 'warning',
      texto: 'Só o DNS foi informado. Cole também a saída do curl para ver o resto do caminho.',
    };
  }
  const status = `Status ${final.status}.`;
  if (final.status < 400) {
    return { tom: 'success', texto: `${status} A URL respondeu sem erro.` };
  }
  if (erroDaSensedia(final)) {
    return {
      tom: 'warning',
      texto: `${status} A Sensedia está no ar e recusou a chamada por falta de credencial válida.`,
    };
  }
  if (erroDaAkamai(final)) {
    return {
      tom: 'error',
      texto:
        final.status < 500
          ? `${status} A própria Akamai recusou a requisição: ela está no ar.`
          : `${status} A Akamai respondeu com um erro dela. Em geral, ela não conseguiu falar com o que está atrás.`,
    };
  }
  const tom = final.status < 500 ? 'warning' : 'error';
  if (daAplicacao(final)) {
    return { tom, texto: `${status} O erro veio da aplicação: o caminho até ela funcionou.` };
  }
  return { tom, texto: `${status} Não dá para afirmar qual ponto do caminho criou este erro.` };
}

const TEMPOS: readonly (readonly [chave: string, rotulo: string])[] = [
  ['dns', 'DNS'],
  ['tcp', 'conexão'],
  ['tls', 'TLS'],
  ['resposta', 'início da resposta'],
  ['total', 'total'],
];

function detalhar(coleta: Coleta, final: Resposta | undefined): Analise['detalhes'] {
  const { respostas, tempos } = coleta;
  const destinos = respostas
    .slice(0, -1)
    .map((resposta) => `${resposta.status} → ${valores(resposta, 'location')[0] ?? '?'}`);
  const duracoes = TEMPOS.filter(([chave]) => Number(tempos[chave]) > 0).map(
    ([chave, rotulo]) => `${rotulo} ${Math.round(Number(tempos[chave]) * 1000)} ms`,
  );
  const origem = temposDaOrigem(final);
  return [
    { rotulo: 'Status final', valor: final ? String(final.status) : '' },
    { rotulo: 'Redirecionamentos', valor: destinos.join('; ') },
    { rotulo: 'IP que respondeu', valor: tempos['ip'] ?? '' },
    { rotulo: 'Tempo acumulado até cada fase', valor: duracoes.join(', ') },
    {
      rotulo: 'Tempo da origem em cada passagem pela borda',
      valor: origem.map((tempo) => `${tempo} ms`).join(', '),
    },
    { rotulo: 'Referência da Akamai (Akamai-GRN)', valor: valores(final, 'akamai-grn')[0] ?? '' },
  ].filter(({ valor }) => valor);
}
