/**
 * Pós-build do GitHub Pages: insere a CSP e gera um HTML por ferramenta, o 404.html, o manifesto e o
 * service worker.
 * O Node executa este arquivo direto, removendo os tipos.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { API_MASTERKEY, CATALOGO, RUAS_OSM, SITE, tituloDaPagina } from '../src/app/catalogo.ts';
import { gerarManifesto, gerarServiceWorker } from './gerar-pwa.ts';

const PASTA = join(import.meta.dirname, '../dist/dev-tools/browser');

const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; " +
  `img-src 'self' data: ${RUAS_OSM}; connect-src 'self' ${API_MASTERKEY}; ` +
  "manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'none'";

interface Pagina {
  arquivo: string;
  titulo: string;
  descricao: string;
  /** Sem URL, a página fica fora dos buscadores. */
  url?: string;
}

function escapar(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/** Falha o build se o `index.html` mudar de formato, em vez de publicar uma página sem CSP ou sem título. */
function substituir(html: string, trecho: RegExp, novo: string): string {
  if (html.match(new RegExp(trecho, 'g'))?.length !== 1) {
    throw new Error(`Esperava exatamente uma ocorrência de ${trecho} no index.html`);
  }
  return html.replace(trecho, () => novo);
}

function montar(base: string, { titulo, descricao, url }: Pagina): string {
  const metas = [
    `<title>${escapar(titulo)}</title>`,
    `<meta name="description" content="${escapar(descricao)}">`,
    ...(url
      ? [
          `<link rel="canonical" href="${escapar(url)}">`,
          `<meta property="og:type" content="website">`,
          `<meta property="og:locale" content="pt_BR">`,
          `<meta property="og:site_name" content="${escapar(SITE.nome)}">`,
          `<meta property="og:title" content="${escapar(titulo)}">`,
          `<meta property="og:description" content="${escapar(descricao)}">`,
          `<meta property="og:url" content="${escapar(url)}">`,
        ]
      : [`<meta name="robots" content="noindex">`]),
  ];
  return substituir(base, /<title>[^<]*<\/title>/, metas.join('\n  '));
}

const original = await readFile(join(PASTA, 'index.html'), 'utf8');
if (original.includes('Content-Security-Policy')) {
  throw new Error('O index.html já foi processado. Rode o build de novo antes deste script.');
}
if (/<script(?![^>]*\ssrc=)|\son\w+=/i.test(original)) {
  throw new Error('O index.html tem script inline, que a CSP bloquearia.');
}

const base = substituir(
  original,
  /<meta charset="utf-8"\s*\/?>/,
  `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${CSP}">\n  <link rel="manifest" href="manifest.webmanifest">`,
);

const paginas: Pagina[] = [
  { arquivo: 'index.html', titulo: SITE.nome, descricao: SITE.descricao, url: SITE.url },
  {
    arquivo: '404.html',
    titulo: tituloDaPagina('Página não encontrada'),
    descricao: SITE.descricao,
  },
  ...CATALOGO.map((ferramenta) => ({
    arquivo: `${ferramenta.slug}/index.html`,
    titulo: tituloDaPagina(ferramenta.titulo),
    descricao: ferramenta.descricao,
    url: SITE.url + ferramenta.slug,
  })),
];

for (const pagina of paginas) {
  const destino = join(PASTA, pagina.arquivo);
  await mkdir(join(destino, '..'), { recursive: true });
  await writeFile(destino, montar(base, pagina));
  console.log(`Gerado: ${pagina.arquivo}`);
}

await gerarManifesto(PASTA);
await gerarServiceWorker(PASTA);
