import { consultarPais } from './mapa-mundi.api';

const nunca = new AbortController().signal;

function responder(status: number, corpo: unknown, headers?: Record<string, string>) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(corpo), { status, headers }));
}

describe('API do Mapa-múndi', () => {
  afterEach(() => vi.restoreAllMocks());

  it('não chama a rede sem chave', async () => {
    const rede = responder(200, {});
    await expect(consultarPais('BR', '', nunca)).rejects.toThrow('não foi configurada');
    expect(rede).not.toHaveBeenCalled();
  });

  it('envia a chave e o endereço da página, e busca idiomas e locales do país', async () => {
    const rede = responder(200, { dados: { itens: [{ id: 'x', nome: 'Brasil', km2: '1' }] } });
    const dados = await consultarPais('BR', 'mk_ficticia', nunca);
    expect(dados?.pais.nome).toBe('Brasil');
    expect(rede.mock.calls.map(([url]) => String(url).split('/v1/')[1])).toEqual([
      'pais?iso2=BR&tamanho=100',
      'pais-idioma?pais_id=x&tamanho=100',
      'locale?pais_id=x&tamanho=100',
    ]);
    expect(rede.mock.calls[0][1]?.headers).toEqual({
      Authorization: 'Bearer mk_ficticia',
      'X-Pagina-Origem': document.baseURI,
    });
  });

  it('devolve null quando a API não tem o país', async () => {
    responder(200, { dados: { itens: [] } });
    expect(await consultarPais('XK', 'mk_ficticia', nunca)).toBeNull();
  });

  it.each([
    [401, 'API_KEY_INVALID', 'não é mais válida'],
    [403, 'API_ORIGIN_DENIED', 'não está liberada para o endereço'],
    [403, 'API_SCOPE_DENIED', 'não tem permissão'],
    [500, 'OUTRO', 'teve um problema'],
  ])('explica o erro %s %s', async (status, erro, mensagem) => {
    responder(status, { dados: null, erros: [erro] });
    await expect(consultarPais('BR', 'mk_ficticia', nunca)).rejects.toThrow(mensagem);
  });

  it('informa a espera do limite de consultas e a falta de internet', async () => {
    responder(429, { dados: null, erros: ['RATE_LIMITED'] }, { 'Retry-After': '30' });
    await expect(consultarPais('BR', 'mk_ficticia', nunca)).rejects.toThrow('em 30 segundos');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError());
    await expect(consultarPais('BR', 'mk_ficticia', nunca)).rejects.toThrow('Confira sua internet');
  });
});
