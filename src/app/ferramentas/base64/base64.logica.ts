export type Modo = 'codificar' | 'decodificar';

export type Resultado =
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'erro'; readonly mensagem: string }
  | { readonly tipo: 'texto'; readonly texto: string };

export function converter(texto: string, modo: Modo, paraUrl: boolean): Resultado {
  if (modo === 'decodificar') {
    return decodificar(texto);
  }
  return texto ? { tipo: 'texto', texto: codificar(texto, paraUrl) } : { tipo: 'vazio' };
}

/** Texto em UTF-8 para Base64. A variante para URL troca `+` e `/` por `-` e `_` e dispensa o `=` do final. */
export function codificar(texto: string, paraUrl = false): string {
  // Em blocos, porque uma função não aceita um número ilimitado de argumentos.
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  const base64 = btoa(binario);
  return paraUrl ? base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '') : base64;
}

/** Aceita as duas variantes, com ou sem `=`, com quebras de linha e com o prefixo `data:...;base64,`. */
export function decodificar(texto: string): Resultado {
  const base64 = texto.replace(/^\s*data:[^,]*;base64,/i, '').replace(/\s/g, '');
  if (!base64) {
    return { tipo: 'vazio' };
  }
  const invalido = /[^\w+/=-]/u.exec(base64);
  if (invalido) {
    return erro(`O caractere “${invalido[0]}” não faz parte do Base64.`);
  }
  let binario: string;
  try {
    binario = atob(base64.replaceAll('-', '+').replaceAll('_', '/'));
  } catch {
    return erro(
      'O Base64 está incompleto ou tem “=” no lugar errado. Confira se foi copiado inteiro.',
    );
  }
  try {
    const bytes = Uint8Array.from(binario, (letra) => letra.charCodeAt(0));
    // `ignoreBOM` mantém o BOM no texto, em vez de retirá-lo sem avisar.
    const decodificador = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    return { tipo: 'texto', texto: decodificador.decode(bytes) };
  } catch {
    return erro('O Base64 é válido, mas o conteúdo não é um texto em UTF-8. Pode ser um arquivo.');
  }
}

function erro(mensagem: string): Resultado {
  return { tipo: 'erro', mensagem };
}
