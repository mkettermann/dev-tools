/** Grava os arquivos de `public/mapas/`. Quem lê é `lerDivisoes`, em `divisoes.ts`, da ferramenta Mapa do país. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type Area, compactarAnel } from './desenho.ts';

export const PASTA_DOS_PAISES = join(import.meta.dirname, '../public/mapas');

export interface AreaDoArquivo extends Area {
  /** Vazio no país sem divisões, que tem uma área só, com o código dele. */
  readonly nome: string;
  readonly tipo: string;
  /** Número do quadro, a partir de 1, ou zero, se a área fica no lugar real. */
  readonly quadro: number;
}

/**
 * A primeira linha traz a escala e, se houver, os limites do que o mapa mostra. As outras trazem o código, o nome, o tipo, o
 * quadro e os anéis de cada área, separados por tabulação.
 */
export async function salvarMapa(
  pais: string,
  tolerancia: number,
  areas: readonly AreaDoArquivo[],
  limites: readonly (readonly number[])[] = [],
): Promise<void> {
  // Três casas decimais são cerca de 110 metros, e quatro, 11 metros. Mônaco precisa de cinco.
  const escala = tolerancia >= 300 ? 1000 : tolerancia >= 10 ? 10_000 : 100_000;
  const linhas = areas.map(({ codigo, nome, tipo, quadro, aneis }) => {
    const textos = aneis.map((anel) => compactarAnel(anel, escala));
    return [codigo, nome, tipo, quadro || '', textos.join(' ')].join('\t');
  });
  const texto = [[escala, ...limites.flat()].join(' '), ...linhas].join('\n') + '\n';
  await mkdir(PASTA_DOS_PAISES, { recursive: true });
  await writeFile(join(PASTA_DOS_PAISES, `${pais.toLowerCase()}.txt`), texto);
  console.log(
    `Gerado: ${pais.toLowerCase()}.txt (${areas.length} áreas, ${(texto.length / 1024).toFixed(1)} kB)`,
  );
}
