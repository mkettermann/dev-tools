/**
 * Baixa do IBGE as malhas do Brasil e gera os SVG da ferramenta Mapa do país. Rode com `npm run mapas` só quando o
 * IBGE publicar uma malha nova: os arquivos ficam no repositório, e nem o build nem o site consultam o IBGE.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const IBGE = 'https://servicodados.ibge.gov.br/api';
const PASTA = join(import.meta.dirname, '../src/app/ferramentas/mapa-pais/mapas');

/** Maior lado do desenho. As coordenadas são inteiras, para o arquivo ficar pequeno. */
const LADO = 10_000;

/** A leste daqui só há ilhas oceânicas, menores que um pixel no mapa do país, que ele teria de encolher para mostrar. */
const LIMITE_LESTE = -34;

const FERNANDO_DE_NORONHA = '2605459';

type Ponto = readonly [number, number];
type Anel = readonly Ponto[];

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

interface Area {
  readonly codigo: string;
  readonly aneis: readonly Anel[];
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
  const { features } = await baixar<Malha>(
    `v4/malhas/${area}?formato=${formato}&qualidade=${qualidade}&intrarregiao=${divisao}`,
  );
  return features.map(({ properties, geometry }) => ({
    codigo: properties.codarea,
    aneis: geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat(),
  }));
}

function limites(aneis: readonly Anel[]) {
  const xs = aneis.flatMap((anel) => anel.map(([x]) => x));
  const ys = aneis.flatMap((anel) => anel.map(([, y]) => y));
  const menor = (valores: number[]) => valores.reduce((a, b) => Math.min(a, b));
  const maior = (valores: number[]) => valores.reduce((a, b) => Math.max(a, b));
  return { x0: menor(xs), y0: menor(ys), x1: maior(xs), y1: maior(ys) };
}

/** Projeção policônica, a dos mapas do Brasil feitos pelo IBGE, com o meridiano central no meio da área. */
function projetar(areas: readonly Area[]): Area[] {
  const { x0, x1 } = limites(areas.flatMap(({ aneis }) => aneis));
  const radianos = Math.PI / 180;
  const meridiano = (x0 + x1) / 2;
  return areas.map(({ codigo, aneis }) => ({
    codigo,
    aneis: aneis.map((anel) =>
      anel.map(([longitude, latitude]): Ponto => {
        const lambda = (longitude - meridiano) * radianos;
        const phi = latitude * radianos;
        if (Math.abs(phi) < 1e-9) {
          return [lambda, 0];
        }
        const angulo = lambda * Math.sin(phi);
        return [Math.sin(angulo) / Math.tan(phi), -phi - (1 - Math.cos(angulo)) / Math.tan(phi)];
      }),
    ),
  }));
}

/** Leva as áreas para o quadro do SVG. Quem define o tamanho são só as áreas de `referencia`. */
function enquadrar(areas: readonly Area[], referencia: readonly Area[] = areas) {
  const { x0, y0, x1, y1 } = limites(referencia.flatMap(({ aneis }) => aneis));
  const escala = LADO / Math.max(x1 - x0, y1 - y0);
  return {
    largura: Math.round((x1 - x0) * escala),
    altura: Math.round((y1 - y0) * escala),
    areas: areas.map(({ codigo, aneis }) => ({
      codigo,
      aneis: aneis.map((anel) =>
        anel.map(([x, y]): Ponto => [Math.round((x - x0) * escala), Math.round((y - y0) * escala)]),
      ),
    })),
  };
}

/** Escreve os anéis no atributo `d`, com distâncias relativas e sem os pontos que o arredondamento uniu. */
function desenhar(codigo: string, aneis: readonly Anel[]): string {
  const partes = aneis.map((anel) => {
    const pontos = anel.filter(
      ([x, y], i) => i === 0 || x !== anel[i - 1][0] || y !== anel[i - 1][1],
    );
    // O último ponto repete o primeiro: o `z` já fecha.
    pontos.pop();
    if (pontos.length < 3) {
      return '';
    }
    const [[x, y], ...resto] = pontos;
    const passos = resto.map(([a, b], i) => `${a - pontos[i][0]},${b - pontos[i][1]}`);
    return `M${x},${y}l${passos.join(' ')}z`;
  });
  const desenho = partes.join('');
  if (!desenho) {
    throw new Error(`A área ${codigo} sumiu no arredondamento.`);
  }
  return desenho;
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

async function salvar(nome: string, atributos: string, linhas: readonly string[]): Promise<void> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${atributos}>\n${linhas.join('\n')}\n</svg>\n`;
  await writeFile(join(PASTA, `${nome}.svg`), svg);
  console.log(`Gerado: ${nome}.svg (${Math.round(svg.length / 1024)} kB)`);
}

const municipios = await baixar<Municipio[]>('v1/localidades/municipios?view=nivelado');
if (municipios.some((item) => /["&<]/.test(item['municipio-nome'] + item['UF-nome']))) {
  throw new Error('Há um nome com caractere especial de XML, que a ferramenta não sabe ler.');
}
const estados = [...new Map(municipios.map((item) => [item['UF-id'], item])).values()];
await mkdir(PASTA, { recursive: true });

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
