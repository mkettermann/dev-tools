import { ElementRef } from '@angular/core';

/**
 * Leva o foco do botão Limpar, que fica desabilitado, para o `ui-select`. Só pelo teclado (`detail` zero): no clique, não
 * há foco a perder.
 */
export function devolverFoco(
  evento: MouseEvent,
  seletor: ElementRef<HTMLElement> | undefined,
): void {
  if (evento.detail !== 0 || !seletor) {
    return;
  }
  const elemento = seletor.nativeElement;
  elemento.querySelector('input')?.focus();

  // O Enter aciona o botão ao ser pressionado, e o `ui-select` abre a lista quando ele é solto: esse fim de tecla é
  // ignorado. Uma tecla nova encerra a espera.
  const espera = new AbortController();
  const opcoes = { capture: true, signal: espera.signal };
  elemento.addEventListener(
    'keyup',
    (tecla) => {
      if (tecla.key === 'Enter') {
        tecla.stopPropagation();
      }
      espera.abort();
    },
    opcoes,
  );
  elemento.addEventListener(
    'keydown',
    (tecla) => {
      if (!tecla.repeat) {
        espera.abort();
      }
    },
    opcoes,
  );
}
