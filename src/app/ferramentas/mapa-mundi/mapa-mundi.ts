import {
  afterNextRender,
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
import { descrever, lerMapa, ROTULOS, textoParaCopiar } from './mapa-mundi.logica';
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
  protected readonly formas = FORMAS;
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
  protected readonly nome = computed(() => this.dados()?.pais.nome ?? this.escolhida()?.nome ?? '');
  protected readonly valores = computed(() => {
    const dados = this.dados();
    return dados ? descrever(dados) : null;
  });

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

  constructor() {
    afterNextRender(() => this.focarSeletor());
  }

  protected escolher(valor: unknown): void {
    this.codigo.set(typeof valor === 'string' && valor ? valor : undefined);
  }

  protected limpar(): void {
    this.codigo.set(undefined);
    this.focarSeletor();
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

  private focarSeletor(): void {
    this.seletor().nativeElement.querySelector('input')?.focus({ preventScroll: true });
  }
}
