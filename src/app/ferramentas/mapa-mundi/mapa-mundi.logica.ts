import type { Forma, GrupoDeFormas } from '../../compartilhado/mapa';
import { nomeDoPais } from '../../compartilhado/paises';
import {
  comDetalhes,
  descreverDensidade,
  descreverFusos,
  descreverPopulacao,
  formatar,
  preencher,
} from '../../compartilhado/valores';

export interface Lugar {
  /** ISO 3166-1 alfa-2. */
  readonly codigo: string;
  readonly nome: string;
  /** Igual ao da API. Fica no SVG para destacar o continente sem consultar a rede. */
  readonly continente: string;
  /** Atributo `d` do `<path>`, só com `M`, `l` e `Z`. */
  readonly desenho: string;
}

/** No SVG plano. */
export interface Ponto {
  readonly x: number;
  readonly y: number;
}

/** Em graus. */
export interface Coordenadas {
  readonly latitude: number;
  readonly longitude: number;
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

const CAMPOS = [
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

/** Uma consulta traz tudo o que a tela mostra. */
export function caminhoDoPais(codigo: string): string {
  return `pais/codigo/${codigo}?incluir=idiomas,localidades&campos=${CAMPOS}`;
}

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

const MOEDAS = new Intl.DisplayNames(['pt-BR'], { type: 'currency' });

/** Lê o SVG do projeto e ordena pelo nome, que vem do navegador e não depende da API. */
export function lerMapa(svg: string): Lugar[] {
  return [...svg.matchAll(/<g data-continente="([^"]+)">(.*?)<\/g>/gs)]
    .flatMap(([, continente, grupo]) =>
      [...grupo.matchAll(/<path data-code="([A-Z]{2})" d="([^"]+)"/g)].map(
        ([, codigo, desenho]) => ({ codigo, continente, desenho, nome: nomeDoPais(codigo) }),
      ),
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function agruparPorContinente(lugares: readonly Lugar[]): GrupoDeFormas[] {
  const grupos = new Map<string, Forma[]>();
  for (const { codigo, nome, continente, desenho } of lugares) {
    grupos.set(continente, [...(grupos.get(continente) ?? []), { codigo, nome, desenho }]);
  }
  return [...grupos].map(([nome, formas]) => ({ nome, formas }));
}

/** Anéis do desenho, do maior para o menor. */
export function lerAneis(desenho: string): Ponto[][] {
  return [...desenho.matchAll(/M([^Z]+)Z/g)]
    .map(([, anel]) => {
      let x = 0;
      let y = 0;
      return anel.split('l').map((par) => {
        const [dx, dy] = par.split(',').map(Number);
        x += dx;
        y += dy;
        return { x, y };
      });
    })
    .map((anel) => ({ anel, area: medir(anel).area }))
    .sort((a, b) => b.area - a.area)
    .map(({ anel }) => anel);
}

/** Área e centro de massa. O primeiro ponto é a origem, para as ilhas pequenas não perderem precisão. */
function medir(anel: readonly Ponto[]): { area: number; centro: Ponto } {
  const [origem] = anel;
  let [soma, somaX, somaY] = [0, 0, 0];
  anel.forEach((ponto, i) => {
    const proximo = anel[(i + 1) % anel.length];
    const [x, y] = [ponto.x - origem.x, ponto.y - origem.y];
    const [a, b] = [proximo.x - origem.x, proximo.y - origem.y];
    const cruzado = x * b - a * y;
    soma += cruzado;
    somaX += (x + a) * cruzado;
    somaY += (y + b) * cruzado;
  });
  const centro = soma
    ? { x: origem.x + somaX / (3 * soma), y: origem.y + somaY / (3 * soma) }
    : origem;
  return { area: Math.abs(soma / 2), centro };
}

/** O centro é o da maior parte do país: o da França fica na Europa, e não no meio do Atlântico. */
export function centralizar(aneis: readonly (readonly Ponto[])[]): Ponto {
  return medir(aneis[0]).centro;
}

/** Cerca de 120 km no equador. Um lugar menor quase não aparece no mapa inteiro. */
const LADO_PEQUENO = 300;

/** Onde marcar um lugar pequeno demais para se ver, como Singapura. `undefined` nos outros. */
export function marcar({ desenho }: Lugar): Ponto | undefined {
  const aneis = lerAneis(desenho);
  const lado = (eixo: 'x' | 'y') => {
    const valores = aneis[0].map((ponto) => ponto[eixo]);
    return Math.max(...valores) - Math.min(...valores);
  };
  return Math.max(lado('x'), lado('y')) < LADO_PEQUENO ? centralizar(aneis) : undefined;
}

/** Área visível do SVG. A Antártida passa da borda de baixo, para não ocupar metade do mapa. */
export const VIEW_BOX_PLANO = '-45000 -29000 90000 56000';

/** Largura do SVG, que dá a volta ao mundo com x = 0 no meridiano central. */
export const LARGURA = 90_000;
/** Em graus. */
const MERIDIANO = 11.5;

/** Latitude e longitude de um ponto do SVG, que está na projeção de Miller, com o equador em y = 0. */
export function coordenadasDoPonto({ x, y }: Ponto): Coordenadas {
  const graus = 180 / Math.PI;
  const raio = LARGURA / (2 * Math.PI);
  return {
    latitude: ((Math.atan(Math.exp(-y / (1.25 * raio))) - Math.PI / 4) / 0.4) * graus,
    longitude: (x / LARGURA) * 360 + MERIDIANO,
  };
}

export function descrever(pais: Pais, agora = new Date()): Record<string, string> {
  const foraDaIso = pais.iso_oficial ? '' : ' (uso comum, fora da ISO)';
  return preencher(ROTULOS, {
    'Nome oficial': pais.nome_oficial,
    Capital: pais.capital,
    Continente: pais.continente,
    'Sub-região': pais.sub_regiao,
    População: descreverPopulacao(pais.populacao, pais.populacao_ano, pais.populacao_fonte),
    Área: descreverArea(pais),
    Densidade: descreverDensidade(pais.densidade),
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
  });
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
