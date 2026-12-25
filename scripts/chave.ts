/** Lê as chaves da API MasterKey de variáveis de ambiente ou do `.env`. Nunca mostre o valor. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');

/** Cada chave só vale para um uso, e a API recusa a chave errada. */
export type NomeDaChave =
  /** Site publicado. No GitHub Actions, vem do Secret de mesmo nome. */
  | 'MASTERKEY'
  /** Navegador, em `http://localhost:4200`. */
  | 'MK-DEV-TOOLS-TEST'
  /** Servidor: os scripts deste computador. Nunca pode ir para o build. */
  | 'MK-DEV-TOOLS-TEST-DEV';

function lerDoEnv(nome: NomeDaChave): string {
  try {
    const texto = readFileSync(join(RAIZ, '.env'), 'utf8');
    return new RegExp(`^\\s*${nome}\\s*[=:]\\s*(.*)$`, 'm').exec(texto)?.[1] ?? '';
  } catch {
    return '';
  }
}

/** Vazia se a chave não foi cadastrada. */
export function lerChave(nome: NomeDaChave): string {
  return (process.env[nome] || lerDoEnv(nome)).trim().replace(/^(["'])(.*)\1$/, '$2');
}

export function temFormatoDeChave(chave: string): boolean {
  return /^mk_[\w-]+$/.test(chave);
}
