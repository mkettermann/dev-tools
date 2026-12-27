import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiButton, UiCard, UiEmptyState, UiIcon, UiProcurar } from '@masterkeymaterial/ui';
import { agruparPorCategoria, buscarFerramentas, CATALOGO, SITE } from '../catalogo';
import { Fixadas } from './fixadas';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, UiButton, UiCard, UiEmptyState, UiIcon, UiProcurar],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  protected readonly site = SITE;
  protected readonly fixadas = inject(Fixadas);
  protected readonly busca = signal('');

  private readonly injector = inject(Injector);
  private readonly elemento: HTMLElement = inject(ElementRef).nativeElement;

  private readonly encontradas = computed(() => buscarFerramentas(CATALOGO, this.busca()));
  protected readonly total = computed(() => this.encontradas().length);
  protected readonly grupos = computed(() => {
    const encontradas = this.encontradas();
    const slugs = this.fixadas.slugs();
    const fixadas = encontradas.filter(({ slug }) => slugs.includes(slug));
    const demais = agruparPorCategoria(encontradas.filter(({ slug }) => !slugs.includes(slug)));
    return fixadas.length ? [{ categoria: 'Fixadas', ferramentas: fixadas }, ...demais] : demais;
  });

  protected alternarFixada(slug: string): void {
    this.fixadas.alternar(slug);
    // O cartão muda de grupo e é recriado; sem isto, quem usa teclado perderia o foco.
    afterNextRender(
      () => this.elemento.querySelector<HTMLElement>(`[data-fixar="${slug}"] button`)?.focus(),
      { injector: this.injector },
    );
  }
}
