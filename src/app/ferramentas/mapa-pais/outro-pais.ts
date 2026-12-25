import { Component, computed, ElementRef, input, output, resource, viewChild } from '@angular/core';
import { UiButton, UiSelect } from '@masterkeymaterial/ui';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { devolverFoco } from '../../compartilhado/foco';
import { Mapa } from '../../compartilhado/mapa';
import { caminhoDoPais, descreverPais, Pais, ROTULOS_DO_PAIS } from '../../compartilhado/pais';
import { nomeDoPais } from '../../compartilhado/paises';
import type { MapaDoPais } from './contornos';
import { desenharPais, enquadrarArea } from './desenho-do-pais';
import { criarLink, descreverDivisao, Passo, ROTULOS_DA_DIVISAO } from './mapa-pais.logica';
import { Ruas } from './ruas';

/**
 * Qualquer país menos o Brasil: o mapa e, abaixo, as ruas e os dados. Com divisões, as ruas são as da divisão escolhida. Sem
 * divisões, são as do país inteiro e aparecem desde o começo.
 */
@Component({
  selector: 'app-outro-pais',
  imports: [Ficha, Mapa, Ruas, UiButton, UiSelect],
  templateUrl: './outro-pais.html',
  styleUrl: './mapa-pais.css',
})
export class OutroPais {
  readonly pais = input.required<string>();
  readonly mapa = input.required<MapaDoPais>();
  /** O que o link da página pede. */
  readonly passo = input.required<Passo | null>();
  /** Pede para abrir este link e mover a tela até o título com este `id`. */
  readonly ir = output<string>();
  /** Pede para voltar ao país, sem divisão escolhida. */
  readonly limpar = output();

  protected readonly nome = computed(() => nomeDoPais(this.pais()));
  protected readonly desenho = computed(() => desenharPais(this.mapa(), this.nome()));
  protected readonly grupos = computed(() => [{ nome: '', formas: this.desenho().formas }]);
  /** Vazio no país sem divisões. */
  protected readonly divisoes = computed(() =>
    this.mapa()
      .areas.filter(({ codigo }) => codigo !== this.pais() || this.mapa().areas.length > 1)
      .map(({ codigo, nome }) => ({ k: codigo, v: nome }))
      .sort((a, b) => a.v.localeCompare(b.v, 'pt-BR')),
  );

  /** A divisão escolhida ou, no país sem divisões, o país inteiro. */
  protected readonly area = computed(() => {
    const { areas } = this.mapa();
    if (!this.divisoes().length) {
      return areas[0];
    }
    const passo = this.passo();
    return passo?.nivel === 'divisao'
      ? areas.find(({ codigo }) => codigo === passo.codigo)
      : undefined;
  });
  protected readonly nomeDaArea = computed(() => this.area()?.nome || this.nome());
  protected readonly link = computed(() =>
    criarLink({
      nivel: this.divisoes().length ? 'divisao' : 'pais',
      codigo: this.area()?.codigo ?? '',
    }),
  );
  protected readonly nasRuas = computed(() => {
    const area = this.area();
    return area ? [{ codigo: area.codigo, nome: this.nomeDaArea(), aneis: area.aneis }] : [];
  });
  protected readonly limites = computed(() => {
    const area = this.area();
    return area ? enquadrarArea(this.mapa(), area) : null;
  });
  protected readonly ponto = computed(() =>
    this.divisoes().length ? this.desenho().pontos.get(this.area()?.codigo ?? '') : null,
  );
  /** Nomes das áreas que ficam em quadros, como "Alasca e Havaí". */
  protected readonly nosQuadros = computed(() =>
    new Intl.ListFormat('pt-BR').format(
      this.mapa()
        .areas.filter(({ quadro }) => quadro)
        .map(({ nome }) => nome),
    ),
  );

  protected readonly rotulosDaDivisao = ROTULOS_DA_DIVISAO;
  protected readonly valoresDaDivisao = computed(() => {
    const area = this.area();
    return area ? descreverDivisao(area, this.pais(), this.nome()) : null;
  });

  protected readonly rotulosDoPais = ROTULOS_DO_PAIS;
  /** Trocar de divisão não consulta de novo. */
  protected readonly consulta = resource({
    params: () => (this.area() ? this.pais() : undefined),
    loader: ({ params, abortSignal }) =>
      consultarApi<Pais>(caminhoDoPais(params), MASTERKEY_CHAVE, abortSignal),
  });
  protected readonly valoresDoPais = computed(() => {
    const dados = this.consulta.hasValue() ? this.consulta.value() : null;
    return dados ? descreverPais(dados) : null;
  });

  private readonly seletor = viewChild('seletor', { read: ElementRef });

  protected escolher(codigo: unknown): void {
    if (typeof codigo === 'string' && codigo) {
      this.ir.emit(criarLink({ nivel: 'divisao', codigo }));
    } else {
      this.limpar.emit();
    }
  }

  protected limparDivisao(evento: MouseEvent): void {
    this.limpar.emit();
    devolverFoco(evento, this.seletor());
  }
}
