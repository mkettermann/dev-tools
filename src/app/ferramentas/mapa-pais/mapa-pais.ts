import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  inject,
  linkedSignal,
  resource,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  UiAviso,
  UiButton,
  UiCard,
  UiEmptyState,
  UiSelect,
  UiSkeleton,
} from '@masterkeymaterial/ui';
import { UiMapa } from '@masterkeymaterial/ui/mapa';
import { UiMapaRuas } from '@masterkeymaterial/ui/mapa-ruas';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { nomeDoPais, PAISES } from '../../compartilhado/paises';
import { abrirContornos, abrirPais, DO_OPENSTREETMAP } from './contornos';
import {
  caminhoDaCidade,
  caminhoDoEstado,
  Cidade,
  CIDADE_UNICA,
  criarLink,
  descreverCidade,
  descreverEstado,
  Estado,
  lerLink,
  lerMapa,
  listar,
  localizar,
  Passo,
  ROTULOS_DA_CIDADE,
  ROTULOS_DO_ESTADO,
} from './mapa-pais.logica';
import { abrirMapaDoEstado, MAPA_DO_BRASIL } from './mapas';
import { moverPara } from './mover';
import { OutroPais } from './outro-pais';
import { SERVIDOR_DAS_RUAS } from './servidor-das-ruas';

@Component({
  selector: 'app-mapa-pais',
  imports: [
    Ficha,
    NgTemplateOutlet,
    OutroPais,
    PaginaFerramenta,
    UiAviso,
    UiButton,
    UiCard,
    UiEmptyState,
    UiMapa,
    UiMapaRuas,
    UiSelect,
    UiSkeleton,
  ],
  templateUrl: './mapa-pais.html',
  styleUrl: './mapa-pais.css',
})
export class MapaPais {
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly parametros = toSignal(this.rota.queryParamMap, { requireSync: true });
  /** O que vem depois do `#`. É a única fonte do lugar escolhido no país: recarregar, voltar e compartilhar funcionam. */
  private readonly link = toSignal(this.rota.fragment, { requireSync: true });
  protected readonly passo = computed(() => lerLink(this.link()));

  protected readonly paises = PAISES.map((codigo) => ({
    k: codigo,
    v: nomeDoPais(codigo),
  })).sort((a, b) => a.v.localeCompare(b.v, 'pt-BR'));
  protected readonly pedido = computed(() => this.parametros().get('pais')?.toUpperCase());
  /** Só existe para um código da lista. */
  protected readonly pais = computed(() => PAISES.find((codigo) => codigo === this.pedido()));
  protected readonly doOpenStreetMap = computed(() => DO_OPENSTREETMAP.includes(this.pais() ?? ''));
  protected readonly brasil = computed(() => this.pais() === 'BR');
  protected readonly nomeDoPais = computed(() => {
    const pais = this.pais();
    return pais ? nomeDoPais(pais) : '';
  });

  /** O mapa dos outros países. Fica aqui, e não no componente deles, para a tela só ir ao título depois que ele abre. */
  protected readonly outroPais = resource({
    params: () => (this.brasil() ? undefined : this.pais()),
    loader: async ({ params, abortSignal }) => ({
      pais: params,
      mapa: await abrirPais(params, abortSignal),
    }),
  });

  protected readonly mapa = computed(() => (this.brasil() ? lerMapa(MAPA_DO_BRASIL) : null));
  protected readonly estados = computed(() => {
    const mapa = this.mapa();
    return mapa ? listar(mapa) : [];
  });

  protected readonly uf = computed(() => {
    const codigo = this.passo()?.codigo;
    return this.estados().find(({ k }) => k === codigo)?.k;
  });
  protected readonly nomeDoEstado = computed(
    () => this.estados().find(({ k }) => k === this.uf())?.v ?? '',
  );
  /** A região do estado escolhido, sozinha. Sem o grupo, que tingiria o mapa todo. */
  protected readonly regiao = computed(() => {
    const mapa = this.mapa();
    const nome = mapa?.regioes.find(({ codigo }) => codigo === this.uf())?.grupo;
    return mapa && nome
      ? {
          nome,
          caixa: mapa.caixas.get(nome) ?? '',
          estados: mapa.regioes
            .filter(({ grupo }) => grupo === nome)
            .map(({ codigo, nome, desenho }) => ({ codigo, nome, desenho })),
        }
      : null;
  });

  protected readonly cidadeUnica = computed(() => CIDADE_UNICA[this.uf() ?? '']);
  protected readonly arquivo = resource({
    params: () => {
      const pais = this.pais();
      const uf = this.uf();
      return pais && uf && !this.cidadeUnica() ? { pais, uf } : undefined;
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
  protected readonly cidadeEscolhida = computed(() => {
    const passo = this.passo();
    return (
      this.cidadeUnica() ??
      (passo?.nivel === 'cidade' ? this.cidades().find(({ k }) => k === passo.cidade) : undefined)
    );
  });
  protected readonly codigoDaCidade = computed(() => this.cidadeEscolhida()?.k);
  protected readonly nomeDaCidade = computed(() => this.cidadeEscolhida()?.v ?? '');

  /** O `id` do título de cada nível. */
  protected readonly links = computed(() => {
    const codigo = this.uf() ?? '';
    return {
      regiao: criarLink({ nivel: 'regiao', codigo }),
      estado: criarLink({ nivel: 'estado', codigo }),
      cidade: criarLink({ nivel: 'cidade', codigo, cidade: this.codigoDaCidade() ?? '' }),
    };
  });
  /** Com uma cidade só, os links do estado e da cidade levam ao mesmo título. */
  protected readonly idDoEstado = computed(() =>
    this.cidadeUnica() && this.passo()?.nivel === 'cidade'
      ? this.links().cidade
      : this.links().estado,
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

  /** Um arquivo serve para todas as cidades do estado: trocar de cidade não o baixa de novo. */
  protected readonly contornos = resource({
    params: () => (this.codigoDaCidade() ? `${this.pais()}-${this.uf()}`.toLowerCase() : undefined),
    loader: ({ params, abortSignal }) => abrirContornos(params, abortSignal),
  });
  protected readonly areaDaCidade = computed(() => {
    const cidade = this.cidadeEscolhida();
    return cidade && this.contornos.hasValue() ? localizar([cidade], this.contornos.value()) : null;
  });
  protected readonly sede = computed<[number, number] | null>(() => {
    const cidade = this.cidade.hasValue() ? this.cidade.value() : null;
    return cidade && cidade.latitude !== null && cidade.longitude !== null
      ? [cidade.latitude, cidade.longitude]
      : null;
  });

  protected readonly ruas = SERVIDOR_DAS_RUAS;

  /** Link aberto sem mover a tela, como ao limpar a cidade. */
  private parado: string | null = null;
  /** Título para onde a tela ainda precisa ir. O da cidade só existe depois que o mapa do estado abre. */
  private readonly destino = linkedSignal<string | null, string | null>({
    source: this.link,
    computation: (link) => (link === this.parado ? null : link),
  });

  constructor() {
    afterRenderEffect(() => {
      this.links();
      this.outroPais.status();
      const destino = this.destino();
      if (destino && moverPara(destino)) {
        this.destino.set(null);
      }
    });
  }

  private abrir(passo: Passo): void {
    this.ir(criarLink(passo));
  }

  protected ir(link: string): void {
    this.parado = null;
    if (link === this.link()) {
      // O roteador ignora o endereço repetido, mas a pessoa pode ter rolado a página.
      this.destino.set(link);
    } else {
      this.navegar(link);
    }
  }

  protected navegar(fragment?: string): void {
    this.router.navigate([], { queryParamsHandling: 'preserve', fragment });
  }

  protected escolherPais(pais: string | undefined): void {
    if (pais) {
      this.router.navigate([], { queryParams: { pais } });
    }
  }

  protected escolherEstado(codigo: string | undefined): void {
    if (codigo) {
      this.abrir({ nivel: 'regiao', codigo });
    } else {
      this.navegar();
    }
  }

  protected aprofundar(codigo: string): void {
    this.abrir({ nivel: 'estado', codigo });
  }

  protected escolherCidade(cidade: string | undefined): void {
    const codigo = this.uf();
    if (codigo && cidade) {
      this.abrir({ nivel: 'cidade', codigo, cidade });
    } else {
      this.fecharCidade();
    }
  }

  private fecharCidade(): void {
    this.parado = this.links().estado;
    this.navegar(this.parado);
  }
}
