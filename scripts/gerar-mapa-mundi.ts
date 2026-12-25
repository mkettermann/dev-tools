/**
 * Baixa do Natural Earth (domínio público) os países e gera o SVG do Mapa-múndi. Rode com `npm run mapa-mundi` só para
 * trocar a versão dos dados: o arquivo fica no repositório, e nem o build nem o site consultam o Natural Earth.
 */
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import mapshaper from 'mapshaper';

/** Commit fixo, para o resultado ser sempre o mesmo. */
const NATURAL_EARTH =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson';
const DESTINO = join(import.meta.dirname, '../src/app/ferramentas/mapa-mundi/mapa-mundi.svg');

/** Parte dos pontos originais que fica. Com mais, a esfera gira com menos fluidez. */
const DETALHE = '6%';

/**
 * Projeção de Miller, com o mundo em 90.000 unidades e o centro em 0,0, no equador. As coordenadas são inteiras, para o arquivo
 * ficar pequeno. `coordenadasDoPonto`, na ferramenta, faz o inverso.
 */
const PROJECAO = `+proj=mill +lon_0=11.5 +R=${90_000 / (2 * Math.PI)}`;

/** Os lugares da API, pelo continente que ela informa. */
const LUGARES: Readonly<Record<string, string>> = {
  África:
    'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW',
  América:
    'AG AI AR AW BB BL BM BO BQ BR BS BZ CA CL CO CR CU CW DM DO EC FK GD GF GL GP GT GY HN HT JM KN KY LC MF MQ MS MX NI PA PE PM PR PY SR SV SX TC TT US UY VC VE VG VI',
  Antártida: 'AQ BV GS TF',
  Ásia: 'AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE',
  Europa:
    'AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK',
  Oceania: 'AS AU CC CK CX FJ FM GU HM KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS',
};
const CODIGOS = Object.values(LUGARES).flatMap((codigos) => codigos.split(' '));

/** Países que seguem a camada com a visão da Ucrânia, que coincide com a da API: Crimeia, Saara Ocidental, Somália e Chipre. */
const DA_VISAO_UCRANIANA = ['CY', 'EH', 'IN', 'MA', 'RU', 'SO', 'UA'];

/** Áreas que o Natural Earth separa, sem código ISO, e o país que fica com elas. */
const AREAS_SEM_CODIGO: Readonly<Record<string, string>> = {
  KNX: 'KR',
  KNZ: 'KP',
  SYU: 'SY',
  USG: 'CU',
};

type Ponto = readonly [number, number];
type Anel = readonly Ponto[];

interface Area<Propriedades> {
  readonly type: 'Feature';
  readonly properties: Propriedades;
  readonly geometry:
    | { readonly type: 'Polygon'; readonly coordinates: readonly Anel[] }
    | { readonly type: 'MultiPolygon'; readonly coordinates: readonly (readonly Anel[])[] };
}

type AreaOriginal = Area<{ readonly ISO_A2_EH: string; readonly GU_A3: string }>;
type AreaDoPais = Area<{ readonly codigo: string }>;

async function baixar(camada: string): Promise<AreaOriginal[]> {
  const resposta = await fetch(`${NATURAL_EARTH}/ne_10m_admin_0_${camada}.geojson`);
  if (!resposta.ok) {
    throw new Error(`O Natural Earth respondeu ${resposta.status} na camada ${camada}`);
  }
  return ((await resposta.json()) as { features: AreaOriginal[] }).features;
}

/** Cada lugar da API com a sua área. O mesmo código pode vir em várias partes, unidas depois. */
async function reunir(): Promise<AreaDoPais[]> {
  // As "map units" separam os territórios que têm código próprio, como a Guiana Francesa.
  const [unidades, visaoUcraniana, paises] = await Promise.all(
    ['map_units', 'countries_ukr', 'countries'].map(baixar),
  );
  const codigoDe = ({ properties }: AreaOriginal) =>
    AREAS_SEM_CODIGO[properties.GU_A3] ?? properties.ISO_A2_EH;
  return [
    ...unidades.filter((area) => !DA_VISAO_UCRANIANA.includes(codigoDe(area))),
    ...visaoUcraniana.filter((area) => DA_VISAO_UCRANIANA.includes(codigoDe(area))),
    // As ilhas menores dos Estados Unidos só existem nesta camada.
    ...paises.filter((area) => codigoDe(area) === 'UM'),
  ]
    .filter((area) => CODIGOS.includes(codigoDe(area)))
    .map((area) => ({ ...area, properties: { codigo: codigoDe(area) } }));
}

async function simplificar(areas: readonly AreaDoPais[]): Promise<AreaDoPais[]> {
  const comandos = [
    '-i mundo.json',
    '-clean',
    '-dissolve codigo',
    `-simplify ${DETALHE} keep-shapes`,
    '-clean',
    `-proj "${PROJECAO}"`,
    // Une o que o antimeridiano separava, como a ponta leste da Rússia.
    '-dissolve codigo',
    '-o saida.json format=geojson',
  ].join(' ');
  const { 'saida.json': saida } = await mapshaper.applyCommands(comandos, {
    'mundo.json': { type: 'FeatureCollection', features: areas },
  });
  return (JSON.parse(String(saida)) as { features: AreaDoPais[] }).features;
}

/** Escreve um anel no atributo `d`, com distâncias relativas e sem os pontos que o arredondamento uniu. */
function desenharAnel(anel: Anel, casas: number): string {
  const escala = 10 ** casas;
  const pontos = anel
    .map(([x, y]): Ponto => [Math.round(x * escala), Math.round(-y * escala)])
    .filter(([x, y], i, todos) => i === 0 || x !== todos[i - 1][0] || y !== todos[i - 1][1]);
  // O último ponto repete o primeiro: o `Z` já fecha.
  pontos.pop();
  if (pontos.length < 3) {
    return '';
  }
  const passos = pontos.map(([x, y], i) => {
    const [a, b] = i ? pontos[i - 1] : [0, 0];
    return `${(x - a) / escala},${(y - b) / escala}`;
  });
  return `M${passos.join('l')}Z`;
}

function desenhar({ geometry }: AreaDoPais): string {
  const aneis = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
  const comCasas = (casas: number) => aneis.map((anel) => desenharAnel(anel, casas)).join('');
  // Com números inteiros, o Vaticano some.
  return comCasas(0) || comCasas(2);
}

const areas = await simplificar(await reunir());
const desenhos = new Map(areas.map((area) => [area.properties.codigo, desenhar(area)]));
const semDesenho = CODIGOS.filter((codigo) => !desenhos.get(codigo));
if (semDesenho.length) {
  throw new Error(`Lugares sem desenho: ${semDesenho.join(', ')}`);
}
const linhas = Object.entries(LUGARES).flatMap(([continente, codigos]) => [
  `  <g data-continente="${continente}">`,
  ...codigos
    .split(' ')
    .map((codigo) => `    <path data-code="${codigo}" d="${desenhos.get(codigo)}"/>`),
  '  </g>',
]);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-45000 -29000 90000 56000">\n${linhas.join('\n')}\n</svg>\n`;
await writeFile(DESTINO, svg);
console.log(
  `Gerado: mapa-mundi.svg (${desenhos.size} lugares, ${Math.round(svg.length / 1024)} kB)`,
);
