/** Testa a política de cache do service worker com `caches` e `fetch` simulados. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, test } from 'node:test';
import { runInNewContext } from 'node:vm';

const CODIGO = readFileSync(join(import.meta.dirname, '../src/service-worker/sw.js'), 'utf8');
const RAIZ = 'https://example.com/dev-tools/';
const CONFIG = {
  versao: '2',
  arquivos: { 'index.html': 'sha256-a', 'jwt/index.html': 'sha256-b', '404.html': 'sha256-c' },
  paginas: { '': 'index.html', jwt: 'jwt/index.html' },
};

let caches: Map<string, Map<string, Response>>;
let rede: (url: string) => Response;
let pedidos: { url: string; opcoes?: RequestInit }[];
let ativacoes: number;
let ouvintes: Record<string, (evento: unknown) => void>;

beforeEach(() => {
  caches = new Map();
  rede = (url) => new Response(`rede:${url}`);
  pedidos = [];
  ativacoes = 0;
  ouvintes = {};
  runInNewContext(CODIGO, {
    CONFIG,
    URL,
    Response,
    Uint8Array,
    btoa,
    crypto,
    fetch: async (alvo: string | { url: string }, opcoes?: RequestInit) => {
      const url = typeof alvo === 'string' ? alvo : alvo.url;
      pedidos.push({ url, opcoes });
      return rede(url);
    },
    caches: {
      keys: async () => [...caches.keys()],
      delete: async (nome: string) => caches.delete(nome),
      open: async (nome: string) => {
        const itens = caches.get(nome) ?? new Map<string, Response>();
        caches.set(nome, itens);
        return {
          put: async (url: string, resposta: Response) => void itens.set(url, resposta),
          match: async (url: string) => itens.get(url)?.clone(),
        };
      },
    },
    self: {
      registration: { scope: RAIZ },
      clients: { claim: async () => undefined },
      skipWaiting: async () => void ativacoes++,
      addEventListener: (tipo: string, ouvinte: (evento: unknown) => void) => {
        ouvintes[tipo] = ouvinte;
      },
    },
  });
});

async function disparar(tipo: string, dados: object = {}): Promise<void> {
  let espera: Promise<unknown> | undefined;
  ouvintes[tipo]({ ...dados, waitUntil: (promessa: Promise<unknown>) => (espera = promessa) });
  await espera;
}

/** Devolve `undefined` quando o service worker deixa o pedido com o navegador. */
async function pedir(url: string, mode = 'navigate', method = 'GET') {
  let resposta: Promise<Response> | undefined;
  ouvintes['fetch']({
    request: { url: new URL(url, RAIZ).href, mode, method },
    respondWith: (promessa: Promise<Response>) => (resposta = promessa),
  });
  return resposta;
}

function semInternet(): void {
  rede = () => {
    throw new TypeError('Failed to fetch');
  };
}

test('a instalação guarda só os arquivos listados e confere o hash de cada um', async () => {
  await disparar('install');
  assert.deepEqual(
    [...caches.get('dev-tools:app:2')!.keys()],
    Object.keys(CONFIG.arquivos).map((caminho) => RAIZ + caminho),
  );
  assert.deepEqual(
    pedidos.map(({ opcoes }) => [opcoes?.integrity, opcoes?.cache]),
    Object.values(CONFIG.arquivos).map((hash) => [hash, 'no-cache']),
  );
  assert.equal(ativacoes, 0, 'a versão nova espera a página pedir');
});

test('a instalação copia do cache anterior só o arquivo com o mesmo hash', async () => {
  const hashDe = (texto: string) => `sha256-${createHash('sha256').update(texto).digest('base64')}`;
  const original = CONFIG.arquivos['index.html'];
  CONFIG.arquivos['index.html'] = hashDe('igual');
  try {
    caches.set(
      'dev-tools:app:1',
      new Map([
        [`${RAIZ}index.html`, new Response('igual')],
        [`${RAIZ}404.html`, new Response('mudou')],
      ]),
    );
    caches.set('outro-site', new Map([[`${RAIZ}jwt/index.html`, new Response('de outro site')]]));
    await disparar('install');
  } finally {
    CONFIG.arquivos['index.html'] = original;
  }
  assert.deepEqual(
    pedidos.map(({ url }) => url),
    [`${RAIZ}jwt/index.html`, `${RAIZ}404.html`],
  );
  assert.equal(await (await pedir(''))?.text(), 'igual');
  assert.equal(caches.get('dev-tools:app:2')!.size, 3);
  assert.equal(caches.get('dev-tools:app:1')!.size, 2, 'a versão atual continua inteira');
});

test('uma instalação incompleta é descartada sem afetar a versão atual', async () => {
  caches.set('dev-tools:app:1', new Map());
  rede = (url) => new Response('', { status: url.endsWith('404.html') ? 500 : 200 });
  await assert.rejects(disparar('install'));
  assert.deepEqual([...caches.keys()], ['dev-tools:app:1']);
});

test('a ativação apaga só as versões antigas deste site', async () => {
  for (const nome of ['dev-tools:app:1', 'dev-tools:app:2', 'outro-site']) {
    caches.set(nome, new Map());
  }
  await disparar('activate');
  assert.deepEqual([...caches.keys()], ['dev-tools:app:2', 'outro-site']);
});

test('sem internet, as páginas conhecidas abrem com ou sem barra e parâmetros', async () => {
  await disparar('install');
  semInternet();
  for (const [url, arquivo] of [
    ['', 'index.html'],
    ['?origem=teste', 'index.html'],
    ['jwt', 'jwt/index.html'],
    ['jwt/', 'jwt/index.html'],
  ]) {
    assert.equal(await (await pedir(url))?.text(), `rede:${RAIZ}${arquivo}`);
  }
});

test('um endereço desconhecido usa a rede e, sem internet, mostra a página não encontrada', async () => {
  await disparar('install');
  assert.equal(await (await pedir('nova'))?.text(), `rede:${RAIZ}nova`);
  semInternet();
  const resposta = await pedir('nova');
  assert.equal(resposta?.status, 404);
  assert.equal(await resposta?.text(), `rede:${RAIZ}404.html`);
});

test('nada além dos arquivos listados é guardado', async () => {
  await disparar('install');
  await pedir('nova?texto=digitado');
  assert.equal(caches.get('dev-tools:app:2')!.size, 3);
});

test('se o navegador apagou o cache, a rede responde', async () => {
  assert.equal(await (await pedir('jwt'))?.text(), `rede:${RAIZ}jwt`);
});

test('pedidos de fora do site, de outro método ou fora da lista ficam com o navegador', async () => {
  assert.equal(await pedir('https://example.org/index.html', 'no-cors'), undefined);
  assert.equal(await pedir('https://example.com/outro/index.html'), undefined);
  assert.equal(await pedir('index.html', 'cors', 'POST'), undefined);
  assert.equal(await pedir('media/outro.woff2', 'cors'), undefined);
});

test('só a mensagem combinada ativa a versão nova', async () => {
  await disparar('message', { data: 'outra' });
  assert.equal(ativacoes, 0);
  await disparar('message', { data: 'ativar' });
  assert.equal(ativacoes, 1);
});
