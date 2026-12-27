import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UiButtonNativo } from '@masterkeymaterial/ui';
import { agruparPorCategoria, CATALOGO } from '../catalogo';

/** Links reais, com a aparência do `ui-button`, para permitir abrir em nova aba e favoritar. */
@Component({
  selector: 'app-menu',
  imports: [RouterLink, RouterLinkActive, UiButtonNativo],
  template: `
    <nav aria-label="Ferramentas">
      <a
        uiButton
        tipo="sidebar-item"
        iconeNome="house"
        routerLink="/"
        routerLinkActive
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="{ exact: true }"
        (click)="navegou.emit()"
      >
        Início
      </a>
      @for (grupo of grupos; track grupo.categoria) {
        <h2>{{ grupo.categoria }}</h2>
        <ul>
          @for (ferramenta of grupo.ferramentas; track ferramenta.slug) {
            <li>
              <a
                uiButton
                tipo="sidebar-item"
                [iconeNome]="ferramenta.icone"
                [routerLink]="'/' + ferramenta.slug"
                routerLinkActive
                ariaCurrentWhenActive="page"
                (click)="navegou.emit()"
              >
                {{ ferramenta.titulo }}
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
    /* A biblioteca anima tudo, também a visibilidade: o link não receberia o foco ao abrir o menu. */
    a[uiButton].sidebar-item {
      transition-property: background-color, color;
    }
    /* Barra e negrito além da cor, para a cor não ser a única informação. */
    a[uiButton][aria-current] {
      box-shadow: inset 4px 0 var(--sys-primary-texto);
      font-weight: var(--sys-font-weight-semibold);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class Menu {
  readonly navegou = output();
  protected readonly grupos = agruparPorCategoria(CATALOGO);
}
