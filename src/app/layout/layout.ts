import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  isDevMode,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { UiButton, UiDrawer, UiTemaService, UiToolbar } from '@masterkeymaterial/ui';
import { version } from '../../../package.json';
import { SITE } from '../catalogo';
import { Atualizacao } from './atualizacao';
import { Menu } from './menu';

@Component({
  selector: 'app-layout',
  imports: [Menu, RouterLink, RouterOutlet, UiButton, UiDrawer, UiToolbar],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  protected readonly site = SITE;
  protected readonly versao = version;
  protected readonly tema = inject(UiTemaService);
  private readonly atualizacao = inject(Atualizacao);
  protected readonly menuAberto = signal(false);

  private readonly conteudo = viewChild.required<ElementRef<HTMLElement>>('conteudo');

  constructor() {
    // O service worker só existe no build de produção.
    if (!isDevMode()) {
      afterNextRender(() => void this.atualizacao.iniciar());
    }
  }

  protected irParaConteudo(evento: Event): void {
    evento.preventDefault();
    this.conteudo().nativeElement.focus();
  }
}
