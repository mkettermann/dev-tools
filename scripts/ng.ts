/**
 * Executa o Angular CLI com a chave da API MasterKey: `MK-DEV-TOOLS-TEST` no `npm start` e `MASTERKEY` no build.
 * A chave vai para o JavaScript publicado e pode ser lida por qualquer visitante: use só uma chave com os
 * escopos `geografico.ler` e `diagnostico.ler`.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { lerChave, temFormatoDeChave } from './chave.ts';

const RAIZ = join(import.meta.dirname, '..');
const NO_GITHUB = Boolean(process.env['GITHUB_ACTIONS']);

const nome = process.argv[2] === 'serve' ? 'MK-DEV-TOOLS-TEST' : 'MASTERKEY';
let chave = lerChave(nome);
if (chave && !temFormatoDeChave(chave)) {
  // Não mostra o valor: a saída do build é pública no GitHub Actions.
  const aviso = `A variável ${nome} não tem o formato de uma chave da API (mk_...).`;
  if (NO_GITHUB) {
    console.error(aviso);
    process.exit(1);
  }
  // No computador, a chave de produção pode ser só um texto de exemplo.
  console.warn(aviso);
  chave = '';
}
if (!chave) {
  const aviso = `Sem a chave ${nome}, os mapas e o Caminho da URL não conseguem consultar a API.`;
  console.warn(NO_GITHUB ? `::warning::${aviso}` : aviso);
}

const { status } = spawnSync(
  process.execPath,
  [
    join(RAIZ, 'node_modules/@angular/cli/bin/ng.js'),
    ...process.argv.slice(2),
    '--define',
    `MASTERKEY_CHAVE=${JSON.stringify(chave)}`,
  ],
  { cwd: RAIZ, stdio: 'inherit' },
);
process.exit(status ?? 1);
