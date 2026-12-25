import { type Coordenada, lerPais, type MapaDoPais } from './contornos';
import { aneisVisiveis, desenharPais, enquadrarArea } from './desenho-do-pais';

/** Quadrado de um grau, com o canto sudoeste neste ponto. */
function quadrado(latitude: number, longitude: number, lado = 1): Coordenada[] {
  return [
    [latitude, longitude],
    [latitude + lado, longitude],
    [latitude + lado, longitude + lado],
    [latitude, longitude + lado],
  ];
}

const area = (codigo: string, quadro: number, ...aneis: Coordenada[][]) => ({
  codigo,
  nome: `Área ${codigo}`,
  tipo: 'Estado',
  quadro,
  aneis,
});

/** Pontos de um atributo `d` absoluto. */
const lerPontos = (desenho: string) =>
  [...desenho.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

describe('desenho do país', () => {
  it('lê o arquivo do país, com e sem limites', () => {
    const mapa = lerPais(
      '100000 -10 30 5 45\nB\tBuenos Aires\tProvíncia\t2\t_p~iF~ps|U _p~iF~ps|U\n',
    );
    expect(mapa).toEqual({
      limites: [[-10, 30, 5, 45]],
      areas: [
        {
          codigo: 'B',
          nome: 'Buenos Aires',
          tipo: 'Província',
          quadro: 2,
          aneis: [[[38.5, -120.2]], [[38.5, -120.2]]],
        },
      ],
    });
    expect(lerPais('100000\nSG\t\t\t\t_p~iF~ps|U')).toMatchObject({
      limites: [],
      areas: [{ codigo: 'SG', nome: '', quadro: 0 }],
    });
  });

  it('desenha com o norte para cima, sem sair do quadro e com a área proporcional', () => {
    const { viewBox, formas, quadro } = desenharPais(
      {
        limites: [],
        areas: [area('N', 0, quadrado(60, 10, 3)), area('S', 0, quadrado(40, 10, 3))],
      },
      'País',
    );
    const [, , largura, altura] = viewBox.split(' ').map(Number);
    expect(altura).toBe(10_000);
    expect(quadro).toBeNull();
    const [norte, sul] = formas.map(({ desenho }) => lerPontos(desenho));
    for (const [x, y] of [...norte, ...sul]) {
      expect(x >= 0 && x <= largura && y >= 0 && y <= altura).toBe(true);
    }
    expect(Math.max(...norte.map(([, y]) => y))).toBeLessThan(Math.min(...sul.map(([, y]) => y)));
    // A mesma largura em graus, a 60°, é bem menor que a 40°.
    const larguraDe = (pontos: number[][]) =>
      Math.max(...pontos.map(([x]) => x)) - Math.min(...pontos.map(([x]) => x));
    expect(larguraDe(norte) / larguraDe(sul)).toBeCloseTo(
      Math.cos((60 * Math.PI) / 180) / Math.cos((40 * Math.PI) / 180),
      1,
    );
  });

  it('põe a área distante em um quadro abaixo do mapa', () => {
    const mapa: MapaDoPais = {
      limites: [],
      areas: [area('A', 0, quadrado(40, -8, 3)), area('B', 1, quadrado(32, -17))],
    };
    const { viewBox, quadro, formas } = desenharPais(mapa, 'País');
    expect(quadro).toMatch(/^M[\d.]+,10400h[\d.]+v2200h-[\d.]+z$/);
    expect(Number(viewBox.split(' ')[3])).toBe(12_600);
    expect(Math.min(...lerPontos(formas[1].desenho).map(([, y]) => y))).toBeGreaterThan(10_400);
  });

  it('esconde a ilha fora dos limites e marca a área pequena demais', () => {
    const cidade = area('C', 0, quadrado(0, 0, 0.01));
    const costa = area('A', 0, quadrado(0, 0, 10), quadrado(0, -80));
    const mapa: MapaDoPais = { limites: [[-1, -1, 11, 11]], areas: [costa, cidade] };
    expect(aneisVisiveis(mapa, costa)).toHaveLength(1);
    expect(enquadrarArea(mapa, costa)).toEqual([
      [0, 0],
      [10, 10],
    ]);
    const { formas, pontos } = desenharPais(mapa, 'País');
    expect(formas[0].desenho.match(/M/g)).toHaveLength(1);
    expect([...pontos.keys()]).toEqual(['C']);
  });

  it('no arquipélago espalhado, a ilha pequena vira um círculo, e as vizinhas dela não o repetem', () => {
    const ilhas = [quadrado(0, 0, 0.01), quadrado(0, 0.02, 0.01), quadrado(20, 20, 0.01)];
    const abrir = (...aneis: Coordenada[][]) =>
      desenharPais({ limites: [], areas: [area('A', 0, ...aneis)] }, 'País');
    const desenhar = (...aneis: Coordenada[][]) => abrir(...aneis).formas[0].desenho;
    // Com folga para os círculos da borda.
    expect(abrir(...ilhas).viewBox).toMatch(/^-120 -120 /);
    expect(desenhar(...ilhas).match(/M[^M]+a60,60[^M]+Z/g)).toHaveLength(2);
    // Com uma ilha grande, as pequenas ficam como são.
    expect(desenhar(...ilhas, quadrado(5, 5, 5))).not.toContain('a60,60');
  });

  it('desenha a Antártida com o polo no centro, sem a borda que só fecha a área', () => {
    const volta = [-180, -90, 0, 90, 180].map((x): Coordenada => [-70, x]);
    const mapa = { limites: [], areas: [area('AQ', 0, [...volta, [-90, 180], [-90, -180]])] };
    const { viewBox, formas } = desenharPais(mapa, 'Antártida');
    expect(viewBox).toBe('0 0 10000 10000');
    expect(lerPontos(formas[0].desenho)).toEqual([
      [5000, 10000],
      [0, 5000],
      [5000, 0],
      [10000, 5000],
      [5000, 10000],
    ]);
  });

  it('usa o nome do país na área sem divisões', () => {
    const mapa: MapaDoPais = {
      limites: [],
      areas: [{ codigo: 'SG', nome: '', tipo: '', quadro: 0, aneis: [quadrado(1, 103)] }],
    };
    expect(desenharPais(mapa, 'Singapura').formas[0].nome).toBe('Singapura');
  });
});
