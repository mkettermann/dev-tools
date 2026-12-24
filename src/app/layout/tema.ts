import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { guardarPreferencia, lerPreferencia } from '../compartilhado/armazenamento';

export type NomeDoTema = 'light' | 'dark';

/** Segue o tema do sistema até o usuário escolher um. A classe inicial vem de `public/tema-inicial.js`. */
@Service()
export class Tema {
  private readonly raiz = inject(DOCUMENT).documentElement;
  private readonly _atual = signal<NomeDoTema>(
    this.raiz.classList.contains('dark-theme') ? 'dark' : 'light',
  );
  readonly atual = this._atual.asReadonly();

  constructor() {
    inject(DOCUMENT)
      .defaultView?.matchMedia?.('(prefers-color-scheme: dark)')
      .addEventListener('change', (evento) => {
        if (lerPreferencia('tema') === null) {
          this.aplicar(evento.matches ? 'dark' : 'light');
        }
      });
  }

  alternar(): void {
    this.aplicar(this._atual() === 'dark' ? 'light' : 'dark');
    guardarPreferencia('tema', this._atual());
  }

  private aplicar(tema: NomeDoTema): void {
    this.raiz.classList.remove('light-theme', 'dark-theme');
    this.raiz.classList.add(`${tema}-theme`);
    this._atual.set(tema);
  }
}
