import { Component, computed, input } from '@angular/core';
import { ferramentaPorSlug, mesPorExtenso } from '../catalogo';

/** Moldura comum das páginas de ferramenta: título, descrição e mês da última atualização. */
@Component({
  selector: 'app-pagina-ferramenta',
  template: `
    <header>
      <h1>{{ ferramenta().titulo }}</h1>
      <p>{{ ferramenta().descricao }}</p>
      @if (ferramenta().atualizadaEm; as data) {
        <p class="atualizacao">
          Última atualização: <time [attr.datetime]="data">{{ mesPorExtenso(data) }}</time>
        </p>
      }
    </header>
    <ng-content />
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--sys-space-lg);
    }
    h1 {
      margin: 0 0 var(--sys-space-2xs);
      font-size: var(--sys-font-size-2xl);
      line-height: var(--sys-line-height-tight);
    }
    p {
      margin: 0;
    }
    .atualizacao {
      margin-top: var(--sys-space-2xs);
      font: var(--sys-text-caption);
    }
  `,
})
export class PaginaFerramenta {
  readonly slug = input.required<string>();
  protected readonly mesPorExtenso = mesPorExtenso;
  protected readonly ferramenta = computed(() => ferramentaPorSlug(this.slug()));
}
