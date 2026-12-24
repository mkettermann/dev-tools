import { DOCUMENT, inject, Service, signal } from '@angular/core';

/**
 * - `disponivel`: a versão nova já foi baixada e espera a pessoa aceitar.
 * - `aplicada`: outra aba aceitou a versão nova, e esta ainda mostra a antiga.
 */
export type SituacaoDaAtualizacao = 'nenhuma' | 'disponivel' | 'aplicada';

const INTERVALO_ENTRE_BUSCAS = 60 * 60 * 1000;

/** Registra o service worker (`src/service-worker/sw.js`) e controla quando a versão nova entra em uso. */
@Service()
export class Atualizacao {
  private readonly documento = inject(DOCUMENT);
  private readonly _situacao = signal<SituacaoDaAtualizacao>('nenhuma');
  readonly situacao = this._situacao.asReadonly();

  private registro?: ServiceWorkerRegistration;
  private pedidaAqui = false;

  async iniciar(
    container: ServiceWorkerContainer | undefined = this.documento.defaultView?.navigator
      .serviceWorker,
  ): Promise<void> {
    if (!container) {
      return;
    }

    let controlada = container.controller !== null;
    container.addEventListener('controllerchange', () => {
      if (this.pedidaAqui) {
        this.recarregar();
      } else if (controlada) {
        // Recarregar sozinho apagaria o que a pessoa digitou nesta aba.
        this._situacao.set('aplicada');
      }
      controlada = true;
    });

    try {
      // Endereço relativo ao `<base href>`. `none` faz a busca por versão nova ignorar o cache HTTP.
      this.registro = await container.register('sw.js', { updateViaCache: 'none' });
    } catch {
      return; // Navegação privada ou bloqueio do navegador: o site funciona normalmente com internet.
    }

    const registro = this.registro;
    if (registro.waiting) {
      this.avisar(registro);
    }
    this.acompanhar(registro);
    registro.addEventListener('updatefound', () => this.acompanhar(registro));
    this.buscarAoVoltar(registro);
  }

  /** Recarrega a página na versão nova. */
  aplicar(): void {
    const novo = this.registro?.waiting;
    if (novo) {
      this.pedidaAqui = true;
      novo.postMessage('ativar');
    } else {
      this.recarregar();
    }
  }

  /** A versão nova entra sozinha depois que todas as abas do site forem fechadas. */
  adiar(): void {
    this._situacao.set('nenhuma');
  }

  protected recarregar(): void {
    this.documento.defaultView?.location.reload();
  }

  private acompanhar(registro: ServiceWorkerRegistration): void {
    const novo = registro.installing;
    novo?.addEventListener('statechange', () => {
      if (novo.state === 'installed') {
        this.avisar(registro);
      }
    });
  }

  private avisar(registro: ServiceWorkerRegistration): void {
    // Sem versão ativa, é a primeira visita: não há o que atualizar.
    if (registro.active) {
      this._situacao.set('disponivel');
    }
  }

  /** O navegador só busca versão nova ao abrir a página, e uma aba ou o app instalado podem ficar dias abertos. */
  private buscarAoVoltar(registro: ServiceWorkerRegistration): void {
    let ultimaBusca = Date.now();
    this.documento.addEventListener('visibilitychange', () => {
      if (
        this.documento.visibilityState === 'visible' &&
        Date.now() - ultimaBusca >= INTERVALO_ENTRE_BUSCAS
      ) {
        ultimaBusca = Date.now();
        registro.update().catch(() => undefined); // Sem internet: tenta na próxima vez.
      }
    });
  }
}
