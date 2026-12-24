import { Service, signal } from '@angular/core';
import { CATALOGO } from '../catalogo';
import { guardarPreferencia, lerPreferencia } from '../compartilhado/armazenamento';

/** Slugs das ferramentas que o usuário fixou no topo da página inicial. */
@Service()
export class Fixadas {
  private readonly _slugs = signal<readonly string[]>(ler());
  readonly slugs = this._slugs.asReadonly();

  alternar(slug: string): void {
    this._slugs.update((slugs) =>
      slugs.includes(slug) ? slugs.filter((item) => item !== slug) : [...slugs, slug],
    );
    guardarPreferencia('fixadas', JSON.stringify(this._slugs()));
  }
}

/** Ignora valores corrompidos e ferramentas que não existem mais. */
function ler(): string[] {
  try {
    const guardado: unknown = JSON.parse(lerPreferencia('fixadas') ?? '[]');
    return Array.isArray(guardado)
      ? CATALOGO.map(({ slug }) => slug).filter((slug) => guardado.includes(slug))
      : [];
  } catch {
    return [];
  }
}
