import { Component } from '@angular/core';
import { UiEmptyState } from '@masterkeymaterial/ui';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';

// Provisório: a ferramenta é implementada na Fase 1.
@Component({
  selector: 'app-jwt',
  imports: [PaginaFerramenta, UiEmptyState],
  template: `
    <app-pagina-ferramenta slug="jwt">
      <ui-empty-state
        iconeNome="tools"
        titulo="Em construção"
        descricao="O decodificador chega na próxima fase do projeto."
      />
    </app-pagina-ferramenta>
  `,
})
export class Jwt {}
