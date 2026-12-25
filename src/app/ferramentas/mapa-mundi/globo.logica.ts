import type { GrupoDeFormas } from '../../compartilhado/mapa';
import { coordenadasDoPonto, type Coordenadas, type Lugar } from './mapa-mundi.logica';

/** Ponto na esfera de raio 1: x para a direita, y para cima e z para quem olha. */
export type Vetor = readonly [x: number, y: number, z: number];

/** País com os contornos já na esfera, para só girar a cada quadro. */
export interface Territorio {
  readonly codigo: string;
  readonly nome: string;
  readonly continente: string;
  readonly aneis: readonly (readonly Vetor[])[];
  readonly centro: Coordenadas;
}

export const VIEW_BOX = '0 0 1000 1000';
const MEIO = 500;
/** Um pouco menor que a metade, para o contorno não ser cortado na borda. */
const RAIO = 498;
const RADIANOS = Math.PI / 180;
/** Maior trecho reto, em unidades do SVG plano (cerca de 2 graus). Acima disso, a reta destoaria da curva da esfera. */
const PASSO = 5;

export function paraVetor({ latitude, longitude }: Coordenadas): Vetor {
  const raio = Math.cos(latitude * RADIANOS);
  return [
    raio * Math.sin(longitude * RADIANOS),
    Math.sin(latitude * RADIANOS),
    raio * Math.cos(longitude * RADIANOS),
  ];
}

/** Gira a esfera até `centro` ficar de frente. */
export function criarGiro(centro: Coordenadas): (vetor: Vetor) => Vetor {
  const senoLon = Math.sin(centro.longitude * RADIANOS);
  const cossenoLon = Math.cos(centro.longitude * RADIANOS);
  const senoLat = Math.sin(centro.latitude * RADIANOS);
  const cossenoLat = Math.cos(centro.latitude * RADIANOS);
  return ([x, y, z]) => {
    const frente = cossenoLon * z + senoLon * x;
    return [
      cossenoLon * x - senoLon * z,
      cossenoLat * y - senoLat * frente,
      senoLat * y + cossenoLat * frente,
    ];
  };
}

function naTela(x: number, y: number): string {
  return `${Math.round((MEIO + RAIO * x) * 10) / 10},${Math.round((MEIO - RAIO * y) * 10) / 10}`;
}

/** Lê um desenho do SVG plano, que só usa `M`, `l` e `Z`. */
function lerAneis(desenho: string): { x: number; y: number }[][] {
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

function area(anel: readonly { x: number; y: number }[]): number {
  const soma = anel.reduce((total, { x, y }, i) => {
    const proximo = anel[(i + 1) % anel.length];
    return total + x * proximo.y - proximo.x * y;
  }, 0);
  return Math.abs(soma / 2);
}

function paraEsfera(anel: readonly { x: number; y: number }[]): Vetor[] {
  return anel.flatMap(({ x, y }, i) => {
    const proximo = anel[(i + 1) % anel.length];
    const [dx, dy] = [proximo.x - x, proximo.y - y];
    const partes = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / PASSO));
    return Array.from({ length: partes }, (_, parte) =>
      paraVetor(coordenadasDoPonto(x + (dx * parte) / partes, y + (dy * parte) / partes)),
    );
  });
}

/** O centro é o da maior parte do país: o da França fica na Europa, e não no meio do Atlântico. */
function centralizar(anel: readonly Vetor[]): Coordenadas {
  const [x, y, z] = anel.reduce(([a, b, c], [d, e, f]) => [a + d, b + e, c + f] as const, [
    0, 0, 0,
  ] as Vetor);
  return {
    latitude: Math.atan2(y, Math.hypot(x, z)) / RADIANOS,
    longitude: Math.atan2(x, z) / RADIANOS,
  };
}

export function montarTerritorios(lugares: readonly Lugar[]): Territorio[] {
  return lugares.flatMap(({ codigo, nome, continente, desenho }) => {
    if (!desenho) {
      return [];
    }
    const planos = lerAneis(desenho).sort((a, b) => area(b) - area(a));
    const aneis = planos.map(paraEsfera);
    return [{ codigo, nome, continente, aneis, centro: centralizar(aneis[0]) }];
  });
}

/**
 * Desenho do anel visto de frente. Os pontos do lado de trás vão para a borda da esfera, na mesma direção, e assim o país
 * termina na curva do horizonte. Vazio quando o anel está todo atrás.
 */
export function projetarAnel(anel: readonly Vetor[], girar: (vetor: Vetor) => Vetor): string {
  let visivel = false;
  let anterior = '';
  const pontos: string[] = [];
  for (const vetor of anel) {
    const [x, y, z] = girar(vetor);
    visivel ||= z > 0;
    const borda = z > 0 ? 1 : Math.hypot(x, y) || 1;
    const ponto = naTela(x / borda, y / borda);
    if (ponto !== anterior) {
      pontos.push(ponto);
      anterior = ponto;
    }
  }
  return visivel ? `M${pontos.join('L')}Z` : '';
}

/** Um país do lado de trás continua na lista, sem desenho. */
export function projetar(territorios: readonly Territorio[], centro: Coordenadas): GrupoDeFormas[] {
  const girar = criarGiro(centro);
  const grupos = new Map<string, { codigo: string; nome: string; desenho: string }[]>();
  for (const { codigo, nome, continente, aneis } of territorios) {
    const formas = grupos.get(continente) ?? [];
    formas.push({ codigo, nome, desenho: aneis.map((anel) => projetarAnel(anel, girar)).join('') });
    grupos.set(continente, formas);
  }
  return [...grupos].map(([nome, formas]) => ({ nome, formas }));
}

/** Lugar na tela, ou `null` do lado de trás. */
export function projetarPonto(
  lugar: Coordenadas,
  centro: Coordenadas,
): { x: number; y: number } | null {
  const [x, y, z] = criarGiro(centro)(paraVetor(lugar));
  return z > 0 ? { x: MEIO + RAIO * x, y: MEIO - RAIO * y } : null;
}

const LINHAS: readonly (readonly Vetor[])[] = [
  // Meridianos, de polo a polo.
  ...Array.from({ length: 12 }, (_, i) =>
    Array.from({ length: 37 }, (_, j) =>
      paraVetor({ latitude: j * 5 - 90, longitude: i * 30 - 180 }),
    ),
  ),
  // Paralelos.
  ...[-60, -30, 0, 30, 60].map((latitude) =>
    Array.from({ length: 73 }, (_, j) => paraVetor({ latitude, longitude: j * 5 - 180 })),
  ),
];

/** Meridianos e paralelos a cada 30 graus, só do lado da frente. */
export function desenharGrade(centro: Coordenadas): string {
  const girar = criarGiro(centro);
  return LINHAS.map((linha) => {
    let desenho = '';
    let comando = 'M';
    for (const vetor of linha) {
      const [x, y, z] = girar(vetor);
      if (z > 0) {
        desenho += comando + naTela(x, y);
        comando = 'L';
      } else {
        comando = 'M';
      }
    }
    return desenho;
  }).join('');
}

/** Mantém os polos no eixo vertical e a longitude entre -180 e 180. */
export function normalizar({ latitude, longitude }: Coordenadas): Coordenadas {
  return {
    latitude: Math.max(-90, Math.min(90, latitude)),
    longitude: ((((longitude + 180) % 360) + 360) % 360) - 180,
  };
}

/** Posição entre dois centros, com `parte` de 0 a 1, pelo lado mais curto. */
export function interpolar(de: Coordenadas, para: Coordenadas, parte: number): Coordenadas {
  const giro = normalizar({ latitude: 0, longitude: para.longitude - de.longitude }).longitude;
  return normalizar({
    latitude: de.latitude + (para.latitude - de.latitude) * parte,
    longitude: de.longitude + giro * parte,
  });
}
