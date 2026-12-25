import { Component, computed, input, model, output } from '@angular/core';

export interface Forma {
  readonly codigo: string;
  readonly nome: string;
  /** Atributo `d` do `<path>`. */
  readonly desenho: string;
}

export interface GrupoDeFormas {
  readonly nome: string;
  readonly formas: readonly Forma[];
}

/**
 * Mapa com áreas clicáveis. Com mais de um grupo, o da área escolhida fica tingido e o que está sob o mouse clareia.
 * Pelo teclado, quem usa oferece uma lista que faz o mesmo que o clique.
 */
@Component({
  selector: 'app-mapa',
  templateUrl: './mapa.html',
  styleUrl: './mapa.css',
})
export class Mapa {
  readonly rotulo = input.required<string>();
  readonly viewBox = input.required<string>();
  readonly grupos = input.required<readonly GrupoDeFormas[]>();
  readonly codigo = model<string>();
  /** Avisa de todo clique, também na área que já estava escolhida. */
  readonly clicada = output<string>();
  /** Marca um lugar pequeno demais para se ver. */
  readonly ponto = input<{ readonly x: number; readonly y: number } | null>();
  /** Moldura de uma área desenhada fora do lugar real, no formato do atributo `d`. */
  readonly quadro = input<string | null>();

  protected readonly escolhida = computed(() => {
    const codigo = this.codigo();
    for (const grupo of codigo ? this.grupos() : []) {
      const forma = grupo.formas.find((item) => item.codigo === codigo);
      if (forma) {
        return { grupo: grupo.nome, desenho: forma.desenho };
      }
    }
    return null;
  });

  protected clicar(codigo: string): void {
    this.codigo.set(codigo);
    this.clicada.emit(codigo);
  }

  readonly grupoEscolhido = input<string>();
  protected readonly grupo = computed(() => this.grupoEscolhido() ?? this.escolhida()?.grupo);
}
