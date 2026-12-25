import {
  Component,
  computed,
  ElementRef,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import {
  UiButton,
  UiCard,
  UiEmptyState,
  UiIcon,
  UiSelect,
  UiSkeleton,
  UiToastService,
} from '@masterkeymaterial/ui';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { consultarPais } from './mapa-mundi.api';
import {
  agruparPorContinente,
  descrever,
  lerMapa,
  posicionar,
  ROTULOS,
  textoParaCopiar,
} from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

const FORMAS = lerMapa(mapa);

@Component({
  selector: 'app-mapa-mundi',
  imports: [PaginaFerramenta, UiButton, UiCard, UiEmptyState, UiIcon, UiSelect, UiSkeleton],
  templateUrl: './mapa-mundi.html',
  styleUrl: './mapa-mundi.css',
})
export class MapaMundi {
  protected readonly rotulos = ROTULOS;
  protected readonly continentes = agruparPorContinente(FORMAS.filter(({ desenho }) => desenho));
  protected readonly opcoes = FORMAS.map(({ codigo, nome }) => ({ k: codigo, v: nome }));

  protected readonly codigo = signal<string | undefined>(undefined);
  protected readonly escolhida = computed(() =>
    FORMAS.find(({ codigo }) => codigo === this.codigo()),
  );

  protected readonly consulta = resource({
    params: () => this.codigo(),
    loader: ({ params, abortSignal }) => consultarPais(params, MASTERKEY_CHAVE, abortSignal),
  });
  private readonly dados = computed(() =>
    this.consulta.hasValue() ? this.consulta.value() : undefined,
  );
  protected readonly nome = computed(() => this.escolhida()?.nome ?? '');
  protected readonly valores = computed(() => {
    const dados = this.dados();
    return dados ? descrever(dados) : null;
  });

  private readonly posicao = computed(() => {
    const dados = this.dados();
    return dados && !this.escolhida()?.desenho ? posicionar(dados) : undefined;
  });
  /** Marca o lugar que o mapa não desenha. O traço tem comprimento zero: só aparece a ponta redonda. */
  protected readonly ponto = computed(() => {
    const posicao = this.posicao();
    return posicao ? `M${posicao.x},${posicao.y}h0` : null;
  });
  protected readonly foraDoMapa = computed(() => this.posicao() === null);

  /** Lido em voz alta por leitores de tela. */
  protected readonly situacao = computed(() => {
    if (!this.codigo()) {
      return '';
    }
    if (this.consulta.isLoading()) {
      return `Buscando os dados de ${this.nome()}.`;
    }
    return this.valores() ? `Dados de ${this.nome()} carregados.` : '';
  });

  private readonly toast = inject(UiToastService);
  private readonly seletor = viewChild.required('seletor', { read: ElementRef });

  protected escolher(valor: unknown): void {
    this.codigo.set(typeof valor === 'string' && valor ? valor : undefined);
  }

  protected limpar(evento: MouseEvent): void {
    this.codigo.set(undefined);
    // Pelo teclado (`detail` zero), o foco se perderia: o botão fica desabilitado.
    if (evento.detail === 0) {
      this.seletor().nativeElement.querySelector('input')?.focus();
    }
  }

  protected async copiar(): Promise<void> {
    const valores = this.valores();
    if (!valores) {
      return;
    }
    try {
      await navigator.clipboard.writeText(textoParaCopiar(this.nome(), valores));
      this.toast.success('Dados copiados.');
    } catch {
      this.toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  }
}
