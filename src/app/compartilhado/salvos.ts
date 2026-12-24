import { DatePipe, DOCUMENT } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { UiButton, UiModalOutlet, UiModalService, UiToastService } from '@masterkeymaterial/ui';
import { Banco, DadosSalvos, ItemSalvo } from './banco';

/** Botões Salvar e Carregar de uma ferramenta, com os modais e a gravação no banco do navegador. */
@Component({
  selector: 'app-salvos',
  imports: [DatePipe, UiButton, UiModalOutlet],
  templateUrl: './salvos.html',
  styleUrl: './salvos.css',
  host: { '(document:visibilitychange)': 'atualizarLista()' },
})
export class Salvos implements OnInit {
  /** Slug da ferramenta. */
  readonly ferramenta = input.required<string>();
  /** Campos de entrada atuais, ou `null` quando não há nada para salvar. */
  readonly dados = input.required<DadosSalvos | null>();
  /** A ferramenta substitui os próprios campos e decide onde fica o foco. */
  readonly carregar = output<DadosSalvos>();

  protected readonly itens = signal<readonly ItemSalvo[]>([]);
  protected readonly nome = signal('');
  protected readonly erro = signal('');
  protected readonly confirmandoExclusao = signal(false);
  protected readonly substitui = computed(() =>
    this.itens().some(({ nome }) => nome === this.nome().trim()),
  );

  private readonly banco = inject(Banco);
  private readonly modal = inject(UiModalService);
  private readonly toast = inject(UiToastService);
  private readonly documento = inject(DOCUMENT);
  private readonly modalSalvar = viewChild.required<TemplateRef<unknown>>('modalSalvar');
  private readonly modalCarregar = viewChild.required<TemplateRef<unknown>>('modalCarregar');
  private readonly campoNome = viewChild<ElementRef<HTMLInputElement>>('campoNome');
  private readonly cancelarExclusao = viewChild('cancelarExclusao', { read: ElementRef });

  private readonly modalAberto = signal<string | null>(null);
  private focoAnterior: HTMLElement | null = null;

  constructor() {
    // O modal da biblioteca não devolve o foco, e também fecha por Esc, pelo X e por clique fora.
    effect(() => {
      const id = this.modalAberto();
      if (id && !this.modal.modais().some((aberto) => aberto.id === id)) {
        this.modalAberto.set(null);
        this.focoAnterior?.focus();
      }
    });
    effect(() => {
      this.cancelarExclusao()?.nativeElement.querySelector('button')?.focus();
    });
    inject(DestroyRef).onDestroy(() => {
      this.focoAnterior = null;
      this.fechar();
    });
  }

  ngOnInit(): void {
    void this.atualizarLista();
  }

  /** Outra aba pode ter salvado ou excluído itens. */
  protected async atualizarLista(): Promise<void> {
    try {
      this.itens.set(await this.banco.listar(this.ferramenta()));
    } catch {
      this.itens.set([]); // Banco bloqueado pelo navegador: o erro aparece ao tentar salvar.
    }
  }

  protected async abrirSalvar(): Promise<void> {
    if (!this.dados()) {
      return;
    }
    this.nome.set('');
    await this.abrir('Salvar', this.modalSalvar());
  }

  protected async abrirCarregar(): Promise<void> {
    this.confirmandoExclusao.set(false);
    await this.abrir('Carregar', this.modalCarregar());
  }

  protected async salvar(): Promise<void> {
    const nome = this.nome().trim();
    const dados = this.dados();
    if (!nome || !dados) {
      this.erro.set('Informe um nome.');
      this.campoNome()?.nativeElement.focus();
      return;
    }
    try {
      await this.banco.salvar(this.ferramenta(), nome, dados);
    } catch {
      this.erro.set(
        'Não foi possível salvar. O navegador bloqueou o armazenamento ou está sem espaço.',
      );
      return;
    }
    await this.atualizarLista();
    this.fechar();
    this.toast.success(`“${nome}” foi salvo.`);
  }

  protected escolher(item: ItemSalvo): void {
    this.focoAnterior = null;
    this.fechar();
    this.carregar.emit(item.dados);
  }

  protected async excluirTudo(): Promise<void> {
    try {
      await this.banco.excluirTudo(this.ferramenta());
    } catch {
      this.erro.set('Não foi possível excluir os itens salvos.');
      return;
    }
    await this.atualizarLista();
    // O botão Carregar fica desabilitado e não pode mais receber o foco.
    this.focoAnterior = this.documento.getElementById('conteudo');
    this.fechar();
    this.toast.success('Os itens salvos desta ferramenta foram excluídos.');
  }

  protected fechar(): void {
    const id = this.modalAberto();
    if (id) {
      this.modal.close(id);
    }
  }

  private async abrir(titulo: string, conteudo: TemplateRef<unknown>): Promise<void> {
    this.erro.set('');
    this.focoAnterior = this.documento.activeElement as HTMLElement | null;
    await this.atualizarLista();
    if (!this.modalAberto()) {
      this.modalAberto.set(this.modal.open({ titulo, conteudo, tamanho: 'md' }));
    }
  }
}
