/**
 * Leva a tela e o foco ao título com este `id`. Devolve `false` se ele ainda não está na página.
 * O título precisa de `tabindex="-1"`, para o Tab seguir dali.
 */
export function moverPara(id: string): boolean {
  const titulo = document.getElementById(id);
  if (!titulo) {
    return false;
  }
  const parado = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  titulo.scrollIntoView({ behavior: parado ? 'auto' : 'smooth', block: 'start' });
  titulo.focus({ preventScroll: true });
  return true;
}
