/** Partes comuns dos scripts que geram os mapas da ferramenta Mapa do país. */
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');
export const PASTA_DOS_MAPAS = join(RAIZ, 'src/app/ferramentas/mapa-pais/mapas');
export const PASTA_DOS_CONTORNOS = join(RAIZ, 'public/contornos');

/** Maior lado do desenho. As coordenadas são inteiras, para o arquivo ficar pequeno. */
const LADO = 10_000;

export type Ponto = readonly [number, number];
export type Anel = readonly Ponto[];

export interface Area {
  readonly codigo: string;
  readonly aneis: readonly Anel[];
}

export function limites(aneis: readonly Anel[]) {
  const xs = aneis.flatMap((anel) => anel.map(([x]) => x));
  const ys = aneis.flatMap((anel) => anel.map(([, y]) => y));
  const menor = (valores: number[]) => valores.reduce((a, b) => Math.min(a, b));
  const maior = (valores: number[]) => valores.reduce((a, b) => Math.max(a, b));
  return { x0: menor(xs), y0: menor(ys), x1: maior(xs), y1: maior(ys) };
}

/** Projeção policônica, a dos mapas do Brasil feitos pelo IBGE, com o meridiano central no meio da área. */
export function projetar(areas: readonly Area[]): Area[] {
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
export function enquadrar(areas: readonly Area[], referencia: readonly Area[] = areas) {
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
export function desenhar(codigo: string, aneis: readonly Anel[]): string {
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

export async function salvar(
  nome: string,
  atributos: string,
  linhas: readonly string[],
): Promise<void> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${atributos}>\n${linhas.join('\n')}\n</svg>\n`;
  await writeFile(join(PASTA_DOS_MAPAS, `${nome}.svg`), svg);
  console.log(`Gerado: ${nome}.svg (${Math.round(svg.length / 1024)} kB)`);
}

/** Compacta um número como no Encoded Polyline: 5 bits por caractere, e o sinal no bit mais baixo. */
function compactar(numero: number): string {
  let resto = numero < 0 ? ~(numero << 1) : numero << 1;
  let texto = '';
  while (resto >= 32) {
    texto += String.fromCharCode((32 | (resto & 31)) + 63);
    resto >>= 5;
  }
  return texto + String.fromCharCode(resto + 63);
}

/** Escreve um anel em latitude e longitude. O último ponto repete o primeiro e fica de fora: quem desenha já fecha. */
export function compactarAnel(anel: Anel, escala: number): string {
  let anterior: Ponto = [0, 0];
  return anel
    .slice(0, -1)
    .map(([longitude, latitude]) => {
      const ponto: Ponto = [Math.round(longitude * escala), Math.round(latitude * escala)];
      const passo = compactar(ponto[1] - anterior[1]) + compactar(ponto[0] - anterior[0]);
      anterior = ponto;
      return passo;
    })
    .join('');
}

/**
 * Grava os contornos reais, em latitude e longitude, que o Leaflet desenha sobre as ruas. A primeira linha traz a escala
 * e as outras, o código e os anéis de cada área. Quem lê é `lerContornos`, em `contornos.ts`.
 */
export async function salvarContornos(
  nome: string,
  escala: number,
  areas: readonly Area[],
): Promise<void> {
  const linhas = areas.map(({ codigo, aneis }) =>
    [codigo, ...aneis.map((anel) => compactarAnel(anel, escala))].join(' '),
  );
  const texto = [escala, ...linhas].join('\n') + '\n';
  await writeFile(join(PASTA_DOS_CONTORNOS, `${nome}.txt`), texto);
  console.log(`Gerado: contornos/${nome}.txt (${Math.round(texto.length / 1024)} kB)`);
}
