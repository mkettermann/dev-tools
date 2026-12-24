/**
 * Fonte única do menu, da página inicial, dos títulos e das páginas geradas no build.
 * Só dados: não importe Angular aqui, porque `scripts/gerar-paginas.ts` lê este arquivo direto no Node.
 */
export interface Ferramenta {
  /** Caminho na URL. Depois de publicado não muda. */
  readonly slug: string;
  readonly titulo: string;
  /** Uma frase; aparece no cartão, na página e na `description` do HTML. */
  readonly descricao: string;
  /** Nome de um ícone do `ui-icon`. */
  readonly icone: string;
  readonly categoria: string;
  readonly palavrasChave: readonly string[];
}

export const SITE = {
  nome: 'DEV MK Tools',
  url: 'https://mkettermann.github.io/dev-tools/',
  changelog: 'https://github.com/mkettermann/dev-tools/blob/master/CHANGELOG.md',
  descricao:
    'Pequenas ferramentas para desenvolvedores que rodam só no navegador: nada do que você digita é enviado ou salvo.',
} as const;

export const CATALOGO: readonly Ferramenta[] = [
  {
    slug: 'jwt',
    titulo: 'Decodificador de JWT',
    descricao: 'Mostra o que há dentro de um token JWT e confere a validade e a assinatura.',
    icone: 'key',
    categoria: 'Infraestrutura',
    palavrasChave: [
      'token',
      'jws',
      'jwe',
      'bearer',
      'claims',
      'autenticação',
      'oauth',
      'decodificar',
      'assinatura',
    ],
  },
];

export function tituloDaPagina(titulo: string): string {
  return `${titulo} | ${SITE.nome}`;
}

export function ferramentaPorSlug(slug: string): Ferramenta {
  const ferramenta = CATALOGO.find((item) => item.slug === slug);
  if (!ferramenta) {
    throw new Error(`Ferramenta fora do catálogo: ${slug}`);
  }
  return ferramenta;
}

/** Agrupa por categoria, na ordem em que cada uma aparece na lista. */
export function agruparPorCategoria(
  ferramentas: readonly Ferramenta[],
): { categoria: string; ferramentas: Ferramenta[] }[] {
  const grupos = new Map<string, Ferramenta[]>();
  for (const ferramenta of ferramentas) {
    grupos.set(ferramenta.categoria, [...(grupos.get(ferramenta.categoria) ?? []), ferramenta]);
  }
  return [...grupos].map(([categoria, itens]) => ({ categoria, ferramentas: itens }));
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Busca por nome e palavras-chave, sem diferenciar acentos nem maiúsculas. Todos os termos precisam aparecer. */
export function buscarFerramentas(
  ferramentas: readonly Ferramenta[],
  busca: string,
): readonly Ferramenta[] {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  return ferramentas.filter((ferramenta) => {
    const alvo = normalizar(
      [ferramenta.titulo, ferramenta.slug, ...ferramenta.palavrasChave].join(' '),
    );
    return termos.every((termo) => alvo.includes(termo));
  });
}
