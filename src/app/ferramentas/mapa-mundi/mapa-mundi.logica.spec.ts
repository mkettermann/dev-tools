import { cortarNaBorda, lerMapa, levarParaEsfera, VIEW_BOX_PLANO } from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

describe('lógica do Mapa-múndi', () => {
  const lugares = lerMapa(mapa);
  const lugar = (codigo: string) => lugares.find((l) => l.codigo === codigo)!;

  it('lê os 250 lugares da API, todos com desenho, nome em português e em ordem', () => {
    expect(lugares).toHaveLength(250);
    expect(new Set(lugares.map(({ codigo }) => codigo)).size).toBe(250);
    expect(lugares.filter(({ codigo, nome }) => codigo === nome)).toEqual([]);
    expect(lugares[0].nome).toBe('Afeganistão');
    expect(lugar('BR').nome).toBe('Brasil');
  });

  it('separa os países pelos continentes da API', () => {
    const total: Record<string, number> = {};
    lugares.forEach(({ grupo }) => (total[grupo] = (total[grupo] ?? 0) + 1));
    expect(total).toEqual({
      África: 59,
      América: 55,
      Antártida: 4,
      Ásia: 50,
      Europa: 53,
      Oceania: 29,
    });
  });

  it('mantém o SVG só com o desenho, sem textos, marcadores nem cores', () => {
    expect(mapa).not.toMatch(/<(text|circle)|fill|stroke|style/);
  });

  it('usa no mapa plano a mesma área do SVG, e nada passa da borda de baixo', () => {
    expect(mapa).toContain(`viewBox="${VIEW_BOX_PLANO}"`);
    const cortados = lugares.map(cortarNaBorda);
    expect(cortados.filter((l, i) => l !== lugares[i]).map(({ codigo }) => codigo)).toEqual(['AQ']);
    const { desenho } = cortados.find(({ codigo }) => codigo === 'AQ')!;
    const alturas = [...desenho.matchAll(/,(-?\d+)/g)].map(([, y]) => Number(y));
    expect(Math.max(...alturas)).toBe(27_000);
  });

  it('leva cada lugar para a latitude e a longitude certas', () => {
    const perto = (codigo: string, latitude: number, longitude: number) => {
      const pontos = levarParaEsfera(lugar(codigo)).aneis.flat();
      const media = (eixo: 0 | 1) => pontos.reduce((t, p) => t + p[eixo], 0) / pontos.length;
      expect(Math.abs(media(1) - latitude), codigo).toBeLessThan(1);
      expect(Math.abs(((media(0) - longitude + 540) % 360) - 180), codigo).toBeLessThan(1);
    };
    perto('SG', 1.35, 103.8);
    perto('VA', 41.9, 12.45);
    perto('LS', -29.5, 28.3);
    // A oeste do antimeridiano do mapa, o lugar dá a volta.
    perto('WS', -13.8, -172.1);
    for (const { codigo, aneis } of lugares.map(levarParaEsfera)) {
      expect(aneis.length, codigo).toBeGreaterThan(0);
      for (const [longitude, latitude] of aneis.flat()) {
        expect(Math.abs(longitude) < 200 && Math.abs(latitude) <= 90, codigo).toBe(true);
      }
    }
  });

  it('não leva para a esfera o corte do mapa plano na Antártida', () => {
    // O litoral mais ao sul fica perto de 86 graus. Além dele, só haveria a linha até o polo.
    const latitudes = levarParaEsfera(lugar('AQ'))
      .aneis.flat()
      .map(([, latitude]) => latitude);
    expect(Math.min(...latitudes)).toBeGreaterThan(-88);
  });
});
