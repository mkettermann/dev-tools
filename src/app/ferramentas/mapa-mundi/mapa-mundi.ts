import { Component, computed, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IButtonToggleOpcao,
  UiButtonNativo,
  UiButtonToggle,
  UiSelect,
} from '@masterkeymaterial/ui';
import { UiGlobo, UiMapa } from '@masterkeymaterial/ui/mapa';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { caminhoDoPais, descreverPais, Pais, ROTULOS_DO_PAIS } from '../../compartilhado/pais';
import { cortarNaBorda, lerMapa, levarParaEsfera, VIEW_BOX_PLANO } from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

const LUGARES = lerMapa(mapa);

type Formato = 'esfera' | 'plano';

@Component({
  selector: 'app-mapa-mundi',
  imports: [
    Ficha,
    PaginaFerramenta,
    RouterLink,
    UiButtonNativo,
    UiButtonToggle,
    UiGlobo,
    UiMapa,
    UiSelect,
  ],
  templateUrl: './mapa-mundi.html',
})
export class MapaMundi {
  protected readonly formatos: IButtonToggleOpcao<Formato>[] = [
    { chave: 'esfera', label: 'Esfera' },
    { chave: 'plano', label: 'Plano' },
  ];
  protected readonly formato = signal<Formato>('esfera');
  protected readonly viewBoxPlano = VIEW_BOX_PLANO;
  protected readonly rotulos = ROTULOS_DO_PAIS;
  protected readonly naEsfera = LUGARES.map(levarParaEsfera);
  protected readonly noPlano = LUGARES.map(cortarNaBorda);
  protected readonly opcoes = LUGARES.map(({ codigo, nome }) => ({ k: codigo, v: nome }));
  protected readonly vazio = {
    icone: 'globe-americas',
    titulo: 'Nenhum país escolhido',
    descricao: 'Clique em um país no mapa ou escolha na lista.',
  };

  protected readonly codigo = signal<string | undefined>(undefined);

  protected readonly consulta = resource({
    params: () => this.codigo(),
    loader: ({ params, abortSignal }) =>
      consultarApi<Pais>(caminhoDoPais(params), MASTERKEY_CHAVE, abortSignal),
  });
  protected readonly nome = computed(
    () => LUGARES.find(({ codigo }) => codigo === this.codigo())?.nome ?? '',
  );
  protected readonly valores = computed(() => {
    const dados = this.consulta.hasValue() ? this.consulta.value() : null;
    return dados ? descreverPais(dados) : null;
  });
}
