/** Um ícone usado e não registrado em `src/app/icones.ts` não aparece no site, e só o console de desenvolvimento avisa. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CATALOGO } from '../src/app/catalogo.ts';

const APP = join(import.meta.dirname, '../src/app');
const ler = (caminho: string) => readFileSync(join(APP, caminho), 'utf8');

test('os ícones registrados são exatamente os usados', () => {
  const usados = new Set<string>(CATALOGO.map(({ icone }) => icone));
  for (const caminho of readdirSync(APP, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(ts|html)$/.test(caminho) || /\.spec\.ts$|icones\.ts$|catalogo\.ts$/.test(caminho)) {
      continue;
    }
    const codigo = ler(caminho);
    for (const [, nome] of codigo.matchAll(/(?:iconeNome|<ui-icon name)="([a-z0-9-]+)"/g)) {
      usados.add(nome);
    }
    // Escolhido por condição, como `fixada ? 'pin-angle-fill' : 'pin-angle'`, ou em um objeto, como `icone: 'map'`.
    for (const [, condicao] of codigo.matchAll(/\[iconeNome\]="[^"?]*\?([^"]+)"/g)) {
      for (const [, nome] of condicao.matchAll(/'([a-z0-9-]+)'/g)) {
        usados.add(nome);
      }
    }
    for (const [, nome] of codigo.matchAll(/icone: '([a-z0-9-]+)'/g)) {
      usados.add(nome);
    }
  }
  const lista = /ICONES = \[(.*?)\]/s.exec(ler('icones.ts'))![1];
  const registrados = [...lista.matchAll(/icone(\w+)/g)].map(([, nome]) => nome);
  const paraVariavel = (nome: string) =>
    nome.replace(/(^|-)([a-z0-9])/g, (_, __, letra: string) => letra.toUpperCase());
  assert.deepEqual(registrados.sort(), [...usados].map(paraVariavel).sort());
});
