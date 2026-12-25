import type { Forma, GrupoDeFormas } from '../../compartilhado/mapa';
import { nomeDoPais } from '../../compartilhado/paises';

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
