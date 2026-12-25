import type { Coordenada } from './contornos';

/** Cantos sudoeste e nordeste. */
export type Limites = [Coordenada, Coordenada];

export interface AreaNasRuas {
  readonly codigo: string;
  readonly nome: string;
  readonly aneis: readonly Coordenada[][];
}

function limitar(pontos: readonly Coordenada[]): Limites {
  const latitudes = pontos.map(([latitude]) => latitude);
  const longitudes = pontos.map(([, longitude]) => longitude);
  return [
    [Math.min(...latitudes), Math.min(...longitudes)],
    [Math.max(...latitudes), Math.max(...longitudes)],
  ];
}

/**
 * O que mostrar ao abrir: a maior parte de cada área. Com todas as partes, Vitória apareceria minúscula, porque a ilha
 * da Trindade fica a mais de mil quilômetros.
 */
export function enquadrar(areas: readonly AreaNasRuas[]): Limites | null {
  const maiores = areas
    .map(({ aneis }) =>
      aneis
        .map(limitar)
        .reduce<Limites | null>((a, b) => (a && tamanho(a) >= tamanho(b) ? a : b), null),
    )
    .filter((limites) => limites !== null);
  return maiores.length ? limitar(maiores.flat()) : null;
}

function tamanho([[sul, oeste], [norte, leste]]: Limites): number {
  return (norte - sul) * (leste - oeste);
}
