import type { IGloboRegiao, IMapaRegiao } from '@masterkeymaterial/ui/mapa';
import { nomeDoPais } from '../../compartilhado/paises';

export interface Lugar extends IMapaRegiao {
  /** O continente, igual ao da API. Fica no SVG para ser destacado sem consultar a rede. */
  readonly grupo: string;
}

/** No SVG plano. */
interface Ponto {
  readonly x: number;
  readonly y: number;
}

/** Em graus. */
interface Coordenadas {
  readonly latitude: number;
  readonly longitude: number;
}

/** Lê o SVG do projeto e ordena pelo nome, que vem do navegador e não depende da API. */
export function lerMapa(svg: string): Lugar[] {
  return [...svg.matchAll(/<g data-continente="([^"]+)">(.*?)<\/g>/gs)]
    .flatMap(([, grupo, trecho]) =>
      [...trecho.matchAll(/<path data-code="([A-Z]{2})" d="([^"]+)"/g)].map(
        ([, codigo, desenho]) => ({ codigo, grupo, desenho, nome: nomeDoPais(codigo) }),
      ),
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** O desenho só tem `M`, `l` e `Z`. */
function lerAneis(desenho: string): Ponto[][] {
  return [...desenho.matchAll(/M([^Z]+)Z/g)].map(([, anel]) => {
    let x = 0;
    let y = 0;
    return anel.split('l').map((par) => {
      const [dx, dy] = par.split(',').map(Number);
      x += dx;
      y += dy;
      return { x, y };
    });
  });
}

/** Área visível do SVG. A Antártida passa da borda de baixo, para não ocupar metade do mapa. */
export const VIEW_BOX_PLANO = '-45000 -29000 90000 56000';
const BORDA_DE_BAIXO = 27_000;

/** Corta na borda de baixo o que passa dela: o `ui-mapa` desenha também fora do `viewBox`. */
export function cortarNaBorda(lugar: Lugar): Lugar {
  const aneis = lerAneis(lugar.desenho);
  if (aneis.every((anel) => anel.every(({ y }) => y <= BORDA_DE_BAIXO))) {
    return lugar;
  }
  const desenho = aneis
    .map((anel) => `M${anel.map(({ x, y }) => `${x},${Math.min(y, BORDA_DE_BAIXO)}`).join('L')}Z`)
    .join('');
  return { ...lugar, desenho };
}

/** Recupera do SVG plano a latitude e a longitude, para o `ui-globo`. */
export function levarParaEsfera({ codigo, nome, grupo, desenho }: Lugar): IGloboRegiao {
  return {
    codigo,
    nome,
    grupo,
    aneis: lerAneis(desenho).map((anel) =>
      anel
        // Na esfera, o corte não existe: do trecho sobre ele, ficam só as pontas do litoral.
        .filter(
          (ponto, i) =>
            !(noCorte(ponto) && noCorte(anel.at(i - 1)!) && noCorte(anel[(i + 1) % anel.length])),
        )
        .map((ponto): [number, number] => {
          const { latitude, longitude } = coordenadasDoPonto(ponto);
          return [longitude, latitude];
        }),
    ),
  };
}

/** Nas bordas do SVG plano: os lados e o polo sul, que só a Antártida alcança e que nele é uma linha inteira. */
function noCorte(ponto: Ponto): boolean {
  return Math.abs(ponto.x) >= LARGURA / 2 - 1 || coordenadasDoPonto(ponto).latitude < -89.9;
}

/** Largura do SVG, que dá a volta ao mundo com x = 0 no meridiano central. */
const LARGURA = 90_000;
/** Em graus. */
const MERIDIANO = 11.5;

/** Latitude e longitude de um ponto do SVG, que está na projeção de Miller, com o equador em y = 0. */
function coordenadasDoPonto({ x, y }: Ponto): Coordenadas {
  const graus = 180 / Math.PI;
  const raio = LARGURA / (2 * Math.PI);
  return {
    latitude: ((Math.atan(Math.exp(-y / (1.25 * raio))) - Math.PI / 4) / 0.4) * graus,
    longitude: (x / LARGURA) * 360 + MERIDIANO,
  };
}
