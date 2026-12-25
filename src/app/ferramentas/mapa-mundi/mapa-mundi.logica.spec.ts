import {
  agruparPorContinente,
  coordenadasDoPonto,
  lerMapa,
  marcar,
  VIEW_BOX_PLANO,
} from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

describe('lógica do Mapa-múndi', () => {
  it('lê os 250 lugares da API, todos com desenho, nome em português e em ordem', () => {
    const formas = lerMapa(mapa);
    expect(formas).toHaveLength(250);
    expect(new Set(formas.map(({ codigo }) => codigo)).size).toBe(250);
    expect(formas.filter(({ codigo, nome }) => codigo === nome)).toEqual([]);
    expect(formas[0].nome).toBe('Afeganistão');
    expect(formas.find(({ codigo }) => codigo === 'BR')?.nome).toBe('Brasil');
  });

  it('separa os países pelos continentes da API', () => {
    const grupos = agruparPorContinente(lerMapa(mapa));
    const total = Object.fromEntries(grupos.map((g) => [g.nome, g.formas.length]));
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

  it('marca com um ponto só os lugares pequenos demais para se ver', () => {
    const lugares = new Map(lerMapa(mapa).map((lugar) => [lugar.codigo, lugar]));
    const coordenadas = (codigo: string) => {
      const ponto = marcar(lugares.get(codigo)!);
      return ponto && coordenadasDoPonto(ponto);
    };
    expect(coordenadas('SG')?.latitude).toBeCloseTo(1.35, 1);
    expect(coordenadas('SG')?.longitude).toBeCloseTo(103.8, 1);
    expect(coordenadas('VA')?.latitude).toBeCloseTo(41.9, 1);
    expect(coordenadas('VA')?.longitude).toBeCloseTo(12.45, 1);
    // A oeste do antimeridiano do mapa, o lugar dá a volta e aparece à direita.
    expect(marcar(lugares.get('WS')!)?.x).toBeGreaterThan(40_000);
    for (const codigo of ['BR', 'AQ', 'PT', 'JM', 'FJ']) {
      expect(coordenadas(codigo), codigo).toBeUndefined();
    }
  });

  it('usa no mapa plano a mesma área do SVG', () => {
    expect(mapa).toContain(`viewBox="${VIEW_BOX_PLANO}"`);
  });
});
