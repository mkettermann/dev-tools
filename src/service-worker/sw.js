/**
 * Service worker do site: deixa o DEV MK Tools instalável e funcionando sem internet.
 *
 * O build (`scripts/gerar-pwa.ts`) copia este arquivo para a raiz do site, com a constante `CONFIG` no começo:
 * - `versao`: muda sempre que qualquer arquivo publicado muda, inclusive este;
 * - `arquivos`: caminho e hash SHA-256 de cada arquivo guardado;
 * - `paginas`: caminho na URL e o HTML correspondente.
 *
 * Política de cache:
 * - Só entram no cache os arquivos do próprio site listados no build. Nenhuma outra resposta é guardada.
 * - Cada versão tem o seu cache, completo desde a instalação. O arquivo que não mudou é copiado do cache anterior, depois
 *   de conferir o hash, e os outros são baixados. Se um falhar ou não bater com o hash, a instalação é descartada e a versão
 *   atual continua valendo.
 * - Os arquivos listados vêm do cache. O que não está na lista segue para a rede, sem ser guardado.
 * - A versão nova assume quando a página pede, depois de a pessoa escolher Atualizar, e as abas recarregam em seguida.
 */
/* global CONFIG */

// O domínio é dividido com outros sites do GitHub Pages: só mexemos nos caches com este prefixo.
const PREFIXO = 'dev-tools:app:';
const CACHE = PREFIXO + CONFIG.versao;
const RAIZ = new URL(self.registration.scope);

const enderecoDe = (caminho) => new URL(caminho, RAIZ).href;

async function calcularHash(resposta) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await resposta.arrayBuffer()));
  return `sha256-${btoa(String.fromCharCode(...bytes))}`;
}

/** O mesmo arquivo em uma versão anterior, se o conteúdo ainda for o desta. */
async function reaproveitar(anteriores, caminho, integrity) {
  for (const cache of anteriores) {
    const guardada = await cache.match(enderecoDe(caminho), { ignoreVary: true });
    if (guardada && (await calcularHash(guardada.clone())) === integrity) {
      return guardada;
    }
  }
  return undefined;
}

async function instalar() {
  const nomes = await caches.keys();
  const anteriores = await Promise.all(
    nomes
      .filter((nome) => nome.startsWith(PREFIXO) && nome !== CACHE)
      .map((nome) => caches.open(nome)),
  );
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(
      Object.entries(CONFIG.arquivos).map(async ([caminho, integrity]) => {
        const guardada = await reaproveitar(anteriores, caminho, integrity);
        if (guardada) {
          await cache.put(enderecoDe(caminho), guardada);
          return;
        }
        // `no-cache` confere com o servidor: o GitHub Pages deixa o navegador reutilizar arquivos por 10 minutos.
        const resposta = await fetch(enderecoDe(caminho), {
          integrity,
          cache: 'no-cache',
          credentials: 'omit',
        });
        if (!resposta.ok) {
          throw new Error(`Falha ao baixar ${caminho}: ${resposta.status}`);
        }
        await cache.put(enderecoDe(caminho), resposta);
      }),
    );
  } catch (erro) {
    await caches.delete(CACHE);
    throw erro;
  }
}

async function ativar() {
  const nomes = await caches.keys();
  await Promise.all(
    nomes
      .filter((nome) => nome.startsWith(PREFIXO) && nome !== CACHE)
      .map((nome) => caches.delete(nome)),
  );
  await self.clients.claim();
}

async function buscarNoCache(caminho) {
  const cache = await caches.open(CACHE);
  return cache.match(enderecoDe(caminho), { ignoreVary: true });
}

/** O navegador pode apagar o cache por falta de espaço: nesse caso, a rede responde. */
async function cachePrimeiro(caminho, pedido) {
  return (await buscarNoCache(caminho)) ?? fetch(pedido);
}

/** Endereço desconhecido pode ser uma ferramenta publicada depois desta versão: a rede tem prioridade. */
async function redePrimeiro(pedido) {
  try {
    return await fetch(pedido);
  } catch (erro) {
    const pagina = await buscarNoCache('404.html');
    if (!pagina) {
      throw erro;
    }
    return new Response(pagina.body, { status: 404, headers: pagina.headers });
  }
}

self.addEventListener('install', (evento) => evento.waitUntil(instalar()));

self.addEventListener('activate', (evento) => evento.waitUntil(ativar()));

self.addEventListener('message', (evento) => {
  if (evento.data === 'ativar') {
    evento.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  const url = new URL(pedido.url);
  if (
    pedido.method !== 'GET' ||
    url.origin !== RAIZ.origin ||
    !url.pathname.startsWith(RAIZ.pathname)
  ) {
    return;
  }

  const caminho = url.pathname.slice(RAIZ.pathname.length);
  if (Object.hasOwn(CONFIG.arquivos, caminho)) {
    evento.respondWith(cachePrimeiro(caminho, pedido));
  } else if (pedido.mode === 'navigate') {
    const slug = caminho.replace(/\/$/, '');
    evento.respondWith(
      Object.hasOwn(CONFIG.paginas, slug)
        ? cachePrimeiro(CONFIG.paginas[slug], pedido)
        : redePrimeiro(pedido),
    );
  }
});
