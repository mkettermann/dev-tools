export type Terminal = 'powershell' | 'unix';

export type Endereco =
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'erro'; readonly mensagem: string }
  | { readonly tipo: 'url'; readonly url: string; readonly host: string; readonly ehIp: boolean };

export interface Resposta {
  readonly status: number;
  /** Nomes em minúsculas, na ordem recebida. Um nome pode se repetir. */
  readonly cabecalhos: readonly (readonly [nome: string, valor: string])[];
  /** Marcas achadas no corpo de um erro. O corpo não é guardado. */
  readonly assinaturas: readonly Assinatura[];
}

export type Assinatura = 'sensedia-chave-invalida' | 'akamai-referencia';

/** O que se sabe de uma consulta, venha de onde vier. */
export interface Coleta {
  /** Quem fez a consulta: o terminal da pessoa ou o servidor da API. */
  readonly origem: 'terminal' | 'api';
  /** Do nome consultado ao último para onde o DNS apontou. */
  readonly nomes: readonly string[];
  readonly ips: readonly string[];
  readonly nomeInexistente: boolean;
  /** Uma por redirecionamento. A última é a definitiva. */
  readonly respostas: readonly Resposta[];
  /** Milissegundos acumulados até cada fase. */
  readonly tempos: Readonly<Record<string, number | null>>;
  readonly ipQueRespondeu: string;
  readonly falha: {
    readonly motivo: string;
    /** A conexão não abriu ou caiu, então a falha pode estar antes do primeiro ponto do caminho. */
    readonly naConexao: boolean;
  } | null;
  /** Só a API informa. */
  readonly consulta?: Pick<DiagnosticoDaApi, 'url' | 'consultadoEm' | 'certificado'>;
}

/** Resposta de `diagnostico-url` na API MasterKey. */
export interface DiagnosticoDaApi {
  /** A URL consultada, sem query string nem fragmento. */
  readonly url: string;
  /** Pode ter até 30 segundos: a API guarda o resultado por esse tempo. */
  readonly consultadoEm: string;
  readonly nomes: readonly string[];
  readonly ips: readonly string[];
  readonly nomeInexistente: boolean;
  readonly respostas: readonly Resposta[];
  readonly tempos: Readonly<
    Record<'dns' | 'tcp' | 'tls' | 'resposta' | 'total', number | null> & { ip: string | null }
  >;
  readonly certificado: {
    readonly emissor: string | null;
    readonly validoAte: string | null;
  } | null;
  readonly erro: {
    readonly fase: 'dns' | 'tcp' | 'tls' | 'resposta';
    readonly codigo: string;
  } | null;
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

/** Por que a API não aceita este endereço, ou vazio. Um destino interno só ela reconhece, ao consultar o DNS. */
export function recusaDaApi(endereco: Endereco): string {
  if (endereco.tipo !== 'url') {
    return '';
  }
  // O navegador retira da URL a porta que é a padrão do protocolo.
  if (!['', '80', '443'].includes(new URL(endereco.url).port)) {
    return 'A API só consulta as portas 80 e 443. Para outra porta, use o seu terminal.';
  }
  return semQuery(endereco.url).length > 2048 ? 'O endereço passa de 2048 caracteres.' : '';
}

/** Caminho da consulta na API. O que vem depois de `?` pode ter um token e nem sai do navegador. */
export function caminhoDoDiagnostico(url: string): string {
  return `diagnostico-url?url=${encodeURIComponent(semQuery(url))}`;
}

function semQuery(url: string): string {
  return url.replace(/[?#].*$/s, '');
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

  const tempos: Record<string, number> = {};
  let ipQueRespondeu = '';
  const linhaTempos = /^TEMPOS (.+)$/m.exec(linhas.join('\n'))?.[1] ?? '';
  for (const [, nome, valor] of linhaTempos.matchAll(/(\w+)=(\S+)/g)) {
    if (nome === 'ip') {
      ipQueRespondeu = valor;
    } else {
      tempos[nome] = Math.round(Number(valor) * 1000);
    }
  }
  const falha = /^curl(?:\.exe)?: \((\d+)\) *(.*)$/m.exec(linhas.join('\n'));

  const vazia = !dns.nomes.length && !dns.ips.length && !dns.nomeInexistente && !respostas.length;
  if (vazia && !falha) {
    return null;
  }
  return {
    origem: 'terminal',
    ...dns,
    respostas,
    tempos,
    ipQueRespondeu,
    falha: falha && {
      motivo: FALHAS_CURL[Number(falha[1])] ?? `O curl falhou: ${falha[2].trim()}`,
      naConexao: [7, 28, 35, 52, 56].includes(Number(falha[1])),
    },
  };
}

export function lerDiagnostico(dados: DiagnosticoDaApi): Coleta {
  const { nomes, ips, nomeInexistente, respostas, erro } = dados;
  const { ip, ...tempos } = dados.tempos;
  return {
    origem: 'api',
    nomes,
    ips,
    nomeInexistente,
    respostas,
    tempos,
    ipQueRespondeu: ip ?? '',
    falha: erro && {
      motivo: `${explicarFalha(erro)} Código: ${erro.codigo}.`,
      naConexao: erro.fase !== 'dns' && !Object.hasOwn(FALHAS_DA_API, erro.codigo),
    },
    consulta: dados,
  };
}

/** Falhas em que o destino foi alcançado, ou em que a própria API parou. */
const FALHAS_DA_API: Readonly<Record<string, string>> = {
  DESTINO_NAO_PERMITIDO:
    'O redirecionamento leva a um endereço que a API não consulta, como um interno.',
  REDIRECIONAMENTOS_DEMAIS: 'A URL redireciona mais vezes do que a API acompanha.',
  LOCATION_INVALIDO: 'O redirecionamento aponta para um endereço inválido.',
  CERT_HAS_EXPIRED: 'O certificado do site está vencido.',
  CERT_NOT_YET_VALID: 'O certificado do site ainda não começou a valer.',
  ERR_TLS_CERT_ALTNAME_INVALID: 'O certificado do site é de outro domínio.',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'O certificado do site não vem de uma autoridade reconhecida.',
  SELF_SIGNED_CERT_IN_CHAIN: 'O certificado do site não vem de uma autoridade reconhecida.',
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: 'O site não enviou a cadeia completa do certificado.',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'O site não enviou a cadeia completa do certificado.',
};

function explicarFalha({ fase, codigo }: NonNullable<DiagnosticoDaApi['erro']>): string {
  if (Object.hasOwn(FALHAS_DA_API, codigo)) {
    return FALHAS_DA_API[codigo];
  }
  const demorou = codigo === 'ETIMEDOUT';
  switch (fase) {
    case 'dns':
      return demorou
        ? 'O DNS não respondeu a tempo.'
        : 'O DNS não encontrou um IP para o domínio. Se ele for interno, use o seu terminal, na rede ou VPN da empresa.';
    case 'tcp':
      return codigo === 'ECONNREFUSED'
        ? 'A conexão foi recusada.'
        : 'A conexão não chegou ao primeiro ponto do caminho.';
    case 'tls':
      return 'A conexão segura (TLS) falhou.';
    case 'resposta':
      return demorou
        ? 'A conexão abriu, mas a resposta não veio a tempo.'
        : 'A conexão caiu antes do fim da resposta.';
  }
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
  return respostas.map(({ corpo, ...resposta }) => ({
    ...resposta,
    assinaturas: resposta.status >= 400 ? acharAssinaturas(corpo) : [],
  }));
}

function acharAssinaturas(corpo: string): Assinatura[] {
  return [
    ...(ERRO_SENSEDIA.test(corpo) ? (['sensedia-chave-invalida'] as const) : []),
    ...(ERRO_AKAMAI.test(corpo) ? (['akamai-referencia'] as const) : []),
  ];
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
  (resposta.assinaturas.includes('akamai-referencia') ||
    valores(resposta, 'server').some(ehServidorAkamai));
const erroDaSensedia = (resposta: Resposta | undefined) =>
  !!resposta?.assinaturas.includes('sensedia-chave-invalida');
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
  if (final?.assinaturas.includes('akamai-referencia')) {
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
  { origem, falha, nomeInexistente }: Coleta,
  final: Resposta | undefined,
  etapas: readonly Etapa[],
): Analise['diagnostico'] {
  const akamaiNoCaminho = etapas[1].certeza === 'confirmado';
  if (falha) {
    const [rede, conselho] =
      origem === 'api'
        ? ['o servidor da API', 'Compare com o seu terminal.']
        : ['a sua rede', 'Teste de outra rede.'];
    const onde =
      !final && akamaiNoCaminho && falha.naConexao
        ? ` O DNS aponta para a Akamai: a falha está entre ${rede} e ela, ou no que ela esperava. ${conselho}`
        : '';
    return { tom: 'error', texto: falha.motivo + onde };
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
  const { respostas, tempos, consulta } = coleta;
  const certificado = consulta?.certificado;
  const destinos = respostas
    .slice(0, -1)
    .map((resposta) => `${resposta.status} → ${valores(resposta, 'location')[0] ?? '?'}`);
  const duracoes = TEMPOS.filter(([chave]) => tempos[chave]).map(
    ([chave, rotulo]) => `${rotulo} ${tempos[chave]} ms`,
  );
  const origem = temposDaOrigem(final);
  return [
    { rotulo: 'URL consultada', valor: consulta?.url ?? '' },
    { rotulo: 'Consultada em', valor: formatarData(consulta?.consultadoEm, 'medium') },
    { rotulo: 'Status final', valor: final ? String(final.status) : '' },
    { rotulo: 'Redirecionamentos', valor: destinos.join('; ') },
    { rotulo: 'IP que respondeu', valor: coleta.ipQueRespondeu },
    { rotulo: 'Tempo acumulado até cada fase', valor: duracoes.join(', ') },
    {
      rotulo: 'Tempo da origem em cada passagem pela borda',
      valor: origem.map((tempo) => `${tempo} ms`).join(', '),
    },
    { rotulo: 'Referência da Akamai (Akamai-GRN)', valor: valores(final, 'akamai-grn')[0] ?? '' },
    { rotulo: 'Emissor do certificado', valor: certificado?.emissor ?? '' },
    { rotulo: 'Certificado válido até', valor: formatarData(certificado?.validoAte) },
  ].filter(({ valor }) => valor);
}

function formatarData(iso: string | null | undefined, timeStyle?: 'medium'): string {
  return iso
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle }).format(new Date(iso))
    : '';
}
