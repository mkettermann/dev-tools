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
  /** Nome de um ícone do `ui-icon`, registrado em `icones.ts`. */
  readonly icone: string;
  readonly categoria: string;
  readonly palavrasChave: readonly string[];
  /** Ano e mês da última mudança na ferramenta, como `2026-12`. Aparece na página dela. */
  readonly atualizadaEm?: string;
}

export const SITE = {
  nome: 'DEV MK Tools',
  url: 'https://mkettermann.github.io/dev-tools/',
  changelog: 'https://github.com/mkettermann/dev-tools/blob/master/CHANGELOG.md',
  descricao: 'Pequenas ferramentas para desenvolvedores, direto no navegador.',
} as const;

/** Única API externa. A CSP do build libera conexões só para este endereço e para o próprio site. */
export const API_MASTERKEY = 'https://www.mk.app.br';

/** Servidor das imagens de ruas do Mapa do país. A CSP só libera imagens dele. */
export const RUAS_OSM = 'https://tile.openstreetmap.org';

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
  {
    slug: 'caminho-url',
    titulo: 'Caminho da URL',
    descricao:
      'Mostra para onde o DNS aponta e o que há no caminho até o servidor, como Akamai e Sensedia.',
    icone: 'diagram-3',
    categoria: 'Infraestrutura',
    palavrasChave: [
      'dns',
      'cname',
      'ip',
      'akamai',
      'sensedia',
      'cdn',
      'gateway',
      'curl',
      'nslookup',
      'traceroute',
      'cabeçalhos',
      'certificado',
      'redirecionamento',
      'http',
      'diagnóstico',
    ],
    atualizadaEm: '2026-12',
  },
  {
    slug: 'base64',
    titulo: 'Conversor de Base64',
    descricao: 'Codifica um texto em Base64 e decodifica de volta, também na variante para URL.',
    icone: 'file-binary',
    categoria: 'Conversores',
    palavrasChave: [
      'base 64',
      'base64url',
      'codificar',
      'decodificar',
      'converter',
      'desconverter',
      'encode',
      'decode',
      'utf-8',
      'texto',
    ],
    atualizadaEm: '2026-12',
  },
  {
    slug: 'mapa-mundi',
    titulo: 'Mapa-múndi',
    descricao:
      'Mostra capital, população, idiomas, moeda, fusos e códigos do país escolhido no mapa.',
    icone: 'globe-americas',
    categoria: 'Consultas',
    palavrasChave: [
      'país',
      'mundo',
      'geografia',
      'iso 3166',
      'ddi',
      'locale',
      'idioma',
      'siscomex',
      'capital',
      'moeda',
      'fuso horário',
      'população',
      'globo',
      'esfera',
      '3d',
    ],
    atualizadaEm: '2026-12',
  },
  {
    slug: 'mapa-pais',
    titulo: 'Mapa do país',
    descricao: 'Vai do país até as ruas pelo mapa, com população, área e códigos de cada lugar.',
    icone: 'map',
    categoria: 'Consultas',
    palavrasChave: [
      'brasil',
      'países',
      'mundo',
      'província',
      'iso 3166-2',
      'ruas',
      'leaflet',
      'openstreetmap',
      'estado',
      'uf',
      'cidade',
      'município',
      'região',
      'ibge',
      'siafi',
      'ddd',
      'capital',
      'gentílico',
      'geografia',
    ],
    atualizadaEm: '2026-12',
  },
];

export function tituloDaPagina(titulo: string): string {
  return `${titulo} | ${SITE.nome}`;
}

/** `2026-12` vira "dezembro de 2026". */
export function mesPorExtenso(anoMes: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${anoMes}-01T00:00:00Z`));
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
