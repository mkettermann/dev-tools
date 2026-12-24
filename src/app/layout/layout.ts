import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  isDevMode,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { UiButton, UiDrawer, UiToolbar } from '@masterkeymaterial/ui';
import { version } from '../../../package.json';
import { SITE } from '../catalogo';
import { Atualizacao } from './atualizacao';
import { Menu } from './menu';
import { Tema } from './tema';

// Nos `ui-button` usamos `(click)`, e não `(clicked)`: o output da biblioteca não dispara com a tecla Espaço.
@Component({
  selector: 'app-layout',
  imports: [Menu, RouterLink, RouterOutlet, UiButton, UiDrawer, UiToolbar],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  protected readonly site = SITE;
  protected readonly versao = version;
  protected readonly tema = inject(Tema);
  protected readonly atualizacao = inject(Atualizacao);
  protected readonly menuAberto = signal(false);

  private readonly injector = inject(Injector);
  private readonly conteudo = viewChild.required<ElementRef<HTMLElement>>('conteudo');
  private readonly menuMovel = viewChild.required('menuMovel', { read: ElementRef });
  private readonly botaoMenu = viewChild.required('botaoMenu', { read: ElementRef });

  constructor() {
    // O service worker só existe no build de produção.
    if (!isDevMode()) {
      afterNextRender(() => void this.atualizacao.iniciar());
    }
  }

  protected adiarAtualizacao(): void {
    this.atualizacao.adiar();
    // O botão clicado some da tela: sem isso, o teclado voltaria ao começo da página.
    this.conteudo().nativeElement.focus();
  }

  protected irParaConteudo(evento: Event): void {
    evento.preventDefault();
    this.conteudo().nativeElement.focus();
  }

  protected abrirMenu(): void {
    this.menuAberto.set(true);
    this.focar(this.menuMovel(), 'a');
  }

  /** O `ui-drawer` não devolve o foco a quem o abriu. */
  protected devolverFoco(): void {
    this.focar(this.botaoMenu(), 'button');
  }

  private focar(raiz: ElementRef<HTMLElement>, seletor: string): void {
    // Espera a renderização porque elementos `inert` não recebem foco.
    afterNextRender(() => raiz.nativeElement.querySelector<HTMLElement>(seletor)?.focus(), {
      injector: this.injector,
    });
  }
}
