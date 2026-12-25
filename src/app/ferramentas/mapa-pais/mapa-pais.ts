import {
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  resource,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { UiButton, UiCard, UiEmptyState, UiSelect, UiSkeleton } from '@masterkeymaterial/ui';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { devolverFoco } from '../../compartilhado/foco';
import { Mapa } from '../../compartilhado/mapa';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { nomeDoPais, PAISES_COM_MAPA } from '../../compartilhado/paises';
import {
  caminhoDaCidade,
  caminhoDoEstado,
  Cidade,
  descreverCidade,
  descreverEstado,
  Estado,
  lerMapa,
  listar,
  ROTULOS_DA_CIDADE,
  ROTULOS_DO_ESTADO,
} from './mapa-pais.logica';
import { abrirMapaDoEstado, MAPAS_DE_PAISES } from './mapas';

@Component({
  selector: 'app-mapa-pais',
  imports: [Ficha, Mapa, PaginaFerramenta, UiButton, UiCard, UiEmptyState, UiSelect, UiSkeleton],
  templateUrl: './mapa-pais.html',
  styleUrl: './mapa-pais.css',
})
export class MapaPais {
  private readonly router = inject(Router);
  private readonly parametros = toSignal(inject(ActivatedRoute).queryParamMap, {
    requireSync: true,
  });

  protected readonly paises = PAISES_COM_MAPA.map((codigo) => ({
    k: codigo,
    v: nomeDoPais(codigo),
  }));
  protected readonly pedido = computed(() => this.parametros().get('pais')?.toUpperCase());
  /** Só existe para país com mapa. */
  protected readonly pais = computed(() =>
    PAISES_COM_MAPA.find((codigo) => codigo === this.pedido()),
  );
  protected readonly nomeDoPais = computed(() => {
    const pais = this.pais();
    return pais ? nomeDoPais(pais) : '';
  });

  protected readonly mapa = computed(() => {
    const pais = this.pais();
    return pais ? lerMapa(MAPAS_DE_PAISES[pais]) : null;
  });
  protected readonly estados = computed(() => {
    const mapa = this.mapa();
    return mapa ? listar(mapa) : [];
  });

  /** Trocar o país limpa o estado, e trocar o estado limpa a cidade. */
  protected readonly uf = linkedSignal<string | undefined, string | undefined>({
    source: this.pais,
    computation: () => undefined,
  });
  protected readonly codigoDaCidade = linkedSignal<string | undefined, string | undefined>({
    source: this.uf,
    computation: () => undefined,
  });

  protected readonly nomeDoEstado = computed(
    () => this.estados().find(({ k }) => k === this.uf())?.v ?? '',
  );
  protected readonly regiao = computed(() =>
    this.mapa()?.grupos.find(({ formas }) => formas.some(({ codigo }) => codigo === this.uf())),
  );

  protected readonly arquivo = resource({
    params: () => {
      const pais = this.pais();
      const uf = this.uf();
      return pais && uf ? { pais, uf } : undefined;
    },
    loader: async ({ params }) => lerMapa(await abrirMapaDoEstado(params.pais, params.uf)),
  });
  protected readonly mapaDoEstado = computed(() =>
    this.arquivo.hasValue() ? this.arquivo.value() : undefined,
  );
  protected readonly cidades = computed(() => {
    const mapa = this.mapaDoEstado();
    return mapa ? listar(mapa) : [];
  });
  protected readonly nomeDaCidade = computed(
    () => this.cidades().find(({ k }) => k === this.codigoDaCidade())?.v ?? '',
  );

  protected readonly rotulosDoEstado = ROTULOS_DO_ESTADO;
  protected readonly estado = resource({
    params: () => this.uf(),
    loader: ({ params, abortSignal }) =>
      consultarApi<Estado>(caminhoDoEstado(params), MASTERKEY_CHAVE, abortSignal),
  });
  protected readonly valoresDoEstado = computed(() => {
    const estado = this.estado.hasValue() ? this.estado.value() : null;
    return estado ? descreverEstado(estado) : null;
  });

  protected readonly rotulosDaCidade = ROTULOS_DA_CIDADE;
  protected readonly cidade = resource({
    params: () => this.codigoDaCidade(),
    loader: ({ params, abortSignal }) =>
      consultarApi<Cidade>(caminhoDaCidade(params), MASTERKEY_CHAVE, abortSignal),
  });
  protected readonly valoresDaCidade = computed(() => {
    const cidade = this.cidade.hasValue() ? this.cidade.value() : null;
    return cidade ? descreverCidade(cidade) : null;
  });

  private readonly seletorDeEstado = viewChild('seletorDeEstado', { read: ElementRef });
  private readonly seletorDeCidade = viewChild('seletorDeCidade', { read: ElementRef });

  protected escolherPais(valor: unknown): void {
    if (valor) {
      this.router.navigate([], { queryParams: { pais: valor } });
    }
  }

  protected escolherEstado(valor: unknown): void {
    this.uf.set(typeof valor === 'string' && valor ? valor : undefined);
  }

  protected escolherCidade(valor: unknown): void {
    this.codigoDaCidade.set(typeof valor === 'string' && valor ? valor : undefined);
  }

  protected limpar(evento: MouseEvent): void {
    this.uf.set(undefined);
    devolverFoco(evento, this.seletorDeEstado());
  }

  protected limparCidade(evento: MouseEvent): void {
    this.codigoDaCidade.set(undefined);
    devolverFoco(evento, this.seletorDeCidade());
  }
}
