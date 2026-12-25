/** Confere os arquivos de `public/mapas/` que vão para o site. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { PAISES_COM_MAPA } from '../src/app/compartilhado/paises.ts';
import { lerPais } from '../src/app/ferramentas/mapa-pais/contornos.ts';
import { desenharPais } from '../src/app/ferramentas/mapa-pais/desenho-do-pais.ts';
import { PASTA_DOS_PAISES } from './mapa-do-pais.ts';

const mapas = readdirSync(PASTA_DOS_PAISES).map((arquivo) => ({
  pais: arquivo.slice(0, 2).toUpperCase(),
  mapa: lerPais(readFileSync(join(PASTA_DOS_PAISES, arquivo), 'utf8')),
}));

test('há um arquivo para cada país oferecido, menos o Brasil', () => {
  assert.deepEqual(
    mapas.map(({ pais }) => pais).sort(),
    PAISES_COM_MAPA.filter((pais) => pais !== 'BR').sort(),
  );
});

test('todas as áreas têm código único, nome, tipo e desenho', () => {
  for (const { pais, mapa } of mapas) {
    const { areas } = mapa;
    const semDivisoes = areas.length === 1 && areas[0].codigo === pais;
    assert.equal(new Set(areas.map(({ codigo }) => codigo)).size, areas.length, pais);
    assert.equal(new Set(areas.map(({ nome }) => nome)).size, areas.length, pais);
    for (const { codigo, nome, tipo } of semDivisoes ? [] : areas) {
      assert.match(codigo, /^[A-Z0-9]+(-[A-Z0-9]+)*$/, pais);
      assert.ok(nome && tipo, `${pais}-${codigo}`);
    }
    const { formas, viewBox } = desenharPais(mapa, pais);
    assert.match(viewBox, /^0 0 \d+ \d+$/, pais);
    for (const { codigo, desenho } of formas) {
      assert.match(desenho, /^M[-\d.,LMZ]+Z$/, `${pais}-${codigo}`);
    }
  }
});
