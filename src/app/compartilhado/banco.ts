import { Service } from '@angular/core';

/** Campos de entrada de uma ferramenta. Resultados não são salvos: a ferramenta calcula de novo ao carregar. */
export type DadosSalvos = Readonly<Record<string, string | boolean>>;

export interface ItemSalvo {
  /** Slug da ferramenta. */
  readonly ferramenta: string;
  /** Único dentro da ferramenta: salvar com o mesmo nome substitui. */
  readonly nome: string;
  /** Data em milissegundos. */
  readonly salvoEm: number;
  readonly dados: DadosSalvos;
}

const NOME = 'dev-tools';
/** Suba ao mudar a estrutura e trate a versão anterior em `onupgradeneeded`, sem apagar o que já foi salvo. */
const VERSAO = 1;
const SALVOS = 'salvos';

/** Único ponto do projeto que acessa o IndexedDB. */
@Service()
export class Banco {
  private conexao?: Promise<IDBDatabase>;

  /** Itens da ferramenta, do mais recente para o mais antigo. */
  async listar(ferramenta: string): Promise<ItemSalvo[]> {
    const itens = await this.executar<ItemSalvo[]>('readonly', (salvos) =>
      salvos.getAll(chavesDe(ferramenta)),
    );
    return itens.sort((a, b) => b.salvoEm - a.salvoEm);
  }

  async salvar(ferramenta: string, nome: string, dados: DadosSalvos): Promise<void> {
    const item: ItemSalvo = { ferramenta, nome, salvoEm: Date.now(), dados };
    await this.executar('readwrite', (salvos) => salvos.put(item));
  }

  /** Apaga só os itens desta ferramenta. */
  async excluirTudo(ferramenta: string): Promise<void> {
    await this.executar('readwrite', (salvos) => salvos.delete(chavesDe(ferramenta)));
  }

  private async executar<T>(
    modo: IDBTransactionMode,
    operacao: (salvos: IDBObjectStore) => IDBRequest,
  ): Promise<T> {
    const banco = await this.conectar();
    return new Promise<T>((resolver, rejeitar) => {
      const transacao = banco.transaction(SALVOS, modo);
      const pedido = operacao(transacao.objectStore(SALVOS));
      // Só no fim da transação os dados estão mesmo gravados.
      transacao.oncomplete = () => resolver(pedido.result as T);
      transacao.onabort = () => rejeitar(transacao.error);
    });
  }

  private conectar(): Promise<IDBDatabase> {
    this.conexao ??= this.abrir().catch((erro: unknown) => {
      this.conexao = undefined;
      throw erro;
    });
    return this.conexao;
  }

  private abrir(): Promise<IDBDatabase> {
    return new Promise((resolver, rejeitar) => {
      const pedido = indexedDB.open(NOME, VERSAO);
      pedido.onupgradeneeded = () =>
        pedido.result.createObjectStore(SALVOS, { keyPath: ['ferramenta', 'nome'] });
      pedido.onerror = () => rejeitar(pedido.error);
      pedido.onsuccess = () => {
        const banco = pedido.result;
        const soltar = () => (this.conexao = undefined);
        banco.onclose = soltar;
        // Outra aba com uma versão mais nova do site precisa atualizar a estrutura do banco.
        banco.onversionchange = () => {
          banco.close();
          soltar();
        };
        resolver(banco);
      };
    });
  }
}

/** Uma lista vem depois de qualquer texto na ordem do IndexedDB: o intervalo cobre todos os nomes. */
function chavesDe(ferramenta: string): IDBKeyRange {
  return IDBKeyRange.bound([ferramenta], [ferramenta, []]);
}
