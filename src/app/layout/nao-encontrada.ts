import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiButtonNativo, UiEmptyState } from '@masterkeymaterial/ui';

@Component({
  selector: 'app-nao-encontrada',
  imports: [RouterLink, UiButtonNativo, UiEmptyState],
  template: `
    <h1>Página não encontrada</h1>
    <ui-empty-state
      iconeNome="compass"
      titulo="Não há nada neste endereço"
      descricao="Confira se o link foi copiado por inteiro ou procure a ferramenta na página inicial."
    >
      <a slot="acao" uiButton routerLink="/">Ir para o início</a>
    </ui-empty-state>
  `,
  styles: `
    h1 {
      margin: 0;
      font-size: var(--sys-font-size-2xl);
    }
  `,
})
export class NaoEncontrada {}
