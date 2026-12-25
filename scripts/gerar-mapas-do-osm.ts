/**
 * Baixa do OpenStreetMap o contorno dos lugares que o Natural Earth desenha com poucos pontos, e de Mônaco, e gera os
 * arquivos da ferramenta Mapa do país. Rode com `npm run mapas-do-osm` só quando um território mudar: nem o build nem o site
 * consultam o Overpass.
 *
 * O limite administrativo do OpenStreetMap inclui o mar territorial. Por isso, o contorno é a parte desse limite que fica do
 * lado de terra da linha da costa. Mônaco aterra o mar, e o contorno dele é a união dos 7 bairros e dos 2 setores reservados da
 * Ordonnance Souveraine nº 4.481, de 2013, que não aparecem no resultado.
 */
import mapshaper from 'mapshaper';
import { DO_OPENSTREETMAP } from '../src/app/ferramentas/mapa-pais/contornos.ts';
import type { Anel, Ponto } from './desenho.ts';
import { salvarMapa } from './mapa-do-pais.ts';
import { lerAneis, medirArea, type Poligonos } from './natural-earth.ts';

const OVERPASS = 'https://overpass-api.de/api/interpreter';

const MONACO = 'MC';

/** Partes de Mônaco que o Overpass tem de devolver, em ISO 3166-2. */
const BAIRROS = 'MC-CO MC-FO MC-JE MC-LA MC-MC MC-MG MC-MO MC-SD MC-VR';

/** Erro máximo do contorno, na proporção do lado do lugar. O de Mônaco é de 1 metro: ele não é simplificado. */
const TOLERANCIA_RELATIVA = 1 / 300;

/** Uma pedra menor que um quadrado com este número de vezes a tolerância, no lado, fica de fora. */
const LADO_DA_PEDRA = 3;

type Pontos = readonly { readonly lat: number; readonly lon: number }[];

interface Relacao {
  readonly type: 'relation';
  readonly tags: Readonly<Record<string, string>>;
  readonly members: readonly {
    readonly type: string;
    readonly role: string;
    readonly geometry?: Pontos;
  }[];
}

interface Linha {
  readonly type: 'way';
  readonly geometry: Pontos;
}

type Terra = Poligonos<object>;

const lerPontos = (pontos: Pontos) => pontos.map(({ lon, lat }): Ponto => [lon, lat]);
const iguais = (a: Ponto, b: Ponto) => a[0] === b[0] && a[1] === b[1];

/** O OpenStreetMap divide o contorno em trechos fora de ordem: junta pelas pontas até fechar cada anel. */
function juntar(linhas: readonly (readonly Ponto[])[], lugar: string): Anel[] {
  const trechos = [...linhas];
  const aneis: Anel[] = [];
  while (trechos.length) {
    const anel = [...trechos.shift()!];
    while (!iguais(anel[0], anel.at(-1)!)) {
      const fim = anel.at(-1)!;
      const i = trechos.findIndex((t) => iguais(t[0], fim) || iguais(t.at(-1)!, fim));
      if (i < 0) {
        throw new Error(`O contorno de ${lugar} não fecha.`);
      }
      const [trecho] = trechos.splice(i, 1);
      anel.push(...(iguais(trecho[0], fim) ? trecho : [...trecho].reverse()).slice(1));
    }
    aneis.push(anel);
  }
  return aneis;
}

function lerLimite({ tags, members }: Relacao): Anel[] {
  const linhas = members
    .filter(({ type, role }) => type === 'way' && role === 'outer')
    .map(({ geometry = [] }) => lerPontos(geometry));
  return juntar(linhas, tags['name']);
}

/** Todas as ilhas da resposta. A linha da costa tem a terra à esquerda: o anel que gira ao contrário é água. */
function lerCosta(costa: readonly Linha[], limites: readonly Relacao[]) {
  const linhas = costa.map(({ geometry }) => lerPontos(geometry));
  // Em Gibraltar, a costa segue pela Espanha. A fronteira por terra, que começa e termina nela, fecha o anel.
  const comecam = new Set(linhas.map((linha) => String(linha[0])));
  const terminam = new Set(linhas.map((linha) => String(linha.at(-1))));
  const soltas = [
    ...linhas.filter((linha) => !terminam.has(String(linha[0]))).map((linha) => linha[0]),
    ...linhas.filter((linha) => !comecam.has(String(linha.at(-1)))).map((linha) => linha.at(-1)!),
  ];
  const estaSolta = (ponto: Ponto) => soltas.some((solta) => iguais(solta, ponto));
  const fronteiras = limites
    .flatMap(({ members }) => members.map(({ geometry = [] }) => lerPontos(geometry)))
    .filter((linha) => linha.length > 1 && estaSolta(linha[0]) && estaSolta(linha.at(-1)!));

  // Começa pela costa, para o sentido de cada anel ser o dela.
  const aneis = juntar([...linhas, ...fronteiras], 'uma ilha');
  const area = (anel: Anel) =>
    anel.reduce((soma, [x, y], i) => {
      const [x0, y0] = anel.at(i - 1)!;
      return soma + x0 * y - x * y0;
    }, 0);
  return {
    terra: aneis.filter((anel) => area(anel) > 0),
    agua: aneis.filter((anel) => area(anel) < 0),
  };
}

const criarColecao = (aneis: readonly Anel[]) => ({
  type: 'FeatureCollection',
  features: aneis.map((anel) => ({
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [anel] },
  })),
});

async function rodar(
  comandos: string,
  entrada: Readonly<Record<string, readonly Anel[]>>,
): Promise<Terra[]> {
  const { 'saida.json': saida } = await mapshaper.applyCommands(
    `${comandos} -o saida.json format=geojson geojson-type=FeatureCollection`,
    Object.fromEntries(Object.entries(entrada).map(([nome, aneis]) => [nome, criarColecao(aneis)])),
  );
  return (JSON.parse(String(saida)) as { features: Terra[] }).features;
}

async function salvarContorno(
  pais: string,
  tolerancia: number,
  areas: readonly Terra[],
): Promise<void> {
  const aneis = areas.flatMap(lerAneis);
  if (!aneis.length) {
    throw new Error(`${pais} ficou sem desenho.`);
  }
  const total = areas.reduce((soma, area) => soma + medirArea(area), 0);
  console.log(`${pais}: ${total.toFixed(1)} km², ${aneis.length} anéis`);
  await salvarMapa(pais, tolerancia, [{ codigo: pais, nome: '', tipo: '', quadro: 0, aneis }]);
}

const codigos = DO_OPENSTREETMAP.filter((pais) => pais !== MONACO);
const consulta = `[out:json][timeout:100];
relation[boundary=administrative]["ISO3166-1"~"^(${codigos.join('|')})$"];
out geom;
area[boundary=administrative]["ISO3166-1"~"^(${codigos.join('|')})$"]->.lugares;
way[natural=coastline](area.lugares);
out geom;
area["ISO3166-1"="${MONACO}"][admin_level=2]->.monaco;
relation(area.monaco)[boundary=administrative]["ISO3166-2"~"^${MONACO}-"];
out geom;`;
const resposta = await fetch(OVERPASS, {
  method: 'POST',
  headers: { 'User-Agent': 'gerador-de-mapas' },
  body: new URLSearchParams({ data: consulta }),
});
if (!resposta.ok) {
  throw new Error(`O Overpass respondeu ${resposta.status}. Tente de novo em alguns minutos.`);
}
const { elements } = (await resposta.json()) as { elements: (Relacao | Linha)[] };
const relacoes = elements.filter((elemento) => elemento.type === 'relation');

const bairros = relacoes.filter(({ tags }) => tags['ISO3166-2']?.startsWith(`${MONACO}-`));
const encontrados = bairros.map(({ tags }) => tags['ISO3166-2']).sort();
if (encontrados.join(' ') !== BAIRROS) {
  throw new Error(`Os bairros de Mônaco não são os esperados: ${encontrados}`);
}
await salvarContorno(
  MONACO,
  1,
  await rodar('-i bairros.json -clean -dissolve', { 'bairros.json': bairros.flatMap(lerLimite) }),
);

const limites = new Map(relacoes.map((relacao) => [relacao.tags['ISO3166-1'], relacao]));
const faltam = codigos.filter((pais) => !limites.has(pais));
if (faltam.length) {
  throw new Error(`O Overpass não devolveu ${faltam.join(' ')}.`);
}
const { terra, agua } = lerCosta(
  elements.filter((elemento) => elemento.type === 'way'),
  codigos.map((pais) => limites.get(pais)!),
);
for (const pais of codigos) {
  const limite = lerLimite(limites.get(pais)!);
  // O Vaticano não tem mar.
  const inteiro =
    pais === 'VA'
      ? await rodar('-i limite.json', { 'limite.json': limite })
      : await rodar(
          '-i terra.json -clean -dissolve -clip limite.json' +
            (agua.length ? ' -erase agua.json' : ''),
          { 'terra.json': terra, 'limite.json': limite, ...(agua.length && { 'agua.json': agua }) },
        );
  const lado = Math.sqrt(inteiro.reduce((soma, area) => soma + medirArea(area), 0)) * 1000;
  const tolerancia = lado * TOLERANCIA_RELATIVA;
  await salvarContorno(
    pais,
    tolerancia,
    await rodar(
      `-i inteiro.json -clean -filter-islands min-area=${(LADO_DA_PEDRA * tolerancia) ** 2} ` +
        `-simplify dp interval=${tolerancia} keep-shapes -clean -dissolve`,
      { 'inteiro.json': inteiro.flatMap(lerAneis) },
    ),
  );
}
