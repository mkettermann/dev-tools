import type { IMapaRegiao } from '@masterkeymaterial/ui/mapa';
import type { IMapaRuasArea } from '@masterkeymaterial/ui/mapa-ruas';
import {
  descreverDensidade,
  descreverFusos,
  descreverPopulacao,
  formatar,
  preencher,
} from '../../compartilhado/valores';
import type { AreaDoPais, Contornos } from './contornos';

/**
 * Um passo da busca, do país até as ruas. Vira a parte da URL depois do `#` e o `id` do título para onde a tela vai.
 * O nível diz o que mostrar: em `regiao`, o estado escolhido aparece no mapa da região dele.
 */
export type Passo =
  | { readonly nivel: 'regiao' | 'estado' | 'pais' | 'divisao'; readonly codigo: string }
  | { readonly nivel: 'cidade'; readonly codigo: string; readonly cidade: string };

export function criarLink(passo: Passo): string {
  return [passo.nivel, passo.codigo, ...(passo.nivel === 'cidade' ? [passo.cidade] : [])].join('-');
}

/** `null` se o link não for deste formato. Quem usa confere se o lugar existe. */
export function lerLink(link: string | null): Passo | null {
  const cidade = /^cidade-([A-Z]{2})-(\d+)$/.exec(link ?? '');
  if (cidade) {
    return { nivel: 'cidade', codigo: cidade[1], cidade: cidade[2] };
  }
  // O final do ISO 3166-2, como `B`, ou o código da fonte, como `ARG-1309`.
  const divisao = /^divisao-([A-Z0-9]+(?:-[A-Z0-9]+)*)$/.exec(link ?? '');
  if (divisao) {
    return { nivel: 'divisao', codigo: divisao[1] };
  }
  const outro = /^(regiao|estado|pais)-([A-Z]{2})$/.exec(link ?? '');
  return outro && { nivel: outro[1] as 'regiao' | 'estado' | 'pais', codigo: outro[2] };
}

/** Estados com uma cidade só. A tela pula o mapa deles e mostra as ruas da cidade, com os dados dos dois. */
export const CIDADE_UNICA: Readonly<
  Record<string, { readonly k: string; readonly v: string } | undefined>
> = { DF: { k: '5300108', v: 'Brasília' } };

/** Junta o nome das opções ao contorno de cada área. */
export function localizar(
  opcoes: readonly { readonly k: string; readonly v: string }[],
  contornos: Contornos,
): IMapaRuasArea[] {
  return opcoes.map(({ k, v }) => ({ codigo: k, nome: v, aneis: contornos.get(k) ?? [] }));
}

export interface MapaLido {
  readonly viewBox: string;
  /** Moldura da área desenhada fora do lugar real. */
  readonly quadro: string | null;
  readonly regioes: readonly IMapaRegiao[];
  /** Limites de cada grupo, para mostrá-lo sozinho. Vazio no mapa sem grupos. */
  readonly caixas: ReadonlyMap<string, string>;
}

/** Lê os SVG de `scripts/gerar-mapas.ts`. Sem `<g>`, como no mapa de um estado, as áreas ficam sem grupo. */
export function lerMapa(svg: string): MapaLido {
  const ler = (trecho: string, grupo?: string): IMapaRegiao[] =>
    [...trecho.matchAll(/<path data-code="([^"]+)" data-nome="([^"]+)" d="([^"]+)"/g)].map(
      ([, codigo, nome, desenho]) => ({ codigo, nome, desenho, ...(grupo && { grupo }) }),
    );
  const grupos = [...svg.matchAll(/<g data-grupo="([^"]+)" data-caixa="([^"]+)">(.*?)<\/g>/gs)];
  return {
    viewBox: /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '',
    quadro: /data-quadro="([^"]+)"/.exec(svg)?.[1] ?? null,
    regioes: grupos.length ? grupos.flatMap(([, nome, , trecho]) => ler(trecho, nome)) : ler(svg),
    caixas: new Map(grupos.map(([, nome, caixa]) => [nome, caixa])),
  };
}

/** Opções do `ui-select`, em ordem alfabética. */
export function listar(mapa: MapaLido): { k: string; v: string }[] {
  return mapa.regioes
    .map(({ codigo, nome }) => ({ k: codigo, v: nome }))
    .sort((a, b) => a.v.localeCompare(b.v, 'pt-BR'));
}

/** Os dados da divisão vêm do arquivo do mapa, porque a API só tem os do Brasil. */
export const ROTULOS_DA_DIVISAO = ['Tipo', 'País', 'ISO 3166-2'] as const;

export function descreverDivisao(
  { codigo, tipo }: Pick<AreaDoPais, 'codigo' | 'tipo'>,
  pais: string,
  nomeDoPais: string,
): Record<string, string> {
  return preencher(ROTULOS_DA_DIVISAO, {
    Tipo: tipo,
    País: nomeDoPais,
    'ISO 3166-2': /^[A-Z0-9]{1,3}$/.test(codigo) ? `${pais}-${codigo}` : 'Sem código',
  });
}

interface Territorio {
  readonly num: string;
  readonly populacao: number | null;
  readonly populacao_ano: number | null;
  readonly populacao_fonte: string | null;
  /** Nula em município criado depois do último Censo. */
  readonly area_km2: number | null;
  readonly densidade: number | null;
  readonly gentilico: string | null;
}

export interface Estado extends Territorio {
  readonly uf: string;
  readonly regiao: string | null;
  readonly ddds: readonly number[];
  /** Nomes IANA. */
  readonly fusos: readonly string[];
  readonly _capital?: { readonly nome: string } | null;
}

export interface Cidade extends Territorio {
  readonly is_capital: boolean;
  readonly ddd: number | null;
  readonly fuso: string | null;
  readonly regiao_imediata: string | null;
  readonly regiao_intermediaria: string | null;
  readonly siafi: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly nomes_anteriores: readonly string[];
}

const CAMPOS = [
  'num',
  'populacao',
  'populacao_ano',
  'populacao_fonte',
  'area_km2',
  'densidade',
  'gentilico',
] as const satisfies readonly (keyof Territorio)[];

const CAMPOS_DO_ESTADO = [
  ...CAMPOS,
  'uf',
  'regiao',
  'ddds',
  'fusos',
] as const satisfies readonly (keyof Estado)[];

const CAMPOS_DA_CIDADE = [
  ...CAMPOS,
  'is_capital',
  'ddd',
  'fuso',
  'regiao_imediata',
  'regiao_intermediaria',
  'siafi',
  'latitude',
  'longitude',
  'nomes_anteriores',
] as const satisfies readonly (keyof Cidade)[];

export function caminhoDoEstado(uf: string): string {
  return `estado/codigo/${uf}?incluir=capital&campos=${CAMPOS_DO_ESTADO}`;
}

export function caminhoDaCidade(codigo: string): string {
  return `cidade/codigo/${codigo}?campos=${CAMPOS_DA_CIDADE}`;
}

/** Rótulos na ordem da tela. A lista já aparece enquanto a API não responde. */
export const ROTULOS_DO_ESTADO = [
  'Sigla',
  'Capital',
  'Região',
  'População',
  'Área',
  'Densidade',
  'Gentílico',
  'DDDs',
  'Fusos horários hoje',
  'Código IBGE',
  'Fusos horários IANA',
] as const;

export const ROTULOS_DA_CIDADE = [
  'Capital do estado',
  'População',
  'Área',
  'Densidade',
  'Gentílico',
  'DDD',
  'Região imediata',
  'Região intermediária',
  'Fuso horário hoje',
  'Código IBGE',
  'Código SIAFI/TOM',
  'Latitude e longitude da sede',
  'Fuso horário IANA',
  'Nomes anteriores',
] as const;

export function descreverEstado(estado: Estado, agora = new Date()): Record<string, string> {
  return preencher(ROTULOS_DO_ESTADO, {
    ...descreverTerritorio(estado),
    Sigla: estado.uf,
    Capital: estado._capital?.nome ?? null,
    Região: estado.regiao,
    DDDs: estado.ddds.join(', '),
    'Fusos horários hoje': descreverFusos(estado.fusos, agora),
    'Fusos horários IANA': estado.fusos.join(', '),
  });
}

export function descreverCidade(cidade: Cidade, agora = new Date()): Record<string, string> {
  const { latitude, longitude } = cidade;
  return preencher(ROTULOS_DA_CIDADE, {
    ...descreverTerritorio(cidade),
    'Capital do estado': cidade.is_capital ? 'Sim' : 'Não',
    DDD: cidade.ddd === null ? null : String(cidade.ddd),
    'Região imediata': cidade.regiao_imediata,
    'Região intermediária': cidade.regiao_intermediaria,
    'Fuso horário hoje': cidade.fuso && descreverFusos([cidade.fuso], agora),
    'Código SIAFI/TOM': cidade.siafi,
    // Com ponto decimal, para colar em um serviço de mapas.
    'Latitude e longitude da sede':
      latitude === null || longitude === null ? null : `${latitude}, ${longitude}`,
    'Fuso horário IANA': cidade.fuso,
    'Nomes anteriores': cidade.nomes_anteriores.join(', ') || 'Nenhum registrado',
  });
}

function descreverTerritorio(territorio: Territorio) {
  return {
    População: descreverPopulacao(
      territorio.populacao,
      territorio.populacao_ano,
      // A API acrescenta o número da tabela do IBGE entre parênteses.
      territorio.populacao_fonte?.replace(/ \([^)]*\)$/, '') ?? null,
    ),
    Área: territorio.area_km2 === null ? null : `${formatar(territorio.area_km2)} km²`,
    Densidade: descreverDensidade(territorio.densidade),
    Gentílico: territorio.gentilico,
    'Código IBGE': territorio.num,
  };
}
