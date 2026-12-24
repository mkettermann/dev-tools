import { Component, computed, input } from '@angular/core';
import { UiIcon } from '@masterkeymaterial/ui';
import { ferramentaPorSlug } from '../catalogo';

/** Moldura comum das páginas de ferramenta: título, descrição e aviso de privacidade. */
@Component({
  selector: 'app-pagina-ferramenta',
  imports: [UiIcon],
  template: `
    <header>
      <h1>{{ ferramenta().titulo }}</h1>
      <p>{{ ferramenta().descricao }}</p>
    </header>
    <ng-content />
    <p class="privacidade">
      <ui-icon name="shield-lock" />
      Processado no seu navegador. Nada é enviado nem salvo.
    </p>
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
    .privacidade {
      display: flex;
      align-items: center;
      gap: var(--sys-space-xs);
      font: var(--sys-text-caption);
    }
  `,
})
export class PaginaFerramenta {
  readonly slug = input.required<string>();
  protected readonly ferramenta = computed(() => ferramentaPorSlug(this.slug()));
}
