import { TestBed } from '@angular/core/testing';
import { UiToastService } from '@masterkeymaterial/ui';
import type { Mock } from 'vitest';
import { Atualizacao } from './atualizacao';

class WorkerFalso extends EventTarget {
  state = 'installing';
  readonly postMessage = vi.fn();
}

class RegistroFalso extends EventTarget {
  active: WorkerFalso | null = null;
  waiting: WorkerFalso | null = null;
  installing: WorkerFalso | null = null;
  readonly update = vi.fn(() => Promise.resolve());

  baixarVersaoNova(): WorkerFalso {
    const novo = new WorkerFalso();
    this.installing = novo;
    this.dispatchEvent(new Event('updatefound'));
    this.installing = null;
    this.waiting = novo;
    novo.state = 'installed';
    novo.dispatchEvent(new Event('statechange'));
    return novo;
  }
}

class ContainerFalso extends EventTarget {
  controller: WorkerFalso | null = null;
  readonly registro = new RegistroFalso();
  readonly register = vi.fn(() => Promise.resolve(this.registro));
}

describe('Atualizacao', () => {
  let container: ContainerFalso;
  let atualizacao: Atualizacao;
  let recarregar: Mock<() => void>;

  const iniciar = () => atualizacao.iniciar(container as unknown as ServiceWorkerContainer);
  const trocarControle = () => container.dispatchEvent(new Event('controllerchange'));

  const avisos = () =>
    TestBed.inject(UiToastService)
      .toasts()
      .map(({ mensagem, tipo, duracao }) => ({ mensagem, tipo, duracao }));

  const oferta = () =>
    TestBed.inject(UiToastService)
      .toasts()
      .find(({ chave }) => chave === 'versao-nova');

  /** Como no container da biblioteca: o toast fecha antes de a ação ser chamada. */
  function acionar(label: string): void {
    const { id, acoes } = oferta()!;
    TestBed.inject(UiToastService).remove(id);
    acoes!.find((acao) => acao.label === label)!.callback();
  }

  /** Simula o carregamento da página: serviços novos, com o mesmo histórico do navegador. */
  function abrirPagina(): void {
    TestBed.resetTestingModule();
    container = new ContainerFalso();
    atualizacao = TestBed.inject(Atualizacao);
    recarregar = vi.fn<() => void>();
    (atualizacao as unknown as { recarregar: () => void }).recarregar = recarregar;
  }

  beforeEach(() => abrirPagina());

  afterEach(() => {
    vi.useRealTimers();
    history.replaceState(null, '');
  });

  function jaInstalado(): void {
    container.controller = container.registro.active = new WorkerFalso();
  }

  it('não recarrega na primeira visita', async () => {
    await iniciar();
    container.registro.baixarVersaoNova();
    expect(avisos()).toEqual([]);
    trocarControle();
    expect(recarregar).not.toHaveBeenCalled();
  });

  it('oferece a versão nova, só a ativa em Atualizar e recarrega quando ela assume', async () => {
    jaInstalado();
    await iniciar();
    const novo = container.registro.baixarVersaoNova();
    expect(avisos()).toEqual([{ mensagem: 'Há uma versão nova', tipo: 'info', duracao: 0 }]);
    expect(oferta()?.acoes?.map(({ label }) => label)).toEqual(['Atualizar', 'Depois']);
    expect(novo.postMessage).not.toHaveBeenCalled();
    acionar('Atualizar');
    expect(novo.postMessage).toHaveBeenCalledWith('ativar');
    expect(recarregar).not.toHaveBeenCalled();
    trocarControle();
    expect(recarregar).toHaveBeenCalledOnce();
  });

  it('mantém a versão atual em Depois e oferece a nova na próxima busca', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    jaInstalado();
    await iniciar();
    const novo = container.registro.baixarVersaoNova();
    acionar('Depois');
    expect(avisos()).toEqual([]);
    expect(novo.postMessage).not.toHaveBeenCalled();
    expect(recarregar).not.toHaveBeenCalled();

    vi.setSystemTime(Date.now() + 60 * 60 * 1000);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(oferta()).toBeDefined();
  });

  it('não empilha avisos e ativa a versão mais nova', async () => {
    jaInstalado();
    await iniciar();
    const primeira = container.registro.baixarVersaoNova();
    const segunda = container.registro.baixarVersaoNova();
    expect(avisos()).toHaveLength(1);
    acionar('Atualizar');
    expect(primeira.postMessage).not.toHaveBeenCalled();
    expect(segunda.postMessage).toHaveBeenCalledWith('ativar');
  });

  it('oferece a versão que já estava esperando, mesmo em página aberta sem o cache', async () => {
    container.registro.active = new WorkerFalso();
    const novo = (container.registro.waiting = new WorkerFalso());
    await iniciar();
    acionar('Atualizar');
    expect(novo.postMessage).toHaveBeenCalledWith('ativar');
    trocarControle();
    expect(recarregar).toHaveBeenCalledOnce();
  });

  it('recarrega também quando outra aba ativa a versão nova', async () => {
    jaInstalado();
    await iniciar();
    trocarControle();
    expect(recarregar).toHaveBeenCalledOnce();
  });

  it('avisa uma única vez depois de recarregar e preserva o estado do histórico', async () => {
    history.replaceState({ navigationId: 7 }, '');
    jaInstalado();
    await iniciar();
    trocarControle();
    expect(avisos()).toEqual([]);

    abrirPagina();
    await iniciar();
    expect(avisos()).toEqual([{ mensagem: 'Sistema Atualizado', tipo: 'info', duracao: 3000 }]);
    expect(history.state).toEqual({ navigationId: 7 });

    abrirPagina();
    await iniciar();
    expect(avisos()).toEqual([]);
  });

  it('continua funcionando se o navegador recusar o registro', async () => {
    container.register.mockRejectedValue(new Error('bloqueado'));
    await expect(iniciar()).resolves.toBeUndefined();
  });

  it('busca versão nova ao voltar para a aba, no máximo uma vez por hora', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await iniciar();
    const voltar = () => document.dispatchEvent(new Event('visibilitychange'));
    voltar();
    expect(container.registro.update).not.toHaveBeenCalled();
    vi.setSystemTime(Date.now() + 60 * 60 * 1000);
    voltar();
    voltar();
    expect(container.registro.update).toHaveBeenCalledOnce();
  });
});
