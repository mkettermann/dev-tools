import { afterNextRender, Component, computed, ElementRef, signal, viewChild } from '@angular/core';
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
import { DadosSalvos } from '../../compartilhado/banco';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { Salvos } from '../../compartilhado/salvos';
import { analisar, Certeza, lerSaida, lerUrl, montarComando, Terminal } from './caminho-url.logica';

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
  protected readonly url = signal('');
  protected readonly terminal = signal<Terminal>('powershell');
  protected readonly comCorpo = signal(false);
  protected readonly saida = signal('');

  /** O que o botão Salvar guarda: só os campos de entrada. */
  protected readonly dados = computed<DadosSalvos | null>(() =>
    this.url() || this.saida()
      ? {
          url: this.url(),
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
    return endereco.tipo === 'erro' ? endereco.mensagem : '';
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
    const coleta = this.coleta();
    return coleta && analisar(coleta);
  });
  protected readonly etapas = computed<ITimelineItem[]>(
    () =>
      this.analise()?.etapas.map(({ nome, certeza, pistas }) => ({
        titulo: `${nome}: ${CERTEZAS[certeza].texto}`,
        descricao: pistas.join(' ') || 'Nenhum sinal nesta saída. Isso não prova que não passou.',
        tema: CERTEZAS[certeza].tema,
      })) ?? [],
  );

  constructor() {
    afterNextRender(() => this.campoUrl().nativeElement.focus());
  }

  /** Mantém o terminal e a opção da resposta, para consultar a próxima URL do mesmo jeito. */
  protected limpar(): void {
    this.url.set('');
    this.saida.set('');
    this.campoUrl().nativeElement.focus();
  }

  /** Substitui todos os campos. Um campo ausente nos dados salvos volta ao valor inicial. */
  protected carregar({ url, terminal, comCorpo, saida }: DadosSalvos): void {
    this.url.set(String(url ?? ''));
    this.terminal.set(terminal === 'unix' ? 'unix' : 'powershell');
    this.comCorpo.set(comCorpo === true);
    this.saida.set(String(saida ?? ''));
    this.campoUrl().nativeElement.focus();
  }
}
