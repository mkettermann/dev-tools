import {
  desenharGrade,
  interpolar,
  montarTerritorios,
  normalizar,
  projetar,
  projetarPonto,
} from './globo.logica';
import { lerMapa } from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

describe('lógica do globo', () => {
  const territorios = montarTerritorios(lerMapa(mapa));
  const centroDe = (codigo: string) => territorios.find((t) => t.codigo === codigo)!.centro;
  const formas = (latitude: number, longitude: number) =>
    new Map(
      projetar(territorios, { latitude, longitude }).flatMap((grupo) =>
        grupo.formas.map(({ codigo, desenho }) => [codigo, desenho] as const),
      ),
    );

  it('acha o centro da maior parte de cada país', () => {
    expect(territorios).toHaveLength(250);
    const perto = (codigo: string, latitude: number, longitude: number) => {
      expect(Math.abs(centroDe(codigo).latitude - latitude)).toBeLessThan(8);
      expect(Math.abs(centroDe(codigo).longitude - longitude)).toBeLessThan(8);
    };
    perto('BR', -12, -53);
    perto('FR', 47, 2);
    perto('AU', -26, 134);
    perto('JP', 36, 138);
    // As partes separadas pelo antimeridiano estão unidas.
    perto('RU', 62, 97);
    perto('FJ', -18, 178);
    expect(centroDe('AQ').latitude).toBeLessThan(-75);
  });

  it('não leva para a esfera o corte do mapa plano na Antártida', () => {
    const [antartida] = territorios.find(({ codigo }) => codigo === 'AQ')!.aneis;
    // O litoral mais ao sul fica perto de 86 graus. Além dele, só haveria a linha até o polo.
    expect(Math.min(...antartida.map(([, y]) => y))).toBeGreaterThan(
      Math.sin((-88 * Math.PI) / 180),
    );
  });

  it('desenha só o lado da frente, dentro da esfera', () => {
    const brasil = formas(-12, -53);
    expect(brasil.size).toBe(250);
    expect(brasil.get('BR')).toMatch(/^M/);
    expect(brasil.get('JP')).toBe('');
    expect(formas(36, 138).get('BR')).toBe('');
    for (const desenho of brasil.values()) {
      for (const [, x, y] of desenho.matchAll(/([\d.]+),([\d.]+)/g)) {
        expect(Math.hypot(Number(x) - 500, Number(y) - 500)).toBeLessThan(498.2);
      }
    }
  });

  it('em qualquer giro, um país cortado pelo horizonte não atravessa a esfera', () => {
    let maior = 0;
    for (let latitude = -90; latitude <= 90; latitude += 30) {
      for (let longitude = -180; longitude < 180; longitude += 15) {
        for (const desenho of formas(latitude, longitude).values()) {
          for (const anel of desenho.split('Z').filter(Boolean)) {
            const pontos = anel
              .slice(1)
              .split('L')
              .map((par) => par.split(',').map(Number));
            pontos.forEach(([x, y], i) => {
              const [a, b] = pontos[(i + 1) % pontos.length];
              maior = Math.max(maior, Math.hypot(a - x, b - y));
            });
          }
        }
      }
    }
    expect(maior).toBeLessThan(100);
  });

  it('põe o ponto no centro quando ele está de frente e o esconde atrás', () => {
    const lugar = { latitude: 1.3, longitude: 103.8 };
    expect(projetarPonto(lugar, lugar)?.x).toBeCloseTo(500);
    expect(projetarPonto(lugar, lugar)?.y).toBeCloseTo(500);
    expect(projetarPonto(lugar, { latitude: -1.3, longitude: -76.2 })).toBeNull();
    // Norte para cima e leste para a direita.
    const origem = { latitude: 0, longitude: 0 };
    expect(projetarPonto({ latitude: 30, longitude: 0 }, origem)!.y).toBeLessThan(500);
    expect(projetarPonto({ latitude: 0, longitude: 30 }, origem)!.x).toBeGreaterThan(500);
  });

  it('gira pelo lado mais curto e não passa dos polos', () => {
    const meio = interpolar(
      { latitude: 0, longitude: 170 },
      { latitude: 20, longitude: -170 },
      0.5,
    );
    expect(meio.latitude).toBe(10);
    expect(Math.abs(meio.longitude)).toBe(180);
    expect(normalizar({ latitude: 120, longitude: 190 })).toEqual({
      latitude: 90,
      longitude: -170,
    });
    expect(desenharGrade({ latitude: 0, longitude: 0 })).toMatch(/^M/);
  });
});
