import { Component, computed, inject, input, output } from '@angular/core';
import {
  UiButton,
  UiCard,
  UiEmptyState,
  UiIcon,
  UiSkeleton,
  UiToastService,
} from '@masterkeymaterial/ui';
import { textoParaCopiar } from './valores';

/** Cartão com os dados de um lugar: vazio, carregando, com erro ou preenchido. */
@Component({
  selector: 'app-ficha',
  imports: [UiButton, UiCard, UiEmptyState, UiIcon, UiSkeleton],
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
  /** Frase acima dos dados. */
  readonly aviso = input('');
  /** O que mostrar sem nada escolhido. Se faltar, o cartão não aparece. */
  readonly vazio = input<{
    readonly icone: string;
    readonly titulo: string;
    readonly descricao: string;
  }>();
  readonly tentarDeNovo = output();

  /** Lido em voz alta por leitores de tela. */
  protected readonly situacao = computed(() => {
    if (!this.nome()) {
      return '';
    }
    if (this.carregando()) {
      return `Buscando os dados de ${this.nome()}.`;
    }
    return this.valores() ? `Dados de ${this.nome()} carregados.` : '';
  });

  private readonly toast = inject(UiToastService);

  protected async copiar(): Promise<void> {
    const valores = this.valores();
    if (!valores) {
      return;
    }
    try {
      await navigator.clipboard.writeText(textoParaCopiar(this.nome(), this.rotulos(), valores));
      this.toast.success('Dados copiados.');
    } catch {
      this.toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  }
}
