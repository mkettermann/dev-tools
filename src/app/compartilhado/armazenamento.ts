/**
 * Único ponto do projeto que acessa o `localStorage`.
 * Só estado da interface, sem nada sensível: as chaves são uma lista fechada. Para o resto, use `banco.ts`.
 */
type Chave = 'tema' | 'fixadas';

const PREFIXO = 'dev-tools:';

export function lerPreferencia(chave: Chave): string | null {
  try {
    return localStorage.getItem(PREFIXO + chave);
  } catch {
    return null;
  }
}

export function guardarPreferencia(chave: Chave, valor: string): void {
  try {
    localStorage.setItem(PREFIXO + chave, valor);
  } catch {
    // Armazenamento bloqueado ou cheio: a preferência vale só até sair da página.
  }
}
