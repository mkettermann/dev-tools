const NOMES = new Intl.DisplayNames(['pt-BR'], { type: 'region' });

/** Países que a ferramenta Mapa do país já desenha, em ISO 3166-1 alfa-2. */
export const PAISES_COM_MAPA: readonly string[] = 'AR BR GB MC PT SG UA US'.split(' ');

/** Nome em português, que vem do navegador e não depende da API. */
export function nomeDoPais(codigo: string): string {
  return NOMES.of(codigo) ?? codigo;
}
