/**
 * Correções do Natural Earth para os mapas dos países, usadas por `gerar-mapas-do-mundo.ts`. Os códigos são os finais do
 * ISO 3166-2, e fazem parte da URL: depois de publicado, um código não muda.
 */

/** Campos da camada `admin_1_states_provinces` que as tabelas usam. */
export interface DivisaoOriginal {
  /** Único na fonte. */
  readonly adm1_code: string;
  readonly iso_a2: string;
  readonly iso_3166_2: string;
  readonly name: string | null;
  readonly name_pt: string | null;
  readonly type_en: string | null;
  readonly region: string | null;
  readonly geonunit: string;
}

/** Países com mapa das divisões. */
export const COM_DIVISOES = 'AR GB PT UA US'.split(' ');

/** Só o contorno: menores que 500 km², só com divisões menores que isso ou com uma divisão só. */
export const SEM_DIVISOES = 'SG'.split(' ');

/** Área que a fonte atribui a outro país, pelo `adm1_code`. */
export const PAIS_DA_AREA: Readonly<Record<string, string>> = {
  // Crimeia e Sevastopol.
  'RUS-283': 'UA',
  'RUS-5482': 'UA',
};

/** Divisões miúdas demais, unidas em uma maior: o código, o nome e o tipo de cada região. */
export const REGIOES: Readonly<
  Record<
    string,
    {
      readonly campo: 'region' | 'geonunit';
      readonly tipo: string;
      readonly regioes: Readonly<Record<string, readonly [codigo: string, nome: string]>>;
    }
  >
> = {
  GB: {
    campo: 'geonunit',
    tipo: 'País constituinte',
    regioes: {
      England: ['ENG', 'Inglaterra'],
      'Northern Ireland': ['NIR', 'Irlanda do Norte'],
      Scotland: ['SCT', 'Escócia'],
      Wales: ['WLS', 'País de Gales'],
    },
  },
};

/** Código trocado, repetido ou que falta na fonte, pelo `adm1_code`. */
export const CODIGOS: Readonly<Record<string, string>> = {};

/** Nome errado, repetido ou em outra grafia, pelo código final. Os outros vêm da fonte. */
export const NOMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  AR: {
    C: 'Cidade Autônoma de Buenos Aires',
    F: 'La Rioja',
    S: 'Santa Fé',
    X: 'Córdoba',
  },
  PT: { 30: 'Madeira' },
  UA: {
    '09': 'Luhansk',
    12: 'Dnipropetrovsk',
    18: 'Jitomir',
    21: 'Transcarpátia',
    30: 'Kiev (cidade)',
    32: 'Kiev (oblast)',
    35: 'Kirovohrad',
    40: 'Sebastopol',
    43: 'Crimeia',
    48: 'Mykolaiv',
    59: 'Sumy',
    68: 'Khmelnytskyi',
    71: 'Cherkasy',
    74: 'Chernihiv',
  },
  US: { DC: 'Distrito de Colúmbia', NJ: 'Nova Jersey', NY: 'Nova York' },
};

/** Tradução dos tipos da fonte. */
export const TIPOS: Readonly<Record<string, string>> = {
  'Autonomous region': 'Região autônoma',
  District: 'Distrito',
  'Federal District': 'Distrito federal',
  'National Territory': 'Território nacional',
  Province: 'Província',
  Region: 'Região',
  State: 'Estado',
};

/** Tipo diferente do da fonte. A chave `*` vale para o país inteiro. */
export const TIPOS_DO_PAIS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  AR: { C: 'Cidade autônoma', V: 'Província' },
  UA: {
    '*': 'Oblast',
    30: 'Cidade com estatuto especial',
    40: 'Cidade com estatuto especial',
    43: 'República autônoma',
  },
};

/** Países que atravessam a linha de 180°, e o lado para onde vai a parte que está do outro. */
export const ANTIMERIDIANO: Readonly<Record<string, 'leste' | 'oeste'>> = { US: 'oeste' };

/** Divisões distantes, desenhadas em quadros. Cada item é um quadro. */
export const QUADROS: Readonly<Record<string, readonly (readonly string[])[]>> = {
  PT: [['20'], ['30']],
  US: [['AK'], ['HI']],
};

/**
 * O que o mapa mostra, em um ou mais retângulos: oeste, sul, leste e norte. As ilhas de fora são pequenas demais para se
 * ver e continuam no arquivo, para o mapa de ruas.
 */
export const LIMITES: Readonly<
  Record<string, readonly (readonly [oeste: number, sul: number, leste: number, norte: number])[]>
> = {
  // O Havaí tem ilhas desabitadas a 2 mil quilômetros das principais.
  US: [
    [-130, 24, -66, 50],
    [-190, 50, -129, 72],
    [-161, 18, -154, 23],
  ],
};
