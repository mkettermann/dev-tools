import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import {
  IButtonToggleOpcao,
  ITimelineItem,
  UiAviso,
  UiButton,
  UiButtonToggle,
  UiCampo,
  UiCheckBox,
  UiCodigo,
  UiControle,
  UiListaDescricao,
  UiTimeline,
} from '@masterkeymaterial/ui';
import { consultarApi, ErroDaApi } from '../../compartilhado/api-masterkey';
import { DadosSalvos } from '../../compartilhado/banco';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { Salvos } from '../../compartilhado/salvos';
import {
  analisar,
  caminhoDoDiagnostico,
  Certeza,
  DiagnosticoDaApi,
  lerDiagnostico,
  lerSaida,
  lerUrl,
  montarComando,
  recusaDaApi,
  Terminal,
} from './caminho-url.logica';

type Modo = 'api' | 'terminal';

/** A API leva até 20 segundos quando o destino não responde. */
const LIMITE_DA_CONSULTA_MS = 30_000;

const CERTEZAS: Readonly<Record<Certeza, { texto: string; tema?: ITimelineItem['tema'] }>> = {
  confirmado: { texto: 'confirmado', tema: 'success' },
  provavel: { texto: 'provável', tema: 'info' },
  'sem-evidencia': { texto: 'sem evidência' },
  falhou: { texto: 'falhou', tema: 'error' },
};

@Component({
  selector: 'app-caminho-url',
  imports: [
    PaginaFerramenta,
    Salvos,
    UiAviso,
    UiButton,
    UiButtonToggle,
    UiCampo,
    UiCheckBox,
    UiCodigo,
    UiControle,
    UiListaDescricao,
    UiTimeline,
  ],
  templateUrl: './caminho-url.html',
  styleUrl: './caminho-url.css',
})
export class CaminhoUrl {
  protected readonly terminais: IButtonToggleOpcao<Terminal>[] = [
    { chave: 'powershell', label: 'Windows (PowerShell)' },
    { chave: 'unix', label: 'Linux ou macOS' },
  ];
  protected readonly modos: IButtonToggleOpcao<Modo>[] = [
    { chave: 'api', label: 'API MasterKey' },
    { chave: 'terminal', label: 'Meu terminal' },
  ];
  protected readonly url = signal('');
  protected readonly modo = signal<Modo>('api');
  protected readonly terminal = signal<Terminal>('powershell');
  protected readonly comCorpo = signal(false);
  protected readonly saida = signal('');

  /** O que o botão Salvar guarda: só os campos de entrada. */
  protected readonly dados = computed<DadosSalvos | null>(() =>
    this.url() || this.saida()
      ? {
          url: this.url(),
          modo: this.modo(),
          terminal: this.terminal(),
          comCorpo: this.comCorpo(),
          saida: this.saida(),
        }
      : null,
  );

  private readonly campoUrl = viewChild.required<ElementRef<HTMLInputElement>>('campoUrl');
  private readonly endereco = computed(() => lerUrl(this.url()));
  protected readonly erroUrl = computed(() => {
    const endereco = this.endereco();
    if (endereco.tipo === 'erro') {
      return endereco.mensagem;
    }
    return this.modo() === 'api' ? recusaDaApi(endereco) : '';
  });
  protected readonly podeConsultar = computed(
    () => this.endereco().tipo === 'url' && !this.erroUrl(),
  );

  /** Nos testes, a constante é vazia, e o campo recebe uma chave fictícia. */
  protected readonly chave: string = MASTERKEY_CHAVE;
  /** URL enviada à API. Só muda pelo botão: digitar não consulta, mas descarta o resultado da URL anterior. */
  private readonly pedida = signal<string | undefined>(undefined);
  protected readonly consulta = resource({
    params: () => this.pedida(),
    loader: async ({ params, abortSignal }) => {
      const dados = await consultarApi<DiagnosticoDaApi>(
        caminhoDoDiagnostico(params),
        this.chave,
        abortSignal,
        LIMITE_DA_CONSULTA_MS,
      );
      if (!dados) {
        throw new ErroDaApi('A API não tem mais esta consulta. Use o seu terminal.');
      }
      return dados;
    },
  });
  protected readonly erroConsulta = computed(() => {
    const erro = this.consulta.error();
    return erro instanceof ErroDaApi && erro.codigo === 'API_QUERY_INVALID'
      ? 'A API só consulta endereços públicos. Se este for interno ou de VPN, use o seu terminal.'
      : (erro?.message ?? '');
  });
  protected readonly comando = computed(() =>
    montarComando(this.endereco(), this.terminal(), this.comCorpo()),
  );

  private readonly coleta = computed(() => lerSaida(this.saida()));
  protected readonly erroSaida = computed(() =>
    this.saida().trim() && !this.coleta()
      ? 'Não há resposta do nslookup nem do curl neste texto. Confira se a saída foi copiada inteira.'
      : '',
  );
  protected readonly analise = computed(() => {
    if (this.modo() === 'api') {
      return this.consulta.hasValue() ? analisar(lerDiagnostico(this.consulta.value())) : null;
    }
    const coleta = this.coleta();
    return coleta && analisar(coleta);
  });
  protected readonly etapas = computed<ITimelineItem[]>(
    () =>
      this.analise()?.etapas.map(({ nome, certeza, pistas }) => ({
        titulo: `${nome}: ${CERTEZAS[certeza].texto}`,
        descricao: pistas.join(' ') || 'Nenhum sinal encontrado. Isso não prova que não passou.',
        tema: CERTEZAS[certeza].tema,
      })) ?? [],
  );

  constructor() {
    afterNextRender(() => this.campoUrl().nativeElement.focus());
  }

  protected digitarUrl(texto: string): void {
    this.url.set(texto);
    this.pedida.set(undefined);
  }

  protected consultar(evento: Event): void {
    evento.preventDefault();
    const endereco = this.endereco();
    if (endereco.tipo !== 'url' || !this.podeConsultar() || this.consulta.isLoading()) {
      return;
    }
    if (this.pedida() === endereco.url) {
      this.consulta.reload();
    } else {
      this.pedida.set(endereco.url);
    }
  }

  /** Mantém o modo, o terminal e a opção da resposta, para consultar a próxima URL do mesmo jeito. */
  protected limpar(): void {
    this.digitarUrl('');
    this.saida.set('');
    this.campoUrl().nativeElement.focus();
  }

  /** Substitui todos os campos. Um campo ausente nos dados salvos volta ao valor inicial. */
  protected carregar({ url, modo, terminal, comCorpo, saida }: DadosSalvos): void {
    this.digitarUrl(String(url ?? ''));
    // Até a versão 1.20.0 só havia o terminal, e o modo não era salvo.
    this.modo.set(modo === 'api' ? 'api' : 'terminal');
    this.terminal.set(terminal === 'unix' ? 'unix' : 'powershell');
    this.comCorpo.set(comCorpo === true);
    this.saida.set(String(saida ?? ''));
    this.campoUrl().nativeElement.focus();
  }
}
