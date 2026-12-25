/** Gera o manifesto e o service worker, com a lista e o hash dos arquivos que funcionam sem internet. */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CATALOGO, SITE } from '../src/app/catalogo.ts';

const RAIZ = join(import.meta.dirname, '..');

/**
 * O site só usa ícones do Bootstrap Icons (`bi`). As fontes do Font Awesome (`fa`) vêm junto com o CSS da biblioteca.
 * Os contornos somam quase 5 MB e só servem sobre as ruas, que dependem da internet.
 */
const FORA_DO_CACHE = /^(media\/fa-|contornos\/)/;

/** Os caminhos são relativos ao manifesto, que fica na raiz do site. */
const MANIFESTO = {
  id: './',
  name: SITE.nome,
  short_name: SITE.nome,
  description: SITE.descricao,
  lang: 'pt-BR',
  start_url: './',
  scope: './',
  display: 'standalone',
  theme_color: '#5940bf',
  background_color: '#1f262e',
  icons: [
    { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
    {
      src: 'icones/icone-mascara-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};

export async function gerarManifesto(pasta: string): Promise<void> {
  await writeFile(join(pasta, 'manifest.webmanifest'), JSON.stringify(MANIFESTO, null, 2));
  console.log('Gerado: manifest.webmanifest');
}

/** Roda por último: o hash precisa ser o do arquivo final, já com a CSP. */
export async function gerarServiceWorker(pasta: string): Promise<void> {
  const itens = await readdir(pasta, { recursive: true, withFileTypes: true });
  const caminhos = itens
    .filter((item) => item.isFile())
    .map((item) =>
      join(item.parentPath, item.name)
        .slice(pasta.length + 1)
        .replaceAll('\\', '/'),
    )
    .filter((caminho) => caminho !== 'sw.js' && !FORA_DO_CACHE.test(caminho))
    .sort();

  const arquivos: Record<string, string> = {};
  for (const caminho of caminhos) {
    const conteudo = await readFile(join(pasta, caminho));
    arquivos[caminho] = `sha256-${createHash('sha256').update(conteudo).digest('base64')}`;
  }

  const paginas: Record<string, string> = { '': 'index.html' };
  for (const { slug } of CATALOGO) {
    paginas[slug] = `${slug}/index.html`;
  }
  for (const pagina of [...Object.values(paginas), '404.html']) {
    if (!(pagina in arquivos)) {
      throw new Error(`Página fora do cache do service worker: ${pagina}`);
    }
  }

  const codigo = await readFile(join(RAIZ, 'src/service-worker/sw.js'), 'utf8');
  const { version } = JSON.parse(await readFile(join(RAIZ, 'package.json'), 'utf8'));
  // Inclui o código: dois service workers diferentes nunca podem dividir o mesmo cache.
  const hash = createHash('sha256')
    .update(JSON.stringify({ arquivos, paginas, codigo }))
    .digest('hex')
    .slice(0, 12);
  const config = { versao: `${version}-${hash}`, arquivos, paginas };
  await writeFile(join(pasta, 'sw.js'), `const CONFIG = ${JSON.stringify(config)};\n${codigo}`);
  console.log(`Gerado: sw.js (${config.versao}, ${caminhos.length} arquivos)`);
}
