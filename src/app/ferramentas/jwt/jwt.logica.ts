export type Objeto = Readonly<Record<string, unknown>>;

/** Uma parte do token já decodificada. */
export interface Parte {
  readonly dados: Objeto;
  /** JSON indentado, com os números exatamente como vieram no token. */
  readonly json: string;
}

export type Leitura =
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'erro'; readonly mensagem: string }
  /** Token assinado: o conteúdo é legível por qualquer pessoa. */
  | {
      readonly tipo: 'jws';
      readonly token: string;
      readonly cabecalho: Parte;
      readonly conteudo: Parte;
    }
  /** Token criptografado: só o cabeçalho é legível. */
  | { readonly tipo: 'jwe'; readonly token: string; readonly cabecalho: Parte };

export interface Campo {
  readonly nome: string;
  readonly significado: string;
  readonly valor: string;
}

export type Tom = 'sucesso' | 'alerta' | 'erro' | 'neutro';

export interface Situacao {
  readonly tom: Tom;
  readonly mensagem: string;
}

/** Erro com texto pronto para mostrar ao usuário. */
class ErroLegivel extends Error {}

/** Remove o que costuma vir junto ao copiar: `Authorization:`, `Bearer`, aspas, espaços e quebras de linha. */
export function limparToken(texto: string): string {
  return texto
    .trim()
    .replace(/^authorization\s*:\s*/i, '')
    .replace(/^bearer\s+/i, '')
    .replace(/["'\s]/g, '');
}

export function lerToken(texto: string): Leitura {
  const token = limparToken(texto);
  if (!token) {
    return { tipo: 'vazio' };
  }
  const partes = token.split('.');
  if (partes.length !== 3 && partes.length !== 5) {
    return {
      tipo: 'erro',
      mensagem:
        'Um JWT tem três partes separadas por ponto (ou cinco, se for criptografado). ' +
        `Partes encontradas neste texto: ${partes.length}. Confira se o token foi copiado inteiro.`,
    };
  }
  try {
    const cabecalho = lerParte(partes[0], 'cabeçalho');
    return partes.length === 5
      ? { tipo: 'jwe', token, cabecalho }
      : { tipo: 'jws', token, cabecalho, conteudo: lerParte(partes[1], 'conteúdo') };
  } catch (erro) {
    return { tipo: 'erro', mensagem: mensagemDe(erro, 'Não foi possível ler o token.') };
  }
}

function lerParte(parte: string, nome: string): Parte {
  let texto: string;
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(deBase64Url(parte));
  } catch {
    throw new ErroLegivel(
      `O ${nome} do token não está em Base64URL válido. Confira se ele foi copiado inteiro.`,
    );
  }
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroLegivel(`O ${nome} do token não é um JSON válido.`);
  }
  if (!ehObjeto(dados)) {
    throw new ErroLegivel(`O ${nome} do token deveria ser um objeto JSON.`);
  }
  return { dados, json: indentarJson(texto) };
}

/**
 * Indenta um JSON já validado. Não usa `JSON.stringify(JSON.parse())` porque ele altera números grandes
 * e esconde chaves repetidas, e aqui importa ver o que de fato está no token.
 */
export function indentarJson(json: string): string {
  const simbolos = json.match(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g) ?? [];
  let nivel = 0;
  let saida = '';
  const quebra = () => '\n' + '  '.repeat(nivel);
  simbolos.forEach((simbolo, i) => {
    if (simbolo === '{' || simbolo === '[') {
      nivel++;
      const vazio = simbolos[i + 1] === '}' || simbolos[i + 1] === ']';
      saida += simbolo + (vazio ? '' : quebra());
    } else if (simbolo === '}' || simbolo === ']') {
      nivel--;
      const vazio = simbolos[i - 1] === '{' || simbolos[i - 1] === '[';
      saida += (vazio ? '' : quebra()) + simbolo;
    } else if (simbolo === ',') {
      saida += simbolo + quebra();
    } else if (simbolo === ':') {
      saida += ': ';
    } else {
      // Mostra "ç" em vez de "\u00e7".
      saida += simbolo.startsWith('"') ? JSON.stringify(JSON.parse(simbolo)) : simbolo;
    }
  });
  return saida;
}

const SIGNIFICADOS: Readonly<Record<string, string>> = {
  iss: 'Quem emitiu',
  sub: 'Sobre quem é',
  aud: 'Para quem foi emitido',
  azp: 'Aplicação autorizada',
  client_id: 'Aplicação cliente',
  scope: 'Permissões',
  scp: 'Permissões',
  roles: 'Papéis',
  jti: 'Identificador do token',
};

const DATAS: Readonly<Record<string, string>> = {
  auth_time: 'Autenticado em',
  iat: 'Emitido em',
  nbf: 'Vale a partir de',
  exp: 'Expira em',
};

/** Campos conhecidos presentes no conteúdo, com o significado e as datas legíveis. */
export function explicarCampos(conteudo: Objeto): Campo[] {
  const campos: Campo[] = [];
  for (const [nome, significado] of Object.entries(SIGNIFICADOS)) {
    const valor = Object.hasOwn(conteudo, nome) ? conteudo[nome] : undefined;
    if (typeof valor === 'string') {
      campos.push({ nome, significado, valor });
    } else if (Array.isArray(valor) && valor.every((item) => typeof item === 'string')) {
      campos.push({ nome, significado, valor: valor.join(', ') });
    }
  }
  for (const [nome, significado] of Object.entries(DATAS)) {
    if (Object.hasOwn(conteudo, nome)) {
      const data = lerData(conteudo[nome]);
      campos.push({
        nome,
        significado,
        valor: data ? formatarData(data) : 'Valor inválido: deveria ser uma data em segundos',
      });
    }
  }
  return campos;
}

/** Compara `nbf` e `exp` com o relógio do computador, em milissegundos. */
export function avaliarValidade(conteudo: Objeto, agora: number): Situacao {
  const temInicio = Object.hasOwn(conteudo, 'nbf');
  const temFim = Object.hasOwn(conteudo, 'exp');
  const inicio = lerData(conteudo['nbf']);
  const fim = lerData(conteudo['exp']);
  if ((temInicio && !inicio) || (temFim && !fim)) {
    return {
      tom: 'erro',
      mensagem: 'Validade ilegível: "exp" ou "nbf" não é uma data em segundos.',
    };
  }
  if (fim && fim.getTime() <= agora) {
    return { tom: 'erro', mensagem: `Expirado desde ${formatarData(fim)}.` };
  }
  if (inicio && inicio.getTime() > agora) {
    return { tom: 'alerta', mensagem: `Ainda não vale. Começa em ${formatarData(inicio)}.` };
  }
  if (!fim) {
    return { tom: 'alerta', mensagem: 'Sem data de expiração.' };
  }
  return { tom: 'sucesso', mensagem: `Dentro da validade até ${formatarData(fim)}.` };
}

/** Datas do JWT são segundos desde 1970. A partir do ano 5138, é quase certo que o valor está em milissegundos. */
function lerData(valor: unknown): Date | null {
  return typeof valor === 'number' && Math.abs(valor) < 1e11 ? new Date(valor * 1000) : null;
}

function formatarData(data: Date): string {
  return data.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'long',
  });
}

export type TipoDeChave = 'segredo' | 'publica' | 'nenhuma';

interface Algoritmo {
  readonly chave: 'segredo' | 'publica';
  readonly importar: HmacImportParams | RsaHashedImportParams | EcKeyImportParams | Algorithm;
  readonly conferir: AlgorithmIdentifier | RsaPssParams | EcdsaParams;
}

function algoritmoDe(alg: unknown): Algoritmo | null {
  if (alg === 'EdDSA' || alg === 'Ed25519') {
    return { chave: 'publica', importar: { name: 'Ed25519' }, conferir: { name: 'Ed25519' } };
  }
  const [, familia, bits] = /^(HS|RS|PS|ES)(256|384|512)$/.exec(String(alg)) ?? [];
  const hash = `SHA-${bits}`;
  switch (familia) {
    case 'HS':
      return { chave: 'segredo', importar: { name: 'HMAC', hash }, conferir: { name: 'HMAC' } };
    case 'RS':
      return {
        chave: 'publica',
        importar: { name: 'RSASSA-PKCS1-v1_5', hash },
        conferir: { name: 'RSASSA-PKCS1-v1_5' },
      };
    case 'PS':
      return {
        chave: 'publica',
        importar: { name: 'RSA-PSS', hash },
        conferir: { name: 'RSA-PSS', saltLength: Number(bits) / 8 },
      };
    case 'ES':
      return {
        chave: 'publica',
        importar: { name: 'ECDSA', namedCurve: bits === '512' ? 'P-521' : `P-${bits}` },
        conferir: { name: 'ECDSA', hash },
      };
    default:
      return null;
  }
}

/** Que tipo de chave o usuário precisa informar para conferir a assinatura. */
export function tipoDeChave(cabecalho: Objeto): TipoDeChave {
  return algoritmoDe(cabecalho['alg'])?.chave ?? 'nenhuma';
}

/** Confere a assinatura com a chave informada. Nunca rejeita: todo problema vira uma mensagem. */
export async function conferirAssinatura(
  token: string,
  cabecalho: Objeto,
  chave: string,
  segredoEmBase64 = false,
): Promise<Situacao> {
  const alg = cabecalho['alg'];
  if (typeof alg === 'string' && alg.toLowerCase() === 'none') {
    return {
      tom: 'erro',
      mensagem: 'Este token não tem assinatura (alg "none"): qualquer pessoa pode tê-lo criado.',
    };
  }
  const algoritmo = algoritmoDe(alg);
  if (!algoritmo) {
    return {
      tom: 'alerta',
      mensagem:
        'O algoritmo do token ("alg") não é suportado aqui: a assinatura não foi conferida.',
    };
  }
  const separador = token.lastIndexOf('.');
  if (separador === token.length - 1) {
    return { tom: 'erro', mensagem: 'O token está sem a assinatura, que é a terceira parte.' };
  }
  if (!chave.trim()) {
    return {
      tom: 'neutro',
      mensagem:
        algoritmo.chave === 'segredo'
          ? 'Assinatura não conferida. Para conferir, informe o segredo.'
          : 'Assinatura não conferida. Para conferir, informe a chave pública.',
    };
  }

  try {
    const chaveImportada =
      algoritmo.chave === 'segredo'
        ? await importarSegredo(chave, segredoEmBase64, algoritmo)
        : await importarPublica(chave, cabecalho, algoritmo);
    let assinatura: Uint8Array<ArrayBuffer>;
    try {
      assinatura = deBase64Url(token.slice(separador + 1));
    } catch {
      throw new ErroLegivel('A assinatura do token não está em Base64URL válido.');
    }
    const confere = await crypto.subtle.verify(
      algoritmo.conferir,
      chaveImportada,
      assinatura,
      new TextEncoder().encode(token.slice(0, separador)),
    );
    if (confere) {
      return { tom: 'sucesso', mensagem: 'A assinatura confere com a chave informada.' };
    }
    const sobraEspaco = algoritmo.chave === 'segredo' && chave !== chave.trim();
    return {
      tom: 'erro',
      mensagem:
        'A assinatura não confere: a chave é outra ou o token foi alterado.' +
        (sobraEspaco ? ' O segredo tem espaço ou quebra de linha no começo ou no fim.' : ''),
    };
  } catch (erro) {
    return {
      tom: 'erro',
      mensagem: mensagemDe(
        erro,
        `Não foi possível usar esta chave com o algoritmo ${alg}. Confira se ela é do tipo certo.`,
      ),
    };
  }
}

function importarSegredo(
  chave: string,
  emBase64: boolean,
  algoritmo: Algoritmo,
): Promise<CryptoKey> {
  // Aceitar uma chave pública como segredo daria por válido um token forjado com ela.
  if (/-----BEGIN /.test(chave)) {
    throw new ErroLegivel(
      'Este token usa um segredo compartilhado (HMAC), mas o texto informado é uma chave PEM.',
    );
  }
  let bytes: Uint8Array<ArrayBuffer>;
  if (emBase64) {
    try {
      bytes = deBase64Url(chave.replace(/\s/g, '').replace(/=+$/, ''), true);
    } catch {
      throw new ErroLegivel('O segredo não está em Base64 válido.');
    }
  } else {
    bytes = new TextEncoder().encode(chave);
  }
  return crypto.subtle.importKey('raw', bytes, algoritmo.importar, false, ['verify']);
}

function importarPublica(
  chave: string,
  cabecalho: Objeto,
  algoritmo: Algoritmo,
): Promise<CryptoKey> {
  const texto = chave.trim();
  if (texto.startsWith('{')) {
    return crypto.subtle.importKey(
      'jwk',
      escolherJwk(texto, cabecalho['kid']),
      algoritmo.importar,
      false,
      ['verify'],
    );
  }
  const [, tipo, corpo] =
    /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]+?)-----END \1-----/.exec(texto) ?? [];
  if (tipo?.includes('PRIVATE KEY')) {
    throw new ErroLegivel('Esta é uma chave privada. Para conferir, use só a chave pública.');
  }
  if (tipo === 'CERTIFICATE') {
    throw new ErroLegivel(
      'Este é um certificado. Extraia a chave pública dele com: openssl x509 -pubkey -noout -in certificado.pem',
    );
  }
  if (tipo === 'RSA PUBLIC KEY') {
    throw new ErroLegivel(
      'Esta chave está no formato PKCS#1. Converta com: openssl rsa -RSAPublicKey_in -pubout -in chave.pem',
    );
  }
  if (tipo !== 'PUBLIC KEY') {
    throw new ErroLegivel(
      'Informe a chave pública em PEM (começa com "-----BEGIN PUBLIC KEY-----"), JWK ou JWKS.',
    );
  }
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = deBase64Url(corpo.replace(/\s/g, '').replace(/=+$/, ''), true);
  } catch {
    throw new ErroLegivel('A chave PEM está incompleta ou tem caracteres inválidos.');
  }
  return crypto.subtle.importKey('spki', bytes, algoritmo.importar, false, ['verify']);
}

/** Aceita uma JWK ou um conjunto (JWKS), em que a chave é escolhida pelo `kid` do token. */
function escolherJwk(texto: string, kid: unknown): JsonWebKey {
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new ErroLegivel('A chave parece uma JWK, mas não é um JSON válido.');
  }
  let jwk: unknown = json;
  if (ehObjeto(json) && Array.isArray(json['keys'])) {
    const chaves: unknown[] = json['keys'];
    jwk =
      kid === undefined && chaves.length === 1
        ? chaves[0]
        : chaves.find((item) => ehObjeto(item) && kid !== undefined && item['kid'] === kid);
    if (!jwk) {
      throw new ErroLegivel(
        kid === undefined
          ? 'O token não diz qual chave do conjunto usar ("kid"). Informe só a chave certa.'
          : 'Nenhuma chave do conjunto tem o "kid" indicado no cabeçalho do token.',
      );
    }
  }
  if (!ehObjeto(jwk)) {
    throw new ErroLegivel('A chave JWK deveria ser um objeto JSON.');
  }
  if ('d' in jwk) {
    throw new ErroLegivel('Esta é uma chave privada. Para conferir, use só a chave pública.');
  }
  // Só a parte pública: campos como `key_ops` e `use` podem fazer o navegador recusar uma chave boa.
  const { kty, n, e, crv, x, y } = jwk as JsonWebKey;
  return { kty, n, e, crv, x, y };
}

/** Com `aceitarBase64`, também lê o alfabeto comum do Base64 (`+` e `/`). */
function deBase64Url(texto: string, aceitarBase64 = false): Uint8Array<ArrayBuffer> {
  if (!(aceitarBase64 ? /^[\w+/-]+$/ : /^[\w-]+$/).test(texto)) {
    throw new Error('Base64URL inválido');
  }
  const binario = atob(texto.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binario, (letra) => letra.charCodeAt(0));
}

function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function mensagemDe(erro: unknown, padrao: string): string {
  return erro instanceof ErroLegivel ? erro.message : padrao;
}
