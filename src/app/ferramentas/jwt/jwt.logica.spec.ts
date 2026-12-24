import {
  avaliarValidade,
  conferirAssinatura,
  explicarCampos,
  indentarJson,
  lerToken,
  limparToken,
  tipoDeChave,
} from './jwt.logica';

const codificar = (dado: Uint8Array | string) =>
  btoa(String.fromCharCode(...(typeof dado === 'string' ? new TextEncoder().encode(dado) : dado)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const montar = (cabecalho: string, conteudo: string, assinatura = 'YQ') =>
  `${codificar(cabecalho)}.${codificar(conteudo)}.${assinatura}`;

const SEGREDO = 'segredo-ficticio-só-para-teste';

async function assinar(
  cabecalho: object,
  chave: CryptoKey,
  parametros: AlgorithmIdentifier | RsaPssParams | EcdsaParams,
) {
  const base = `${codificar(JSON.stringify(cabecalho))}.${codificar('{"sub":"Fulano de Tal"}')}`;
  const bytes = await crypto.subtle.sign(parametros, chave, new TextEncoder().encode(base));
  return `${base}.${codificar(new Uint8Array(bytes))}`;
}

async function tokenHmac(alg = 'HS256') {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SEGREDO),
    { name: 'HMAC', hash: `SHA-${alg.slice(2)}` },
    false,
    ['sign'],
  );
  return assinar({ alg }, chave, 'HMAC');
}

function pem(tipo: string, bytes: ArrayBuffer): string {
  const corpo = btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/.{64}/g, '$&\n');
  return `-----BEGIN ${tipo}-----\n${corpo}\n-----END ${tipo}-----\n`;
}

describe('lerToken', () => {
  it.each([
    'a.b.c',
    '  a.b.c\n',
    'Bearer a.b.c',
    'Authorization: Bearer a.b.c',
    '"a.b.c"',
    'a.\n  b.c',
  ])('limpa o que vem junto do token: %j', (texto) => {
    expect(limparToken(texto)).toBe('a.b.c');
  });

  it('trata texto em branco como vazio', () => {
    expect(lerToken(' \n').tipo).toBe('vazio');
  });

  it('lê cabeçalho e conteúdo com acentos', () => {
    const leitura = lerToken(montar('{"alg":"HS256"}', '{"name":"João Ninguém 🙂"}'));
    expect(leitura).toMatchObject({
      tipo: 'jws',
      cabecalho: { dados: { alg: 'HS256' } },
      conteudo: { dados: { name: 'João Ninguém 🙂' } },
    });
  });

  it('reconhece token criptografado', () => {
    expect(lerToken(`${codificar('{"alg":"dir"}')}..a.b.c`).tipo).toBe('jwe');
  });

  it.each([
    ['abc', 'Partes encontradas neste texto: 1'],
    ['a.b', 'Partes encontradas neste texto: 2'],
    ['a*.b.c', 'cabeçalho do token não está em Base64URL'],
    [montar('oi', '{}'), 'cabeçalho do token não é um JSON'],
    [montar('{}', '{"a":'), 'conteúdo do token não é um JSON'],
    [montar('{}', '[]'), 'deveria ser um objeto'],
    [`${codificar('{}')}..c`, 'conteúdo do token não está em Base64URL'],
  ])('explica o erro de %s', (token, mensagem) => {
    const leitura = lerToken(token);
    expect(leitura.tipo === 'erro' && leitura.mensagem).toContain(mensagem);
  });
});

describe('indentarJson', () => {
  it('tem o mesmo formato do JSON.stringify', () => {
    const dados = { a: [1, { b: null }], c: {}, d: [], e: 'x{,}: "\\', f: [[]], 'g:': true };
    expect(indentarJson(JSON.stringify(dados))).toBe(JSON.stringify(dados, null, 2));
  });

  it('não altera números grandes e mostra acentos escapados', () => {
    expect(indentarJson('{"id":12345678901234567890,"n":"a\\u00e7\\u00e3o"}')).toBe(
      '{\n  "id": 12345678901234567890,\n  "n": "ação"\n}',
    );
  });
});

describe('explicarCampos', () => {
  it('mostra só os campos conhecidos, com listas e datas legíveis', () => {
    const campos = explicarCampos({ aud: ['a', 'b'], iat: 1_700_000_000, outro: 1 });
    expect(campos.map(({ nome }) => nome)).toEqual(['aud', 'iat']);
    expect(campos[0].valor).toBe('a, b');
    expect(campos[1].valor).toContain('2023');
  });

  it.each(['1700000000', 1_700_000_000_000, null])('aponta data inválida: %j', (exp) => {
    expect(explicarCampos({ exp })[0].valor).toContain('Valor inválido');
  });
});

describe('avaliarValidade', () => {
  const agora = 1_700_000_000_000;
  it.each([
    [{ exp: 1_700_000_001 }, 'sucesso', 'Dentro da validade'],
    [{ exp: 1_700_000_000 }, 'erro', 'Expirado'],
    [{ exp: 0 }, 'erro', 'Expirado'],
    [{ nbf: 1_700_000_001, exp: 1_700_000_100 }, 'alerta', 'Ainda não vale'],
    [{}, 'alerta', 'Sem data de expiração'],
    [{ exp: 'amanhã' }, 'erro', 'Validade ilegível'],
    [{ exp: 1_700_000_001_000 }, 'erro', 'Validade ilegível'],
  ])('%j', (conteudo, tom, mensagem) => {
    const situacao = avaliarValidade(conteudo, agora);
    expect(situacao.tom).toBe(tom);
    expect(situacao.mensagem).toContain(mensagem);
  });
});

describe('conferirAssinatura', () => {
  it('confere o exemplo da RFC 7515 (A.1), com segredo em Base64URL', async () => {
    const token =
      'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const segredo =
      'AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow';
    expect((await conferirAssinatura(token, { alg: 'HS256' }, segredo, true)).tom).toBe('sucesso');
    expect((await conferirAssinatura(token, { alg: 'HS256' }, segredo)).tom).toBe('erro');
  });

  it.each(['HS256', 'HS384', 'HS512'])('confere %s e recusa outro segredo', async (alg) => {
    const token = await tokenHmac(alg);
    expect((await conferirAssinatura(token, { alg }, SEGREDO)).tom).toBe('sucesso');
    const recusada = await conferirAssinatura(token, { alg }, `${SEGREDO}\n`);
    expect(recusada.mensagem).toMatch(/não confere.*quebra de linha/);
  });

  const rsa = { modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
  it.each([
    ['RS256', { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', ...rsa }, 'RSASSA-PKCS1-v1_5'],
    ['PS384', { name: 'RSA-PSS', hash: 'SHA-384', ...rsa }, { name: 'RSA-PSS', saltLength: 48 }],
    ['ES256', { name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }],
    ['ES512', { name: 'ECDSA', namedCurve: 'P-521' }, { name: 'ECDSA', hash: 'SHA-512' }],
    ['EdDSA', { name: 'Ed25519' }, 'Ed25519'],
  ])('confere %s com PEM, JWK e JWKS', async (alg, geracao, parametros) => {
    const gerar = async () =>
      (await crypto.subtle.generateKey(geracao, true, ['sign', 'verify'])) as CryptoKeyPair;
    const [par, outro] = await Promise.all([gerar(), gerar()]);
    const cabecalho = { alg, kid: 'k1' };
    const token = await assinar(cabecalho, par.privateKey, parametros);
    const spki = pem('PUBLIC KEY', await crypto.subtle.exportKey('spki', par.publicKey));
    const jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
    const jwkOutra = { ...(await crypto.subtle.exportKey('jwk', outro.publicKey)), kid: 'k2' };
    const jwks = { keys: [jwkOutra, jwk] };

    for (const chave of [spki, JSON.stringify(jwk), JSON.stringify(jwks)]) {
      expect((await conferirAssinatura(token, cabecalho, chave)).tom).toBe('sucesso');
    }
    const errada = await conferirAssinatura(token, cabecalho, JSON.stringify(jwkOutra));
    expect(errada.mensagem).toContain('não confere');

    const privada = await crypto.subtle.exportKey('jwk', par.privateKey);
    const recusada = await conferirAssinatura(token, cabecalho, JSON.stringify(privada));
    expect(recusada.mensagem).toContain('chave privada');
  });

  const PEM_FICTICIO = pem('PUBLIC KEY', new Uint8Array([1, 2, 3]).buffer);
  it.each([
    ['none', '', 'YQ', 'não tem assinatura'],
    ['XX256', 'x', 'YQ', 'não é suportado'],
    [undefined, 'x', 'YQ', 'não é suportado'],
    ['HS256', 'x', '', 'sem a assinatura'],
    ['HS256', '', 'YQ', 'informe o segredo'],
    ['RS256', '', 'YQ', 'informe a chave pública'],
    ['HS256', PEM_FICTICIO, 'YQ', 'segredo compartilhado'],
    ['RS256', PEM_FICTICIO, 'YQ', 'Não foi possível usar esta chave'],
    ['RS256', 'qualquer', 'YQ', 'Informe a chave pública em PEM'],
    ['RS256', PEM_FICTICIO.replaceAll('PUBLIC', 'PRIVATE'), 'YQ', 'chave privada'],
    ['RS256', PEM_FICTICIO.replaceAll('PUBLIC KEY', 'CERTIFICATE'), 'YQ', 'certificado'],
    ['RS256', '{', 'YQ', 'não é um JSON válido'],
    ['RS256', '{"keys":[]}', 'YQ', 'não diz qual chave'],
  ])('explica o problema: alg %s, chave %j', async (alg, chave, assinatura, mensagem) => {
    const token = montar(JSON.stringify({ alg }), '{}', assinatura);
    expect((await conferirAssinatura(token, { alg }, chave)).mensagem).toContain(mensagem);
  });

  it('recusa segredo que não está em Base64', async () => {
    const situacao = await conferirAssinatura(await tokenHmac(), { alg: 'HS256' }, 'não!', true);
    expect(situacao.mensagem).toContain('Base64 válido');
  });

  it('diz qual chave cada algoritmo usa', () => {
    expect(['HS256', 'ES384', 'none'].map((alg) => tipoDeChave({ alg }))).toEqual([
      'segredo',
      'publica',
      'nenhuma',
    ]);
  });
});
