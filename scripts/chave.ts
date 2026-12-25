/** Lê a chave da API MasterKey da variável de ambiente `MASTERKEY` ou do `.env`. Nunca mostre o valor. */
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

export const chave = (process.env['MASTERKEY'] || lerDoEnv())
  .trim()
  .replace(/^(["'])(.*)\1$/, '$2');
