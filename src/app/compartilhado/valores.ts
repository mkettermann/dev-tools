/** Textos dos dados geográficos, iguais em todas as fichas. */

/** Põe os valores na ordem dos rótulos e avisa o que falta. */
export function preencher<R extends string>(
  rotulos: readonly R[],
  valores: Readonly<Record<R, string | null>>,
): Record<string, string> {
  return Object.fromEntries(rotulos.map((rotulo) => [rotulo, valores[rotulo] || 'Não informado']));
}

export function textoParaCopiar(
  nome: string,
  rotulos: readonly string[],
  valores: Readonly<Record<string, string>>,
): string {
  return [nome, ...rotulos.map((rotulo) => `${rotulo}: ${valores[rotulo]}`)].join('\n');
}

export function formatar(numero: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(numero);
}

export function comDetalhes(texto: string, detalhes: readonly (string | null)[]): string {
  const presentes = detalhes.filter(Boolean).join(', ');
  return presentes ? `${texto} (${presentes})` : texto;
}

export function descreverPopulacao(
  populacao: number | null,
  ano: number | null,
  fonte: string | null,
): string | null {
  if (populacao === null) {
    return null;
  }
  return populacao === 0
    ? 'Sem população permanente'
    : comDetalhes(`${formatar(populacao)} habitantes${ano ? ` em ${ano}` : ''}`, [fonte]);
}

export function descreverDensidade(densidade: number | null): string | null {
  return densidade === null ? null : `${formatar(densidade)} habitantes por km²`;
}

/** Diferenças para o UTC na data informada, já com o horário de verão, sem repetir. */
export function descreverFusos(fusos: readonly string[], agora: Date): string {
  const diferencas = new Map<number, string>();
  for (const timeZone of fusos) {
    try {
      const texto =
        new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
          .formatToParts(agora)
          .find(({ type }) => type === 'timeZoneName')?.value ?? '';
      const [, sinal, horas, minutos] = /([+-])(\d+):(\d+)/.exec(texto) ?? ['', '+', '00', '00'];
      const total = Number(`${sinal}1`) * (Number(horas) * 60 + Number(minutos));
      diferencas.set(total, `UTC${sinal === '-' ? '−' : '+'}${horas}:${minutos}`);
    } catch {
      // Navegador antigo, que não conhece o fuso: ele continua na lista IANA.
    }
  }
  return [...diferencas]
    .sort(([a], [b]) => a - b)
    .map(([, texto]) => texto)
    .join(', ');
}
