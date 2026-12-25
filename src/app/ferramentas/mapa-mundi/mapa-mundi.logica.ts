export interface Forma {
  /** ISO 3166-1 alfa-2. */
  readonly codigo: string;
  readonly nome: string;
  /** Igual ao da API. Fica no SVG para destacar o continente sem consultar a rede. */
  readonly continente: string;
  /** Atributo `d` do `<path>`, ou `null` nos lugares que o mapa não desenha. */
  readonly desenho: string | null;
}

export interface Idioma {
  readonly nome: string;
  readonly ordem: number;
  readonly tipo: string;
}

/** Só os campos pedidos à API, em `CAMPOS`. */
export interface Pais {
  readonly iso2: string;
  readonly iso3: string;
  readonly num3: string | null;
  /** `false` nos códigos de uso comum que não são da ISO, como o do Kosovo. */
  readonly iso_oficial: boolean;
  readonly nome_oficial: string | null;
  readonly capital: string | null;
  readonly continente: string | null;
  readonly sub_regiao: string | null;
  readonly populacao: number | null;
  readonly populacao_ano: number | null;
  readonly populacao_fonte: string | null;
  readonly area_km2: number | null;
  readonly area_fonte: string | null;
  readonly area_criterio: string | null;
  readonly densidade: number | null;
  readonly moeda: string | null;
  readonly ddi: string | null;
  readonly ddi_area: readonly string[];
  /** Nomes IANA. */
  readonly fusos: readonly string[];
  readonly tld: string | null;
  readonly siscomex: string | null;
  readonly sped: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly _idiomas: readonly Idioma[];
  readonly _localidades: readonly { readonly codigo: string }[];
}

export const CAMPOS = [
  'iso2',
  'iso3',
  'num3',
  'iso_oficial',
  'nome_oficial',
  'capital',
  'continente',
  'sub_regiao',
  'populacao',
  'populacao_ano',
  'populacao_fonte',
  'area_km2',
  'area_fonte',
  'area_criterio',
  'densidade',
  'moeda',
  'ddi',
  'ddi_area',
  'fusos',
  'tld',
  'siscomex',
  'sped',
  'latitude',
  'longitude',
] as const satisfies readonly (keyof Pais)[];

/** Rótulos na ordem da tela. A lista já aparece enquanto a API não responde. */
export const ROTULOS = [
  'Nome oficial',
  'Capital',
  'Continente',
  'Sub-região',
  'População',
  'Área',
  'Densidade',
  'Idiomas',
  'Moeda',
  'DDI',
  'Fusos horários hoje',
  'Domínio de internet',
  'ISO 3166-1 alfa-2',
  'ISO 3166-1 alfa-3',
  'ISO 3166-1 numérico',
  'Código Siscomex',
  'Código SPED',
  'Códigos de localidade',
  'Fusos horários IANA',
] as const;

/** Lugares da API pequenos demais para o desenho: aparecem na lista e, ao escolher, como um ponto no mapa. */
const SEM_DESENHO: Readonly<Record<string, string>> = {
  África: 'CV IO KM MU RE SC SH ST YT',
  América: 'AG AI AW BB BL BM BQ CW DM GD GP KN KY LC MF MQ MS PM SX TC VC VG VI',
  Antártida: 'AQ BV GS TF',
  Ásia: 'BH HK MO MV SG',
  Europa: 'AD AX FO GG GI IM JE LI MC MT SM VA',
  Oceania: 'AS CC CK CX FM GU HM KI MH MP NF NR NU PF PN PW TK TO TV UM WF WS',
};

const NOMES = new Intl.DisplayNames(['pt-BR'], { type: 'region' });

const MOEDAS = new Intl.DisplayNames(['pt-BR'], { type: 'currency' });

/** Junta o SVG do projeto aos lugares sem desenho e ordena pelo nome, que vem do navegador e não depende da API. */
export function lerMapa(svg: string): Forma[] {
  const desenhadas = [...svg.matchAll(/<g data-continente="([^"]+)">(.*?)<\/g>/gs)].flatMap(
    ([, continente, grupo]) =>
      [...grupo.matchAll(/<path data-code="([A-Z]{2})" d="([^"]+)"/g)].map(
        ([, codigo, desenho]) => ({ codigo, continente, desenho }),
      ),
  );
  const semDesenho = Object.entries(SEM_DESENHO).flatMap(([continente, codigos]) =>
    codigos.split(' ').map((codigo) => ({ codigo, continente, desenho: null })),
  );
  return [...desenhadas, ...semDesenho]
    .map((forma) => ({ ...forma, nome: NOMES.of(forma.codigo) ?? forma.codigo }))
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

/** Limites do desenho na projeção de Miller, em metros, e o meridiano central, em graus. */
const PROJECAO = {
  raio: 6_381_372,
  meridiano: 11.5,
  esquerda: -20_004_297,
  direita: 20_026_572,
  topo: -12_671_671,
  base: 6_930_392,
};

/** Converte latitude e longitude em um ponto do SVG. Devolve `null` fora da área desenhada, como na Antártida. */
export function posicionar({
  latitude,
  longitude,
}: Pick<Pais, 'latitude' | 'longitude'>): { x: number; y: number } | null {
  if (latitude === null || longitude === null) {
    return null;
  }
  const { raio, meridiano, esquerda, direita, topo, base } = PROJECAO;
  const radianos = Math.PI / 180;
  const graus = longitude - meridiano;
  const leste = raio * (graus < -180 ? graus + 360 : graus) * radianos;
  const sul = -raio * 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * latitude * radianos));
  const x = ((leste - esquerda) / (direita - esquerda)) * 900;
  const y = ((sul - topo) / (base - topo)) * 441;
  return x >= 0 && x <= 900 && y >= 0 && y <= 441 ? { x, y } : null;
}

export function descrever(pais: Pais, agora = new Date()): Record<string, string> {
  const foraDaIso = pais.iso_oficial ? '' : ' (uso comum, fora da ISO)';
  const valores: Record<(typeof ROTULOS)[number], string | null> = {
    'Nome oficial': pais.nome_oficial,
    Capital: pais.capital,
    Continente: pais.continente,
    'Sub-região': pais.sub_regiao,
    População: descreverPopulacao(pais),
    Área: descreverArea(pais),
    Densidade: pais.densidade === null ? null : `${formatar(pais.densidade)} habitantes por km²`,
    Idiomas: descreverIdiomas(pais._idiomas),
    Moeda: pais.moeda && descreverMoeda(pais.moeda),
    DDI:
      pais.ddi && pais.ddi_area.length
        ? pais.ddi_area.map((area) => `${pais.ddi} ${area}`).join(', ')
        : pais.ddi,
    'Fusos horários hoje': descreverFusos(pais.fusos, agora),
    'Domínio de internet': pais.tld,
    'ISO 3166-1 alfa-2': pais.iso2 + foraDaIso,
    'ISO 3166-1 alfa-3': pais.iso3 + foraDaIso,
    'ISO 3166-1 numérico': pais.num3,
    'Código Siscomex': pais.siscomex,
    'Código SPED': pais.sped,
    'Códigos de localidade': pais._localidades.map(({ codigo }) => codigo).join(', '),
    'Fusos horários IANA': pais.fusos.join(', '),
  };
  return Object.fromEntries(ROTULOS.map((rotulo) => [rotulo, valores[rotulo] || 'Não informado']));
}

export function textoParaCopiar(nome: string, valores: Readonly<Record<string, string>>): string {
  return [nome, ...ROTULOS.map((rotulo) => `${rotulo}: ${valores[rotulo]}`)].join('\n');
}

function formatar(numero: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(numero);
}

function comDetalhes(texto: string, detalhes: readonly (string | null)[]): string {
  const presentes = detalhes.filter(Boolean).join(', ');
  return presentes ? `${texto} (${presentes})` : texto;
}

function descreverPopulacao(pais: Pais): string | null {
  if (pais.populacao === null) {
    return null;
  }
  return pais.populacao === 0
    ? 'Sem população permanente'
    : comDetalhes(
        `${formatar(pais.populacao)} habitantes${pais.populacao_ano ? ` em ${pais.populacao_ano}` : ''}`,
        [pais.populacao_fonte],
      );
}

function descreverArea(pais: Pais): string | null {
  return pais.area_km2 === null
    ? null
    : comDetalhes(`${formatar(pais.area_km2)} km²`, [
        pais.area_criterio === 'metropolitana' ? 'só a parte metropolitana' : null,
        pais.area_fonte,
      ]);
}

/** Tipos da API, na ordem da tela, com o singular e o plural. */
const TIPOS_DE_IDIOMA: Readonly<Record<string, readonly [string, string]>> = {
  oficial_nacional: ['oficial', 'oficiais'],
  oficial_regional: ['oficial em parte do território', 'oficiais em parte do território'],
  nacional: ['nacional', 'nacionais'],
  uso_comum: ['uso comum', 'uso comum'],
};

function descreverIdiomas(idiomas: readonly Idioma[]): string {
  const emOrdem = [...idiomas].sort((a, b) => a.ordem - b.ordem);
  const nomes = (lista: readonly Idioma[]) => lista.map(({ nome }) => nome).join(', ');
  const grupos = Object.entries(TIPOS_DE_IDIOMA).map(([tipo, [singular, plural]]) => {
    const doTipo = emOrdem.filter((idioma) => idioma.tipo === tipo);
    return doTipo.length && `${nomes(doTipo)} (${doTipo.length > 1 ? plural : singular})`;
  });
  // Um tipo novo na API não pode esconder o idioma.
  const outros = nomes(emOrdem.filter(({ tipo }) => !Object.hasOwn(TIPOS_DE_IDIOMA, tipo)));
  return [...grupos, outros].filter(Boolean).join('; ');
}

function descreverMoeda(codigo: string): string {
  const nome = MOEDAS.of(codigo);
  return nome && nome !== codigo ? `${nome} (${codigo})` : codigo;
}

/** Diferenças para o UTC na data informada, já com o horário de verão, sem repetir. */
function descreverFusos(fusos: readonly string[], agora: Date): string {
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
