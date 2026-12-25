import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { UiButton } from '@masterkeymaterial/ui';
import { Mapa } from '../../compartilhado/mapa';
import {
  desenharGrade,
  interpolar,
  montarTerritorios,
  normalizar,
  projetar,
  projetarPonto,
  VIEW_BOX,
} from './globo.logica';
import type { Coordenadas, Lugar } from './mapa-mundi.logica';

const ZOOM_MAXIMO = 6;
const FATOR_DO_ZOOM = 1.5;
const DURACAO = 600;
/** Menos que isso, em pixels, é clique, e não arraste. */
const FOLGA_DO_CLIQUE = 5;

/** O mapa-múndi em uma esfera que gira ao arrastar ou pelas setas. Escolher um país o traz para a frente. */
@Component({
  selector: 'app-globo',
  imports: [Mapa, UiButton],
  templateUrl: './globo.html',
  styleUrl: './globo.css',
})
export class Globo {
  readonly lugares = input.required<readonly Lugar[]>();
  readonly codigo = model<string>();
  readonly grupoEscolhido = input<string>();
  /** Onde fica o lugar escolhido, quando ele não tem desenho. */
  readonly coordenadas = input<Coordenadas>();

  protected readonly viewBox = VIEW_BOX;
  protected readonly zoomMaximo = ZOOM_MAXIMO;
  protected readonly centro = signal<Coordenadas>({ latitude: -10, longitude: -50 });
  protected readonly zoom = signal(1);
  protected readonly arrastando = signal(false);

  private readonly territorios = computed(() => montarTerritorios(this.lugares()));
  protected readonly grupos = computed(() => projetar(this.territorios(), this.centro()));
  protected readonly grade = computed(() => desenharGrade(this.centro()));
  protected readonly ponto = computed(() => {
    const lugar = this.coordenadas();
    return lugar ? projetarPonto(lugar, this.centro()) : null;
  });
  private readonly destino = computed(
    () =>
      this.territorios().find(({ codigo }) => codigo === this.codigo())?.centro ??
      this.coordenadas(),
  );

  private quadro = 0;
  private toque: { x: number; y: number; id: number; centro: Coordenadas; raio: number } | null =
    null;
  private arrastou = false;

  constructor() {
    const elemento: HTMLElement = inject(ElementRef).nativeElement;
    // Na captura, antes do país: soltar o mouse depois de girar não pode escolher um.
    elemento.addEventListener(
      'click',
      (evento) => {
        if (this.arrastou) {
          evento.stopPropagation();
          this.arrastou = false;
        }
      },
      { capture: true },
    );
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.quadro));

    let aberto = false;
    effect(() => {
      const destino = this.destino();
      if (destino) {
        untracked(() => this.girarAte(destino, aberto));
      }
      aberto = true;
    });
  }

  private girarAte(destino: Coordenadas, animado: boolean): void {
    cancelAnimationFrame(this.quadro);
    if (!animado || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.centro.set(destino);
      return;
    }
    const origem = this.centro();
    const inicio = performance.now();
    const avancar = () => {
      const parte = Math.min(1, (performance.now() - inicio) / DURACAO);
      this.centro.set(interpolar(origem, destino, 1 - (1 - parte) ** 3));
      if (parte < 1) {
        this.quadro = requestAnimationFrame(avancar);
      }
    };
    this.quadro = requestAnimationFrame(avancar);
  }

  protected iniciarArraste(evento: PointerEvent): void {
    if (!evento.isPrimary || evento.button !== 0) {
      return;
    }
    cancelAnimationFrame(this.quadro);
    this.arrastou = false;
    this.toque = {
      x: evento.clientX,
      y: evento.clientY,
      id: evento.pointerId,
      centro: this.centro(),
      raio: (evento.currentTarget as HTMLElement).clientWidth / 2,
    };
  }

  protected arrastar(evento: PointerEvent): void {
    const { toque } = this;
    if (toque?.id !== evento.pointerId) {
      return;
    }
    const [dx, dy] = [evento.clientX - toque.x, evento.clientY - toque.y];
    if (!this.arrastando()) {
      if (Math.hypot(dx, dy) < FOLGA_DO_CLIQUE) {
        return;
      }
      this.arrastou = true;
      this.arrastando.set(true);
      // Continua girando com o ponteiro fora da esfera.
      (evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId);
    }
    const graus = 180 / Math.PI / toque.raio;
    this.centro.set(
      normalizar({
        latitude: toque.centro.latitude + dy * graus,
        longitude: toque.centro.longitude - dx * graus,
      }),
    );
  }

  protected terminarArraste(): void {
    this.toque = null;
    this.arrastando.set(false);
  }

  protected aproximar(vezes: 1 | -1): void {
    this.zoom.update((zoom) => Math.max(1, Math.min(ZOOM_MAXIMO, zoom * FATOR_DO_ZOOM ** vezes)));
  }

  protected usarTeclado(evento: KeyboardEvent): void {
    if (evento.ctrlKey || evento.altKey || evento.metaKey) {
      return;
    }
    const passo = 15 / this.zoom();
    const giros: Record<string, readonly [latitude: number, longitude: number]> = {
      ArrowUp: [passo, 0],
      ArrowDown: [-passo, 0],
      ArrowLeft: [0, -passo],
      ArrowRight: [0, passo],
    };
    const giro = giros[evento.key];
    if (giro) {
      cancelAnimationFrame(this.quadro);
      this.centro.update(({ latitude, longitude }) =>
        normalizar({ latitude: latitude + giro[0], longitude: longitude + giro[1] }),
      );
    } else if (evento.key === '+' || evento.key === '=') {
      this.aproximar(1);
    } else if (evento.key === '-') {
      this.aproximar(-1);
    } else {
      return;
    }
    evento.preventDefault();
  }
}
