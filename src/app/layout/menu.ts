import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UiIcon } from '@masterkeymaterial/ui';
import { agruparPorCategoria, CATALOGO } from '../catalogo';

/** Links reais (e não `ui-button`) para permitir abrir em nova aba e favoritar. */
@Component({
  selector: 'app-menu',
  imports: [RouterLink, RouterLinkActive, UiIcon],
  template: `
    <nav aria-label="Ferramentas">
      <a
        routerLink="/"
        routerLinkActive="atual"
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="{ exact: true }"
        (click)="navegou.emit()"
      >
        <ui-icon name="house" /> Início
      </a>
      @for (grupo of grupos; track grupo.categoria) {
        <h2>{{ grupo.categoria }}</h2>
        <ul>
          @for (ferramenta of grupo.ferramentas; track ferramenta.slug) {
            <li>
              <a
                [routerLink]="'/' + ferramenta.slug"
                routerLinkActive="atual"
                ariaCurrentWhenActive="page"
                (click)="navegou.emit()"
              >
                <ui-icon [name]="ferramenta.icone" /> {{ ferramenta.titulo }}
              </a>
            </li>
          }
        </ul>
      }
    </nav>
  `,
  styles: `
    h2 {
      margin: var(--sys-space-md) var(--sys-space-sm) var(--sys-space-2xs);
      font: var(--sys-text-label);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: flex;
      align-items: center;
      gap: var(--sys-space-xs);
      min-height: var(--sys-control-height-md);
      padding: var(--sys-space-2xs) var(--sys-space-sm);
      border-inline-start: 4px solid transparent;
      border-radius: var(--sys-radius-sm);
      color: inherit;
      text-decoration: none;
    }
    a:hover {
      background: var(--sys-primary-15);
    }
    /* Barra e negrito além da cor, para a cor não ser a única informação. */
    .atual {
      border-inline-start-color: var(--sys-primary-texto);
      background: var(--sys-primary-15);
      font-weight: var(--sys-font-weight-semibold);
    }
  `,
})
export class Menu {
  readonly navegou = output();
  protected readonly grupos = agruparPorCategoria(CATALOGO);
}
