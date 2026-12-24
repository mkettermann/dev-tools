import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { Banco } from './banco';

describe('Banco', () => {
  let banco: Banco;

  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    banco = new Banco();
  });

  afterEach(() => vi.restoreAllMocks());

  it('lista do mais recente para o mais antigo, e os dados sobrevivem a uma nova conexão', async () => {
    const agora = vi.spyOn(Date, 'now');
    agora.mockReturnValue(1);
    await banco.salvar('jwt', 'antigo', { token: 'a' });
    agora.mockReturnValue(2);
    await banco.salvar('jwt', 'novo', { token: 'b', marcado: true });
    expect(await new Banco().listar('jwt')).toEqual([
      { ferramenta: 'jwt', nome: 'novo', salvoEm: 2, dados: { token: 'b', marcado: true } },
      { ferramenta: 'jwt', nome: 'antigo', salvoEm: 1, dados: { token: 'a' } },
    ]);
  });

  it('salvar com o mesmo nome substitui', async () => {
    await banco.salvar('jwt', 'teste', { token: 'a' });
    await banco.salvar('jwt', 'teste', { token: 'b' });
    const itens = await banco.listar('jwt');
    expect(itens.map(({ dados }) => dados)).toEqual([{ token: 'b' }]);
  });

  it('lista e exclui só os itens da ferramenta', async () => {
    for (const ferramenta of ['jw', 'jwt', 'jwt2']) {
      await banco.salvar(ferramenta, 'teste', { token: ferramenta });
    }
    expect(await banco.listar('jwt')).toHaveLength(1);
    await banco.excluirTudo('jwt');
    expect(await banco.listar('jwt')).toEqual([]);
    expect(await banco.listar('jw')).toHaveLength(1);
    expect(await banco.listar('jwt2')).toHaveLength(1);
  });

  it('tenta abrir de novo depois de uma falha', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new Error('bloqueado');
    });
    await expect(banco.listar('jwt')).rejects.toThrow('bloqueado');
    expect(await banco.listar('jwt')).toEqual([]);
  });
});
