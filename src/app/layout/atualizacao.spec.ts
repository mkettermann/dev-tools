import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Mock } from 'vitest';
import { Atualizacao } from './atualizacao';
import { Layout } from './layout';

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

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    container = new ContainerFalso();
    atualizacao = TestBed.inject(Atualizacao);
    recarregar = vi.fn<() => void>();
    (atualizacao as unknown as { recarregar: () => void }).recarregar = recarregar;
  });

  afterEach(() => vi.useRealTimers());

  function jaInstalado(): void {
    container.controller = container.registro.active = new WorkerFalso();
  }

  it('não avisa nem recarrega na primeira visita', async () => {
    await iniciar();
    container.registro.baixarVersaoNova();
    trocarControle();
    expect(atualizacao.situacao()).toBe('nenhuma');
    expect(recarregar).not.toHaveBeenCalled();
  });

  it('avisa sobre a versão nova e só recarrega depois de aceita e ativada', async () => {
    jaInstalado();
    await iniciar();
    const novo = container.registro.baixarVersaoNova();
    expect(atualizacao.situacao()).toBe('disponivel');
    expect(novo.postMessage).not.toHaveBeenCalled();

    atualizacao.aplicar();
    expect(novo.postMessage).toHaveBeenCalledWith('ativar');
    expect(recarregar).not.toHaveBeenCalled();
    trocarControle();
    expect(recarregar).toHaveBeenCalledOnce();
  });

  it('avisa sobre a versão que já estava esperando', async () => {
    jaInstalado();
    container.registro.waiting = new WorkerFalso();
    await iniciar();
    expect(atualizacao.situacao()).toBe('disponivel');
  });

  it('não recarrega sozinho quando outra aba atualiza', async () => {
    jaInstalado();
    await iniciar();
    trocarControle();
    expect(atualizacao.situacao()).toBe('aplicada');
    expect(recarregar).not.toHaveBeenCalled();
    atualizacao.aplicar();
    expect(recarregar).toHaveBeenCalledOnce();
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

  it('mostra o aviso no layout, que some ao adiar', async () => {
    jaInstalado();
    const fixture = TestBed.createComponent(Layout);
    await iniciar();
    container.registro.baixarVersaoNova();
    await fixture.whenStable();
    const aviso = (fixture.nativeElement as HTMLElement).querySelector('.atualizacao')!;
    expect(aviso.textContent).toContain('versão nova');

    aviso.querySelectorAll('button')[1].click();
    await fixture.whenStable();
    expect(aviso.textContent?.trim()).toBe('');
  });
});
