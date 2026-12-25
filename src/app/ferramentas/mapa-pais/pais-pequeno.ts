import {
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  resource,
  viewChild,
} from '@angular/core';
import { UiButton, UiSelect, UiSkeleton } from '@masterkeymaterial/ui';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { devolverFoco } from '../../compartilhado/foco';
import { Mapa } from '../../compartilhado/mapa';
import { caminhoDoPais, descreverPais, Pais, ROTULOS_DO_PAIS } from '../../compartilhado/pais';
import { nomeDoPais } from '../../compartilhado/paises';
import { abrirContornos } from './contornos';
import { criarLink, lerMapa, listar, localizar } from './mapa-pais.logica';
import { MAPAS_DE_PAISES } from './mapas';
import { Ruas } from './ruas';

/**
 * País do tamanho de Curitiba ou menor: um mapa só, com as divisões oficiais, e as ruas do país inteiro logo abaixo. As
 * divisões se destacam nos dois mapas, mas não têm link próprio.
 */
@Component({
  selector: 'app-pais-pequeno',
  imports: [Ficha, Mapa, Ruas, UiButton, UiSelect, UiSkeleton],
  templateUrl: './pais-pequeno.html',
  styleUrl: './mapa-pais.css',
})
export class PaisPequeno {
  /** Tem de estar em `PAISES_PEQUENOS`. */
  readonly pais = input.required<string>();
  /** Pede para mover a tela até o título com este `id`. */
  readonly ir = output<string>();

  protected readonly nome = computed(() => nomeDoPais(this.pais()));
  protected readonly link = computed(() => criarLink({ nivel: 'pais', codigo: this.pais() }));
  protected readonly mapa = computed(() => lerMapa(MAPAS_DE_PAISES[this.pais()]));
  protected readonly divisoes = computed(() => listar(this.mapa()));
  protected readonly divisao = linkedSignal<string, string | undefined>({
    source: this.pais,
    computation: () => undefined,
  });

  protected readonly rotulos = ROTULOS_DO_PAIS;
  protected readonly consulta = resource({
    params: () => this.pais(),
    loader: ({ params, abortSignal }) =>
      consultarApi<Pais>(caminhoDoPais(params), MASTERKEY_CHAVE, abortSignal),
  });
  protected readonly valores = computed(() => {
    const dados = this.consulta.hasValue() ? this.consulta.value() : null;
    return dados ? descreverPais(dados) : null;
  });

  protected readonly contornos = resource({
    params: () => this.pais().toLowerCase(),
    loader: ({ params, abortSignal }) => abrirContornos(params, abortSignal),
  });
  protected readonly areas = computed(() =>
    this.contornos.hasValue() ? localizar(this.divisoes(), this.contornos.value()) : null,
  );

  private readonly seletor = viewChild('seletor', { read: ElementRef });

  protected escolher(valor: unknown): void {
    this.divisao.set(typeof valor === 'string' && valor ? valor : undefined);
    if (this.divisao()) {
      this.ir.emit(this.link());
    }
  }

  protected limpar(evento: MouseEvent): void {
    this.divisao.set(undefined);
    devolverFoco(evento, this.seletor());
  }
}
