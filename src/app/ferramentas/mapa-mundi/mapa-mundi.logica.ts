export interface Forma {
  /** ISO 3166-1 alfa-2. */
  readonly codigo: string;
  readonly nome: string;
  /** Igual ao da API. Fica no SVG para destacar o continente sem consultar a rede. */
  readonly continente: string;
  /** Atributo `d` do `<path>`. */
  readonly desenho: string;
}

export interface Pais {
  readonly id: string;
  readonly nome: string;
  readonly iso2: string;
  readonly iso3: string;
  readonly num: string | null;
  readonly continente: string | null;
  readonly ddi: string | null;
  readonly siscomex: string | null;
  readonly sped: string | null;
  /** Em milhares de habitantes. */
  readonly pop: string | null;
  readonly km2: string | null;
}

export interface Idioma {
  readonly ordem: number;
  readonly oficialidade: boolean;
  readonly _lingua: { readonly nome: string };
}

export interface Locale {
  readonly codigo: string;
}

export interface DadosDoPais {
  readonly pais: Pais;
  readonly idiomas: readonly Idioma[];
  readonly locales: readonly Locale[];
}

/** Rótulos na ordem da tela. A lista já aparece enquanto a API não responde. */
export const ROTULOS = [
  'Continente',
  'População',
  'Área',
  'Idiomas',
  'Códigos de localidade',
  'DDI',
  'ISO 3166-1 alfa-2',
  'ISO 3166-1 alfa-3',
  'ISO 3166-1 numérico',
  'Código Siscomex',
  'Código SPED',
] as const;

const NOMES = new Intl.DisplayNames(['pt-BR'], { type: 'region' });

/** Lê o SVG do projeto e ordena pelo nome, que vem do navegador e não depende da API. */
export function lerMapa(svg: string): Forma[] {
  return [...svg.matchAll(/<g data-continente="([^"]+)">(.*?)<\/g>/gs)]
    .flatMap(([, continente, grupo]) =>
      [...grupo.matchAll(/<path data-code="([A-Z]{2})" d="([^"]+)"/g)].map(
        ([, codigo, desenho]) => ({
          codigo,
          nome: NOMES.of(codigo) ?? codigo,
          continente,
          desenho,
        }),
      ),
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function agruparPorContinente(
  formas: readonly Forma[],
): { continente: string; formas: Forma[] }[] {
  const grupos = new Map<string, Forma[]>();
  for (const forma of formas) {
    grupos.set(forma.continente, [...(grupos.get(forma.continente) ?? []), forma]);
  }
  return [...grupos].map(([continente, itens]) => ({ continente, formas: itens }));
}

/** Alguns códigos trazem também ilhas do país, como ES, PT e US: vale o registro de maior área. */
export function escolherPrincipal(paises: readonly Pais[]): Pais | null {
  return paises.reduce<Pais | null>(
    (maior, pais) => (maior && Number(maior.km2) >= Number(pais.km2) ? maior : pais),
    null,
  );
}

export function descrever({ pais, idiomas, locales }: DadosDoPais): Record<string, string> {
  const valores: Record<(typeof ROTULOS)[number], string | null> = {
    Continente: pais.continente,
    População: formatarPopulacao(pais.pop),
    Área: formatarArea(pais.km2),
    Idiomas: [...idiomas]
      .sort((a, b) => a.ordem - b.ordem)
      .map(({ oficialidade, _lingua }) => _lingua.nome + (oficialidade ? ' (oficial)' : ''))
      .join(', '),
    'Códigos de localidade': locales.map(({ codigo }) => codigo).join(', '),
    DDI: pais.ddi,
    'ISO 3166-1 alfa-2': pais.iso2,
    'ISO 3166-1 alfa-3': pais.iso3,
    'ISO 3166-1 numérico': pais.num && pais.num.padStart(3, '0'),
    'Código Siscomex': pais.siscomex,
    'Código SPED': pais.sped,
  };
  return Object.fromEntries(ROTULOS.map((rotulo) => [rotulo, valores[rotulo] || 'Não informado']));
}

export function textoParaCopiar(nome: string, valores: Readonly<Record<string, string>>): string {
  return [nome, ...ROTULOS.map((rotulo) => `${rotulo}: ${valores[rotulo]}`)].join('\n');
}

function formatarPopulacao(milhares: string | null): string | null {
  const total = Number(milhares) * 1000;
  if (!(total > 0)) {
    return null;
  }
  const numero = new Intl.NumberFormat('pt-BR', {
    notation: 'compact',
    compactDisplay: 'long',
    maximumSignificantDigits: 4,
  }).format(total);
  // “10 mil habitantes”, mas “34 milhões de habitantes”.
  return `Cerca de ${numero} ${total >= 1e6 ? 'de ' : ''}habitantes`;
}

function formatarArea(km2: string | null): string | null {
  const area = Number(km2);
  return area > 0
    ? `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(area)} km²`
    : null;
}
