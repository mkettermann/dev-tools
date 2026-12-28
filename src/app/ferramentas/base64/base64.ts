import { afterNextRender, Component, computed, ElementRef, signal, viewChild } from '@angular/core';
import {
  IButtonToggleOpcao,
  UiButton,
  UiButtonToggle,
  UiCampo,
  UiCheckBox,
  UiCodigo,
  UiControle,
} from '@masterkeymaterial/ui';
import { DadosSalvos } from '../../compartilhado/banco';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { Salvos } from '../../compartilhado/salvos';
import { converter, Modo } from './base64.logica';

@Component({
  selector: 'app-base64',
  imports: [
    PaginaFerramenta,
    Salvos,
    UiButton,
    UiButtonToggle,
    UiCampo,
    UiCheckBox,
    UiCodigo,
    UiControle,
  ],
  templateUrl: './base64.html',
  styleUrl: './base64.css',
})
export class Base64 {
  protected readonly modos: IButtonToggleOpcao<Modo>[] = [
    { chave: 'codificar', label: 'Codificar' },
    { chave: 'decodificar', label: 'Decodificar' },
  ];
  protected readonly modo = signal<Modo>('codificar');
  protected readonly texto = signal('');
  protected readonly paraUrl = signal(false);

  /** O que o botão Salvar guarda: só os campos de entrada. */
  protected readonly dados = computed<DadosSalvos | null>(() =>
    this.texto() ? { modo: this.modo(), texto: this.texto(), paraUrl: this.paraUrl() } : null,
  );

  private readonly campoTexto = viewChild.required<ElementRef<HTMLTextAreaElement>>('campoTexto');
  protected readonly resultado = computed(() =>
    converter(this.texto(), this.modo(), this.paraUrl()),
  );
  protected readonly erro = computed(() => {
    const resultado = this.resultado();
    return resultado.tipo === 'erro' ? resultado.mensagem : '';
  });

  constructor() {
    afterNextRender(() => this.campoTexto().nativeElement.focus());
  }

  /** Mantém o modo e a variante, para converter o próximo texto do mesmo jeito. */
  protected limpar(): void {
    this.texto.set('');
    this.campoTexto().nativeElement.focus();
  }

  /** Substitui todos os campos. Um campo ausente nos dados salvos volta ao valor inicial. */
  protected carregar({ modo, texto, paraUrl }: DadosSalvos): void {
    this.modo.set(modo === 'decodificar' ? 'decodificar' : 'codificar');
    this.texto.set(String(texto ?? ''));
    this.paraUrl.set(paraUrl === true);
    this.campoTexto().nativeElement.focus();
  }
}
