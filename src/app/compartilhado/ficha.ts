import { Component, computed, input, output } from '@angular/core';
import {
  IListaDescricaoItem,
  UiAviso,
  UiButton,
  UiCard,
  UiCopiar,
  UiEmptyState,
  UiListaDescricao,
} from '@masterkeymaterial/ui';
import { textoParaCopiar } from './valores';

/** Cartão com os dados de um lugar: vazio, carregando, com erro ou preenchido. */
@Component({
  selector: 'app-ficha',
  imports: [UiAviso, UiButton, UiCard, UiCopiar, UiEmptyState, UiListaDescricao],
  templateUrl: './ficha.html',
  styleUrl: './ficha.css',
})
export class Ficha {
  /** Vazio enquanto nada foi escolhido. */
  readonly nome = input.required<string>();
  readonly rotulos = input.required<readonly string[]>();
  readonly valores = input.required<Readonly<Record<string, string>> | null>();
  readonly carregando = input.required<boolean>();
  readonly erro = input<Error>();
  /** Largura mínima de cada coluna, como `240px`. Sem ela, os dados formam uma coluna só. */
  readonly coluna = input<string>();
  /** O que mostrar sem nada escolhido. Se faltar, o cartão não aparece. */
  readonly vazio = input<{
    readonly icone: string;
    readonly titulo: string;
    readonly descricao: string;
  }>();
  readonly tentarDeNovo = output();

  /** Os rótulos aparecem antes dos dados, para a altura não mudar quando eles chegam. */
  protected readonly itens = computed<IListaDescricaoItem[]>(() =>
    this.rotulos().map((rotulo) => ({ rotulo, valor: this.valores()?.[rotulo] })),
  );

  protected readonly texto = () =>
    textoParaCopiar(this.nome(), this.rotulos(), this.valores() ?? {});
}
