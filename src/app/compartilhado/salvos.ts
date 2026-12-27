import { DatePipe, DOCUMENT } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  IModalRef,
  UiAviso,
  UiButton,
  UiButtonNativo,
  UiCampo,
  UiControle,
  UiModalService,
  UiToastService,
} from '@masterkeymaterial/ui';
import { Banco, DadosSalvos, ItemSalvo } from './banco';

/** Botões Salvar e Carregar de uma ferramenta, com os modais e a gravação no banco do navegador. */
@Component({
  selector: 'app-salvos',
  imports: [DatePipe, UiAviso, UiButton, UiButtonNativo, UiCampo, UiControle],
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
  protected readonly substitui = computed(() =>
    this.itens().some(({ nome }) => nome === this.nome().trim()),
  );

  private readonly banco = inject(Banco);
  private readonly modal = inject(UiModalService);
  private readonly toast = inject(UiToastService);
  private readonly documento = inject(DOCUMENT);
  private readonly modalSalvar = viewChild.required<TemplateRef<unknown>>('modalSalvar');
  private readonly rodapeSalvar = viewChild.required<TemplateRef<unknown>>('rodapeSalvar');
  private readonly modalCarregar = viewChild.required<TemplateRef<unknown>>('modalCarregar');

  protected aberto: IModalRef<ItemSalvo> | null = null;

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

  protected abrirSalvar(): void {
    this.nome.set('');
    this.erro.set('');
    this.aberto = this.modal.abrir({
      titulo: 'Salvar',
      conteudo: this.modalSalvar(),
      rodape: this.rodapeSalvar(),
      focoInicial: '#salvos-nome',
    });
  }

  protected async abrirCarregar(): Promise<void> {
    this.aberto = this.modal.abrir<ItemSalvo>({
      titulo: 'Carregar',
      conteudo: this.modalCarregar(),
      focoInicial: '.item',
    });
    const item = await this.aberto.fechado;
    if (item) {
      this.carregar.emit(item.dados);
    } else if (!this.itens().length) {
      // O botão Carregar fica desabilitado e não pode mais receber o foco.
      this.documento.getElementById('conteudo')?.focus();
    }
  }

  protected async salvar(): Promise<void> {
    const nome = this.nome().trim();
    const dados = this.dados();
    if (!nome || !dados) {
      this.erro.set('Informe um nome.');
      this.documento.getElementById('salvos-nome')?.focus();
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
    this.aberto?.fechar();
    this.toast.success(`“${nome}” foi salvo.`);
  }

  protected async excluirTudo(): Promise<void> {
    const confirmou = await this.modal.confirmar({
      titulo: 'Excluir tudo',
      mensagem: `Excluir tudo o que está salvo nesta ferramenta (${this.itens().length})? Não é possível desfazer.`,
      confirmar: 'Excluir tudo',
      tema: 'error',
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.banco.excluirTudo(this.ferramenta());
    } catch {
      this.toast.error('Não foi possível excluir os itens salvos.');
      return;
    }
    await this.atualizarLista();
    this.aberto?.fechar();
    this.toast.success('Os itens salvos desta ferramenta foram excluídos.');
  }
}
