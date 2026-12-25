/** Projeta e desenha um país a partir das coordenadas. Só importa tipos, porque os testes de `scripts/` leem este arquivo no Node. */
import type { Forma } from '../../compartilhado/mapa';
import type { AreaDoPais, Coordenada, MapaDoPais } from './contornos';
import type { Limites } from './ruas.logica';

export interface DesenhoDoPais {
  readonly viewBox: string;
  /** Molduras das áreas desenhadas fora do lugar real, em um só atributo `d`. */
  readonly quadro: string | null;
  readonly formas: readonly Forma[];
  /** Centro das áreas pequenas demais para se ver, pelo código. */
  readonly pontos: ReadonlyMap<string, { readonly x: number; readonly y: number }>;
}

type Ponto = readonly [x: number, y: number];

interface Projetada {
  readonly area: AreaDoPais;
  readonly aneis: readonly (readonly Ponto[])[];
}

/** Maior lado do mapa, sem os quadros. */
const LADO = 10_000;
const ALTURA_DO_QUADRO = 2200;
const MARGEM = 150;
const DISTANCIA = 400;
/** Abaixo disso, a área escolhida ganha um ponto. */
const LADO_PEQUENO = 100;

/** Retângulo que contém os pontos: menor e maior valor de cada eixo. */
function medir(aneis: readonly (readonly Ponto[])[]) {
  let [a0, b0, a1, b1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const anel of aneis) {
    for (const [a, b] of anel) {
      a0 = Math.min(a0, a);
      b0 = Math.min(b0, b);
      a1 = Math.max(a1, a);
      b1 = Math.max(b1, b);
    }
  }
  return { a0, b0, a1, b1 };
}

/** Anéis que o mapa mostra: sem as ilhas distantes, que ficam fora dos limites do arquivo. */
export function aneisVisiveis({ limites }: MapaDoPais, area: AreaDoPais): Coordenada[][] {
  if (!limites.length) {
    return area.aneis;
  }
  return area.aneis.filter((anel) =>
    limites.some(([oeste, sul, leste, norte]) =>
      anel.some(([y, x]) => x >= oeste && x <= leste && y >= sul && y <= norte),
    ),
  );
}

/** Cantos sudoeste e nordeste do que o mapa mostra da área, para enquadrar as ruas. */
export function enquadrarArea(mapa: MapaDoPais, area: AreaDoPais): Limites {
  const { a0, b0, a1, b1 } = medir(aneisVisiveis(mapa, area));
  return [
    [a0, b0],
    [a1, b1],
  ];
}

/** Projeção azimutal equivalente de Lambert, com o centro no meio das áreas. Serve para qualquer latitude e tamanho. */
function projetar(mapa: MapaDoPais, areas: readonly AreaDoPais[]): Projetada[] {
  const visiveis = areas.map((area) => ({ area, aneis: aneisVisiveis(mapa, area) }));
  const { a0, b0, a1, b1 } = medir(visiveis.flatMap(({ aneis }) => aneis));
  const radianos = Math.PI / 180;
  // Quem dá a volta ao mundo está em um polo, como a Antártida.
  const noPolo = b1 - b0 > 300;
  const phi0 = noPolo ? Math.sign(a0) * (Math.PI / 2) : ((a0 + a1) / 2) * radianos;
  const lambda0 = noPolo ? 0 : ((b0 + b1) / 2) * radianos;
  const [seno0, cosseno0] = [Math.sin(phi0), Math.cos(phi0)];
  return visiveis.map(({ area, aneis }) => ({
    area,
    aneis: aneis.map((anel) =>
      anel.map(([latitude, longitude]): Ponto => {
        const phi = latitude * radianos;
        const lambda = longitude * radianos - lambda0;
        const [seno, cosseno] = [Math.sin(phi), Math.cos(phi)];
        const k = Math.sqrt(2 / (1 + seno0 * seno + cosseno0 * cosseno * Math.cos(lambda)));
        return [
          k * cosseno * Math.sin(lambda),
          -k * (cosseno0 * seno - seno0 * cosseno * Math.cos(lambda)),
        ];
      }),
    ),
  }));
}

/** Leva as áreas para um retângulo e devolve o tamanho que elas ocupam nele. */
function encaixar(projetadas: readonly Projetada[], largura: number, altura: number) {
  const { a0, b0, a1, b1 } = medir(projetadas.flatMap(({ aneis }) => aneis));
  const escala = Math.min(largura / (a1 - a0), altura / (b1 - b0));
  return {
    largura: (a1 - a0) * escala,
    altura: (b1 - b0) * escala,
    areas: (x: number, y: number): Projetada[] =>
      projetadas.map(({ area, aneis }) => ({
        area,
        aneis: aneis.map((anel) =>
          anel.map(([a, b]): Ponto => [x + (a - a0) * escala, y + (b - b0) * escala]),
        ),
      })),
  };
}

export function desenharPais(mapa: MapaDoPais, nomeDoPais: string): DesenhoDoPais {
  const principal = encaixar(
    projetar(
      mapa,
      mapa.areas.filter(({ quadro }) => !quadro),
    ),
    LADO,
    LADO,
  );
  const numeros = [...new Set(mapa.areas.map(({ quadro }) => quadro))].filter(Boolean).sort();
  const quadros = numeros.map((numero) =>
    encaixar(
      projetar(
        mapa,
        mapa.areas.filter(({ quadro }) => quadro === numero),
      ),
      3 * ALTURA_DO_QUADRO,
      ALTURA_DO_QUADRO - 2 * MARGEM,
    ),
  );

  // Os quadros ficam em uma linha abaixo do mapa, que pode ser mais estreito que eles.
  const larguras = quadros.map(({ largura }) =>
    Math.max(largura + 2 * MARGEM, ALTURA_DO_QUADRO / 2),
  );
  const linha = larguras.reduce((soma, largura) => soma + largura + DISTANCIA, -DISTANCIA);
  const largura = Math.max(principal.largura, linha);
  const altura = principal.altura + (quadros.length ? DISTANCIA + ALTURA_DO_QUADRO : 0);
  const topo = principal.altura + DISTANCIA;
  let x = (largura - linha) / 2;
  const molduras: string[] = [];
  const nosQuadros = quadros.flatMap((quadro, i) => {
    const areas = quadro.areas(
      x + (larguras[i] - quadro.largura) / 2,
      topo + (ALTURA_DO_QUADRO - quadro.altura) / 2,
    );
    molduras.push(
      `M${numero(x)},${numero(topo)}h${numero(larguras[i])}v${ALTURA_DO_QUADRO}h${-numero(larguras[i])}z`,
    );
    x += larguras[i] + DISTANCIA;
    return areas;
  });
  const projetadas = [...principal.areas((largura - principal.largura) / 2, 0), ...nosQuadros];

  const pontos = new Map<string, { x: number; y: number }>();
  for (const { area, aneis } of projetadas) {
    const { a0, b0, a1, b1 } = medir(aneis);
    if (Math.max(a1 - a0, b1 - b0) < LADO_PEQUENO) {
      pontos.set(area.codigo, { x: (a0 + a1) / 2, y: (b0 + b1) / 2 });
    }
  }
  return {
    viewBox: `0 0 ${Math.ceil(largura)} ${Math.ceil(altura)}`,
    quadro: molduras.join('') || null,
    formas: projetadas.map(({ area, aneis }) => ({
      codigo: area.codigo,
      nome: area.nome || nomeDoPais,
      desenho: aneis
        .map((anel) => `M${anel.map((ponto) => ponto.map(numero)).join('L')}Z`)
        .join(''),
    })),
    pontos,
  };
}

/** Uma casa decimal basta para a tela, e nenhuma ilha some no arredondamento. */
function numero(valor: number): number {
  return Math.round(valor * 10) / 10;
}
