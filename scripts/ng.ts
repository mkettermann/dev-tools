/**
 * Executa o Angular CLI com a chave da API MasterKey, lida da variável de ambiente `MASTERKEY` ou do `.env`.
 * A chave vai para o JavaScript publicado e pode ser lida por qualquer visitante: use só uma chave com o
 * escopo `geografico.ler`.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');

function lerDoEnv(): string {
  try {
    const texto = readFileSync(join(RAIZ, '.env'), 'utf8');
    return /^\s*MASTERKEY\s*[=:]\s*(.*)$/m.exec(texto)?.[1] ?? '';
  } catch {
    return '';
  }
}

const chave = (process.env['MASTERKEY'] || lerDoEnv()).trim().replace(/^(["'])(.*)\1$/, '$2');
if (chave && !/^mk_[\w-]+$/.test(chave)) {
  // Não mostra o valor: a saída do build é pública no GitHub Actions.
  console.error('A variável MASTERKEY não tem o formato de uma chave da API (mk_...).');
  process.exit(1);
}
if (!chave) {
  const aviso = 'Sem a variável MASTERKEY, o Mapa-múndi não consegue consultar os países.';
  console.warn(process.env['GITHUB_ACTIONS'] ? `::warning::${aviso}` : aviso);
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
