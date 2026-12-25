/**
 * Baixa do Natural Earth (domínio público) os países e as divisões e gera um arquivo por país em `public/mapas/`. Rode com
 * `npm run mapas-do-mundo`, ou `npm run mapas-do-mundo -- AR PT` para só alguns. O Brasil vem do IBGE e Mônaco, do
 * OpenStreetMap, em outros scripts. As correções da fonte ficam em `mapas-do-mundo.tabelas.ts`.
 */
import mapshaper from 'mapshaper';
import type { Anel, Ponto } from './desenho.ts';
import { type AreaDoArquivo, salvarMapa } from './mapa-do-pais.ts';
import {
  ANTIMERIDIANO,
  CODIGOS,
  COM_DIVISOES,
  type DivisaoOriginal,
  LIMITES,
  NOMES,
  PAIS_DA_AREA,
  QUADROS,
  REGIOES,
  SEM_DIVISOES,
  TIPOS,
  TIPOS_DO_PAIS,
} from './mapas-do-mundo.tabelas.ts';
import {
  baixarCamada,
  lerAneis,
  medirArea,
  type Poligonos,
  reunirPaises,
} from './natural-earth.ts';

/** Erro máximo do contorno, em metros. Nos países pequenos é menor, na proporção do tamanho. */
const TOLERANCIA = 500;
const TOLERANCIA_RELATIVA = 1 / 300;

interface Divisao {
  readonly codigo: string;
  readonly nome: string;
  readonly tipo: string;
}

/** O código final do ISO 3166-2 ou, sem ele, o da fonte, que é único. */
function codigoDe(pais: string, { adm1_code, iso_3166_2 }: DivisaoOriginal): string {
  const oficial = new RegExp(`^${pais}-([A-Z0-9]{1,3})$`).exec(iso_3166_2)?.[1];
  return CODIGOS[adm1_code] ?? oficial ?? adm1_code;
}

function identificar(pais: string, original: DivisaoOriginal): Divisao {
  const agrupamento = REGIOES[pais];
  if (agrupamento) {
    const regiao = agrupamento.regioes[original[agrupamento.campo] ?? ''];
    if (!regiao) {
      throw new Error(`${pais}: ${original.adm1_code} (${original.name}) está fora das regiões.`);
    }
    return { codigo: regiao[0], nome: regiao[1], tipo: agrupamento.tipo };
  }
  const codigo = codigoDe(pais, original);
  const tipos = TIPOS_DO_PAIS[pais] ?? {};
  return {
    codigo,
    nome: NOMES[pais]?.[codigo] ?? original.name_pt ?? '',
    tipo: tipos[codigo] ?? tipos['*'] ?? TIPOS[original.type_en ?? ''] ?? '',
  };
}

function moverLongitudes<T>(
  area: Poligonos<T>,
  mover: (longitude: number) => number,
): Poligonos<T> {
  const { geometry } = area;
  const doPoligono = (aneis: readonly Anel[]) =>
    aneis.map((anel) => anel.map(([x, y]): Ponto => [mover(x), y]));
  return {
    ...area,
    geometry:
      geometry.type === 'Polygon'
        ? { ...geometry, coordinates: doPoligono(geometry.coordinates) }
        : { ...geometry, coordinates: geometry.coordinates.map(doPoligono) },
  };
}

/** Une as partes de cada código e simplifica tudo junto, para as divisas continuarem iguais dos dois lados. */
async function simplificar(
  pais: string,
  originais: readonly Poligonos<Divisao>[],
  tolerancia: number,
): Promise<Poligonos<Divisao>[]> {
  // O país que a linha de 180° corta gira meia volta, para as partes se unirem, e depois volta para um lado só. O
  // mapshaper não aceita graus fora de ±180.
  const lado = ANTIMERIDIANO[pais];
  const areas = lado
    ? originais.map((area) => moverLongitudes(area, (x) => (x > 0 ? x - 180 : x + 180)))
    : originais;
  const { 'saida.json': saida } = await mapshaper.applyCommands(
    '-i pais.json -clean -dissolve codigo copy-fields=nome,tipo ' +
      `-simplify dp interval=${tolerancia} keep-shapes -clean -o saida.json format=geojson`,
    { 'pais.json': { type: 'FeatureCollection', features: areas } },
  );
  const { features } = JSON.parse(String(saida)) as { features: Poligonos<Divisao>[] };
  return lado
    ? features.map((area) => moverLongitudes(area, (x) => (lado === 'leste' ? x + 180 : x - 180)))
    : features;
}

function conferir(pais: string, esperados: ReadonlySet<string>, areas: readonly AreaDoArquivo[]) {
  const problemas: string[] = [];
  const repetidos = (valores: readonly string[]) =>
    valores.filter((valor, i) => valores.indexOf(valor) !== i);
  const codigos = areas.map(({ codigo }) => codigo);
  repetidos(areas.map(({ nome }) => nome)).forEach((nome) =>
    problemas.push(`nome repetido: ${nome}`),
  );
  for (const codigo of esperados) {
    if (!areas.find((area) => area.codigo === codigo)?.aneis.length) {
      problemas.push(`sem desenho: ${codigo}`);
    }
  }
  for (const { codigo, nome, tipo } of codigos.length > 1 ? areas : []) {
    if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(codigo)) {
      problemas.push(`código inválido: ${codigo}`);
    }
    if (!nome || !tipo) {
      problemas.push(`sem ${nome ? 'tipo' : 'nome'}: ${codigo}`);
    }
  }
  const semUso = [NOMES[pais], TIPOS_DO_PAIS[pais]]
    .flatMap((tabela) => Object.keys(tabela ?? {}))
    .concat(QUADROS[pais]?.flat() ?? [])
    .filter((codigo) => codigo !== '*' && !codigos.includes(codigo));
  semUso.forEach((codigo) => problemas.push(`correção de um código que não existe: ${codigo}`));
  return problemas.map((problema) => `${pais}: ${problema}`);
}

const pedidos = process.argv.slice(2);
const todos = [...COM_DIVISOES, ...SEM_DIVISOES].sort();
const desconhecidos = pedidos.filter((pais) => !todos.includes(pais));
if (desconhecidos.length) {
  throw new Error(`Fora das tabelas: ${desconhecidos.join(' ')}`);
}
const paises = pedidos.length ? pedidos : todos;

const [divisoes, contornos] = await Promise.all([
  baixarCamada<DivisaoOriginal>('admin_1_states_provinces'),
  reunirPaises(paises),
]);
const problemas: string[] = [];
for (const pais of paises) {
  const originais: Poligonos<Divisao>[] = SEM_DIVISOES.includes(pais)
    ? contornos
        .filter(({ properties }) => properties.codigo === pais)
        .map((area) => ({ ...area, properties: { codigo: pais, nome: '', tipo: '' } }))
    : divisoes
        .filter(
          ({ properties: { adm1_code, iso_a2 } }) => (PAIS_DA_AREA[adm1_code] ?? iso_a2) === pais,
        )
        .map((area) => ({ ...area, properties: identificar(pais, area.properties) }));

  // Dois lugares com o mesmo código seriam unidos em silêncio. Nas regiões, é isso que se quer.
  const vistos = new Map<string, string>();
  for (const { properties } of REGIOES[pais] || SEM_DIVISOES.includes(pais) ? [] : originais) {
    const outro = vistos.get(properties.codigo);
    if (outro !== undefined) {
      problemas.push(
        `${pais}: código repetido: ${properties.codigo} (${outro}, ${properties.nome})`,
      );
    }
    vistos.set(properties.codigo, properties.nome);
  }

  const lado = Math.sqrt(originais.reduce((soma, area) => soma + medirArea(area), 0)) * 1000;
  const tolerancia = Math.min(TOLERANCIA, lado * TOLERANCIA_RELATIVA);
  const areas = (await simplificar(pais, originais, tolerancia))
    .map((area): AreaDoArquivo => {
      const quadro = QUADROS[pais]?.findIndex((codigos) =>
        codigos.includes(area.properties.codigo),
      );
      return { ...area.properties, quadro: (quadro ?? -1) + 1, aneis: lerAneis(area) };
    })
    .sort((a, b) => (a.codigo < b.codigo ? -1 : 1));
  problemas.push(
    ...conferir(pais, new Set(originais.map(({ properties }) => properties.codigo)), areas),
  );
  await salvarMapa(pais, tolerancia, areas, LIMITES[pais]);
}
if (problemas.length) {
  console.error(problemas.join('\n'));
  process.exitCode = 1;
}
console.log(`${paises.length} países. Problemas: ${problemas.length}.`);
