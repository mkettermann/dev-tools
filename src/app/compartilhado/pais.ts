import {
  comDetalhes,
  descreverDensidade,
  descreverFusos,
  descreverPopulacao,
  formatar,
  preencher,
} from './valores';

/** Dados de um país na API, iguais no Mapa-múndi e no Mapa do país. */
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
export const ROTULOS_DO_PAIS = [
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

export function descreverPais(pais: Pais, agora = new Date()): Record<string, string> {
  const foraDaIso = pais.iso_oficial ? '' : ' (uso comum, fora da ISO)';
  return preencher(ROTULOS_DO_PAIS, {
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
