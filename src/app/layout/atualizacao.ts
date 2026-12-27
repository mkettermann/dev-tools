import { DOCUMENT, inject, Service } from '@angular/core';
import { UiToastService } from '@masterkeymaterial/ui';

const INTERVALO_ENTRE_BUSCAS = 60 * 60 * 1000;
const DURACAO_DO_AVISO = 3000;
/** Marca no `history.state`, que sobrevive ao recarregamento sem ocupar o armazenamento do navegador. */
const MARCA = 'atualizado';

/** Registra o service worker (`src/service-worker/sw.js`) e oferece a versão nova assim que ela é baixada. */
@Service()
export class Atualizacao {
  private readonly documento = inject(DOCUMENT);
  private readonly toast = inject(UiToastService);
  private readonly historico = this.documento.defaultView?.history;
  /** Lida ao criar o serviço, porque a primeira navegação do roteador substitui o `history.state`. */
  private readonly acabouDeAtualizar = this.retirarMarca();
  /** Falso só na primeira visita, quando não há versão anterior para trocar. */
  private tinhaVersao = false;

  async iniciar(
    container: ServiceWorkerContainer | undefined = this.documento.defaultView?.navigator
      .serviceWorker,
  ): Promise<void> {
    if (this.acabouDeAtualizar) {
      this.toast.info('Sistema Atualizado', undefined, DURACAO_DO_AVISO);
    }
    if (!container) {
      return;
    }

    this.tinhaVersao = container.controller !== null;
    // Dispara em todas as abas do site: nenhuma fica na versão antiga, cujos arquivos saem do cache.
    container.addEventListener('controllerchange', () => {
      if (this.tinhaVersao) {
        this.historico?.replaceState({ ...this.historico.state, [MARCA]: true }, '');
        this.recarregar();
      }
      this.tinhaVersao = true;
    });

    let registro: ServiceWorkerRegistration;
    try {
      // Endereço relativo ao `<base href>`. `none` faz a busca por versão nova ignorar o cache HTTP.
      registro = await container.register('sw.js', { updateViaCache: 'none' });
    } catch {
      return; // Navegação privada ou bloqueio do navegador: o site funciona normalmente com internet.
    }

    this.oferecer(registro);
    this.acompanhar(registro);
    registro.addEventListener('updatefound', () => this.acompanhar(registro));
    this.buscarAoVoltar(registro);
  }

  protected recarregar(): void {
    this.documento.defaultView?.location.reload();
  }

  private retirarMarca(): boolean {
    const { [MARCA]: marca, ...estado } = this.historico?.state ?? {};
    if (marca) {
      this.historico?.replaceState(estado, '');
    }
    return marca === true;
  }

  private acompanhar(registro: ServiceWorkerRegistration): void {
    const novo = registro.installing;
    novo?.addEventListener('statechange', () => {
      if (novo.state === 'installed') {
        this.oferecer(registro);
      }
    });
  }

  /** Pergunta se a versão já baixada pode entrar em uso, porque recarregar apaga o que não foi salvo. */
  private oferecer(registro: ServiceWorkerRegistration): void {
    // Sem versão ativa, é a primeira visita: o navegador ativa sozinho.
    if (!registro.active || !registro.waiting) {
      return;
    }
    this.tinhaVersao = true;
    this.toast.show({
      tipo: 'info',
      mensagem: 'Há uma versão nova',
      chave: 'versao-nova',
      duracao: 0,
      acoes: [
        // A troca dispara o `controllerchange`, que recarrega a página. O `waiting` é lido no clique, porque uma
        // versão ainda mais nova pode ter tomado o lugar da que estava esperando.
        { label: 'Atualizar', callback: () => registro.waiting?.postMessage('ativar') },
        // A versão continua esperando, e é oferecida de novo ao abrir o site ou na próxima busca.
        { label: 'Depois', callback: () => undefined },
      ],
    });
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
        this.oferecer(registro); // A que ficou para depois não dispara outro `updatefound`.
        registro.update().catch(() => undefined); // Sem internet: tenta na próxima vez.
      }
    });
  }
}
