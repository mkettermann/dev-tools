import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import type { FeatureGroup, Map as MapaLeaflet, Polygon } from 'leaflet';
import estilo from 'leaflet/dist/leaflet.css' with { loader: 'text' };
import { RUAS_OSM } from '../../catalogo';
import type { Coordenada } from './contornos';
import { type AreaNasRuas, enquadrar } from './ruas.logica';

type Leaflet = typeof import('leaflet/dist/leaflet-src.esm.js');

/** Só quem abre um mapa de ruas carrega o estilo do Leaflet, uma vez. */
function aplicarEstilo(): void {
  const id = 'estilo-leaflet';
  if (!document.getElementById(id)) {
    const elemento = document.createElement('style');
    elemento.id = id;
    elemento.textContent = estilo;
    document.head.append(elemento);
  }
}

/** Último nível do Mapa do país: ruas do OpenStreetMap, com o Leaflet, e o contorno das áreas por cima. */
@Component({
  selector: 'app-ruas',
  template: `
    <div #caixa class="caixa" role="region" [attr.aria-label]="rotulo()"></div>
    @if (falha(); as mensagem) {
      <p role="alert">{{ mensagem }}</p>
    }
  `,
  styleUrl: './ruas.css',
  // O Leaflet cria os próprios elementos, que não recebem o atributo de estilo do componente.
  encapsulation: ViewEncapsulation.None,
})
export class Ruas {
  readonly rotulo = input.required<string>();
  readonly areas = input.required<readonly AreaNasRuas[]>();
  /** Área em destaque, quando há mais de uma. */
  readonly escolhida = input<string>();
  readonly sede = input<Coordenada | null>(null);

  protected readonly falha = signal('');
  private readonly caixa = viewChild.required<ElementRef<HTMLElement>>('caixa');
  private readonly pronto = signal<{
    L: Leaflet;
    mapa: MapaLeaflet;
    contornos: FeatureGroup;
    sede: FeatureGroup;
  } | null>(null);
  private readonly poligonos = signal<ReadonlyMap<string, Polygon>>(new Map());

  constructor() {
    let destruido = false;
    inject(DestroyRef).onDestroy(() => {
      destruido = true;
      this.pronto()?.mapa.remove();
    });
    afterNextRender(async () => {
      try {
        const L = await import('leaflet/dist/leaflet-src.esm.js');
        if (!destruido) {
          aplicarEstilo();
          this.pronto.set(this.criar(L));
        }
      } catch {
        this.falha.set('O mapa de ruas não abriu. Confira sua internet e recarregue a página.');
      }
    });

    effect(() => {
      const pronto = this.pronto();
      const areas = this.areas();
      if (!pronto) {
        return;
      }
      const { L, mapa, contornos } = pronto;
      contornos.clearLayers();
      this.poligonos.set(
        new Map(
          areas.map(({ codigo, nome, aneis }) => [
            codigo,
            // Os anéis juntos formam um desenho só: o que fica dentro de outro vira um furo.
            L.polygon([...aneis], { className: 'contorno' })
              .bindTooltip(nome, { sticky: true })
              .addTo(contornos),
          ]),
        ),
      );
      const limites = enquadrar(areas);
      if (limites) {
        mapa.fitBounds(limites, { animate: false, padding: [16, 16] });
      }
    });

    effect(() => {
      const escolhida = this.escolhida();
      for (const [codigo, poligono] of this.poligonos()) {
        poligono.getElement()?.classList.toggle('escolhido', codigo === escolhida);
        if (codigo === escolhida) {
          poligono.bringToFront();
        }
      }
    });

    effect(() => {
      const pronto = this.pronto();
      const sede = this.sede();
      if (!pronto) {
        return;
      }
      pronto.sede.clearLayers();
      if (sede) {
        pronto.L.circleMarker(sede, { radius: 8, className: 'sede', pane: 'markerPane' })
          .bindTooltip('Sede')
          .addTo(pronto.sede);
      }
    });
  }

  private criar(L: Leaflet) {
    const parado = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const mapa = L.map(this.caixa().nativeElement, {
      zoomControl: false,
      // A roda do mouse rola a página até a pessoa clicar no mapa.
      scrollWheelZoom: false,
      zoomAnimation: !parado,
      fadeAnimation: !parado,
      inertia: !parado,
    }).setView([0, 0], 2);
    mapa.on('focus', () => mapa.scrollWheelZoom.enable());
    mapa.on('blur', () => mapa.scrollWheelZoom.disable());
    L.control.zoom({ zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
    mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');

    L.tileLayer(`${RUAS_OSM}/{z}/{x}/{y}.png`, {
      maxZoom: 19,
      attribution:
        '© colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      // O OpenStreetMap recusa pedidos sem a origem, que o resto do site não envia.
      referrerPolicy: 'strict-origin-when-cross-origin',
    })
      .on('tileerror', () =>
        this.falha.set('Parte das ruas não carregou. O contorno continua no lugar certo.'),
      )
      .on('loading', () => this.falha.set(''))
      .addTo(mapa);
    return {
      L,
      mapa,
      contornos: L.featureGroup().addTo(mapa),
      sede: L.featureGroup().addTo(mapa),
    };
  }
}
