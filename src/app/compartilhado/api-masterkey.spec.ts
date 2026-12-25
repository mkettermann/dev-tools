import { API_MASTERKEY } from '../catalogo';
import { consultarApi } from './api-masterkey';

const nunca = new AbortController().signal;

function responder(status: number, corpo: unknown, headers?: Record<string, string>) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(corpo), { status, headers }));
}

describe('API MasterKey', () => {
  afterEach(() => vi.restoreAllMocks());

  it('não chama a rede sem chave', async () => {
    const rede = responder(200, {});
    await expect(consultarApi('pais/codigo/BR', '', nunca)).rejects.toThrow('não foi configurada');
    expect(rede).not.toHaveBeenCalled();
  });

  it('envia a chave e o endereço da página, e devolve os dados', async () => {
    const rede = responder(200, { dados: { iso2: 'BR' } });
    const dados = await consultarApi<{ iso2: string }>('pais/codigo/BR', 'mk_ficticia', nunca);
    expect(dados?.iso2).toBe('BR');
    expect(rede).toHaveBeenCalledOnce();
    expect(rede.mock.calls[0][0]).toBe(`${API_MASTERKEY}/api/publica/v1/pais/codigo/BR`);
    expect(rede.mock.calls[0][1]?.headers).toEqual({
      Authorization: 'Bearer mk_ficticia',
      'X-Pagina-Origem': document.baseURI,
    });
  });

  it('devolve null quando a API não tem o registro', async () => {
    responder(404, { dados: null, erros: ['NOT_FOUND'] });
    expect(await consultarApi('pais/codigo/XX', 'mk_ficticia', nunca)).toBeNull();
  });

  it.each([
    [401, 'API_KEY_INVALID', 'não é mais válida'],
    [403, 'API_ORIGIN_DENIED', 'não está liberada para o endereço'],
    [403, 'API_SCOPE_DENIED', 'não tem permissão'],
    [404, 'OUTRO', 'teve um problema'],
    [500, 'OUTRO', 'teve um problema'],
  ])('explica o erro %s %s', async (status, erro, mensagem) => {
    responder(status, { dados: null, erros: [erro] });
    await expect(consultarApi('pais/codigo/BR', 'mk_ficticia', nunca)).rejects.toThrow(mensagem);
  });

  it('informa a espera do limite de consultas e a falta de internet', async () => {
    responder(429, { dados: null, erros: ['RATE_LIMITED'] }, { 'Retry-After': '30' });
    await expect(consultarApi('pais/codigo/BR', 'mk_ficticia', nunca)).rejects.toThrow(
      'em 30 segundos',
    );
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError());
    await expect(consultarApi('pais/codigo/BR', 'mk_ficticia', nunca)).rejects.toThrow(
      'Confira sua internet',
    );
  });
});
