/**
 * Baixa do IBGE as malhas do Brasil e gera os SVG e os contornos da ferramenta Mapa do país. Rode com `npm run mapas`
 * só quando o IBGE publicar uma malha nova: os arquivos ficam no repositório, e nem o build nem o site consultam o IBGE.
 */
import { mkdir } from 'node:fs/promises';
import mapshaper from 'mapshaper';
import {
  type Anel,
  type Area,
  desenhar,
  enquadrar,
  limites,
  PASTA_DOS_CONTORNOS,
  PASTA_DOS_MAPAS,
  type Ponto,
  projetar,
  salvar,
  salvarContornos,
} from './desenho.ts';

const IBGE = 'https://servicodados.ibge.gov.br/api';

/**
 * Erro máximo do contorno que o Leaflet mostra, em metros. Vem da malha `maxima`: na `minima`, dos SVG, dezenas de sedes
 * ficariam fora do próprio município.
 */
const TOLERANCIA = 80;
/** Quatro casas decimais, cerca de 11 metros. */
const ESCALA = 10_000;

/** A leste daqui só há ilhas oceânicas, menores que um pixel no mapa do país, que ele teria de encolher para mostrar. */
const LIMITE_LESTE = -34;

const FERNANDO_DE_NORONHA = '2605459';

interface Malha {
  readonly features: readonly {
    readonly properties: { readonly codarea: string };
    readonly geometry:
      | { readonly type: 'Polygon'; readonly coordinates: readonly Anel[] }
      | { readonly type: 'MultiPolygon'; readonly coordinates: readonly (readonly Anel[])[] };
  }[];
}

interface Municipio {
  readonly 'municipio-id': number;
  readonly 'municipio-nome': string;
  readonly 'UF-id': number;
  readonly 'UF-sigla': string;
  readonly 'UF-nome': string;
  readonly 'regiao-nome': string;
}

async function baixar<T>(caminho: string): Promise<T> {
  const resposta = await fetch(`${IBGE}/${caminho}`);
  if (!resposta.ok) {
    throw new Error(`O IBGE respondeu ${resposta.status} em ${caminho}`);
  }
  return (await resposta.json()) as T;
}

async function baixarMalha(area: string, qualidade: string, divisao: string): Promise<Area[]> {
  const formato = encodeURIComponent('application/vnd.geo+json');
  return lerMalha(
    await baixar<Malha>(
      `v4/malhas/${area}?formato=${formato}&qualidade=${qualidade}&intrarregiao=${divisao}`,
    ),
  );
}

function lerMalha({ features }: Malha): Area[] {
  return features.map(({ properties, geometry }) => ({
    codigo: properties.codarea,
    aneis: geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat(),
  }));
}

/** Contornos dos municípios, simplificados juntos para as divisas continuarem iguais dos dois lados. */
async function baixarContornos(estado: number): Promise<Area[]> {
  const formato = encodeURIComponent('application/vnd.geo+json');
  const malha = await baixar<Malha>(
    `v4/malhas/estados/${estado}?formato=${formato}&qualidade=maxima&intrarregiao=municipio`,
  );
  const saida = await mapshaper.applyCommands(
    `-i malha.json -simplify dp interval=${TOLERANCIA} keep-shapes -o saida.json format=geojson precision=${1 / ESCALA}`,
    { 'malha.json': JSON.stringify(malha) },
  );
  return lerMalha(JSON.parse(String(saida['saida.json'])) as Malha);
}

/** Amplia Fernando de Noronha em um quadro no canto do mapa: no lugar real, Pernambuco ficaria minúsculo. */
function comQuadroDeNoronha(areas: readonly Area[]) {
  const mapa = enquadrar(
    areas,
    areas.filter(({ codigo }) => codigo !== FERNANDO_DE_NORONHA),
  );
  const lado = 900;
  const margem = 150;
  const quadro = { x: mapa.largura - lado, y: 0 };
  // O litoral ocupa este canto: o quadro fica acima do mapa.
  const descida = lado + margem;
  return {
    largura: mapa.largura,
    altura: mapa.altura + descida,
    quadro: `M${quadro.x},${quadro.y}h${lado}v${lado}h${-lado}z`,
    areas: mapa.areas.map((area) => {
      if (area.codigo !== FERNANDO_DE_NORONHA) {
        return {
          ...area,
          aneis: area.aneis.map((anel) => anel.map(([x, y]): Ponto => [x, y + descida])),
        };
      }
      const { x0, y0, x1, y1 } = limites(area.aneis);
      const escala = (lado - 2 * margem) / Math.max(x1 - x0, y1 - y0);
      const xInicial = quadro.x + (lado - (x1 - x0) * escala) / 2;
      const yInicial = quadro.y + (lado - (y1 - y0) * escala) / 2;
      return {
        ...area,
        aneis: area.aneis.map((anel) =>
          anel.map(([x, y]): Ponto => [
            Math.round(xInicial + (x - x0) * escala),
            Math.round(yInicial + (y - y0) * escala),
          ]),
        ),
      };
    }),
  };
}

const municipios = await baixar<Municipio[]>('v1/localidades/municipios?view=nivelado');
if (municipios.some((item) => /["&<]/.test(item['municipio-nome'] + item['UF-nome']))) {
  throw new Error('Há um nome com caractere especial de XML, que a ferramenta não sabe ler.');
}
const estados = [...new Map(municipios.map((item) => [item['UF-id'], item])).values()];
await mkdir(PASTA_DOS_MAPAS, { recursive: true });
await mkdir(PASTA_DOS_CONTORNOS, { recursive: true });

const doPais = await baixarMalha('paises/BR', 'intermediaria', 'UF');
const brasil = enquadrar(
  projetar(
    doPais.map(({ codigo, aneis }) => ({
      codigo,
      aneis: aneis.filter((anel) => anel.some(([longitude]) => longitude < LIMITE_LESTE)),
    })),
  ),
);
const regioes = Map.groupBy(brasil.areas, ({ codigo }) => {
  const estado = estados.find((item) => String(item['UF-id']) === codigo);
  if (!estado) {
    throw new Error(`Estado desconhecido na malha: ${codigo}`);
  }
  return estado['regiao-nome'];
});
await salvar(
  'br',
  `viewBox="0 0 ${brasil.largura} ${brasil.altura}"`,
  [...regioes].flatMap(([regiao, areas]) => {
    const { x0, y0, x1, y1 } = limites(areas.flatMap(({ aneis }) => aneis));
    return [
      `<g data-grupo="${regiao}" data-caixa="${x0} ${y0} ${x1 - x0} ${y1 - y0}">`,
      ...areas.map(({ codigo, aneis }) => {
        const estado = estados.find((item) => String(item['UF-id']) === codigo)!;
        return `<path data-code="${estado['UF-sigla']}" data-nome="${estado['UF-nome']}" d="${desenhar(codigo, aneis)}"/>`;
      }),
      '</g>',
    ];
  }),
);

for (const estado of estados) {
  const nomes = new Map(
    municipios
      .filter((item) => item['UF-id'] === estado['UF-id'])
      .map((item) => [String(item['municipio-id']), item['municipio-nome']]),
  );
  const malha = projetar(await baixarMalha(`estados/${estado['UF-id']}`, 'minima', 'municipio'));
  if (malha.length !== nomes.size || malha.some(({ codigo }) => !nomes.has(codigo))) {
    throw new Error(`A malha e a lista de municípios não batem: ${estado['UF-sigla']}`);
  }
  // A tela pula o mapa do Distrito Federal, que só tem Brasília, e vai direto às ruas.
  if (malha.length > 1) {
    const mapa: ReturnType<typeof enquadrar> & { quadro?: string } =
      estado['UF-sigla'] === 'PE' ? comQuadroDeNoronha(malha) : enquadrar(malha);
    await salvar(
      `br-${estado['UF-sigla'].toLowerCase()}`,
      `viewBox="0 0 ${mapa.largura} ${mapa.altura}"${mapa.quadro ? ` data-quadro="${mapa.quadro}"` : ''}`,
      mapa.areas.map(
        ({ codigo, aneis }) =>
          `<path data-code="${codigo}" data-nome="${nomes.get(codigo)}" d="${desenhar(codigo, aneis)}"/>`,
      ),
    );
  }

  const contornos = await baixarContornos(estado['UF-id']);
  if (contornos.length !== nomes.size || contornos.some(({ codigo }) => !nomes.has(codigo))) {
    throw new Error(`Os contornos e a lista de municípios não batem: ${estado['UF-sigla']}`);
  }
  await salvarContornos(`br-${estado['UF-sigla'].toLowerCase()}`, ESCALA, contornos);
}
