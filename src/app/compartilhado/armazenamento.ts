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

/** Até a 1.16.0, o tema era guardado como `light` ou `dark`, que o `tema-inicial.js` da biblioteca não conhece. */
const TEMAS_ANTIGOS: Readonly<Record<string, string>> = { light: 'claro', dark: 'escuro' };

export function lerTema(): string | null {
  const tema = lerPreferencia('tema');
  const novo = TEMAS_ANTIGOS[tema ?? ''];
  if (novo) {
    guardarPreferencia('tema', novo);
  }
  return novo ?? tema;
}
