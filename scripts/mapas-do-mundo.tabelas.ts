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
export const COM_DIVISOES = (
  'AE AF AL AM AO AR AT AU AZ BA BD BE BF BG BI BJ BN BO BS BT BW BY BZ CA CD CF CG CH CI CL CM ' +
  'CN CO CR CU CV CY CZ DE DJ DK DO DZ EC EE EG ER ES ET FI FJ FR GA GB GE GH GL GM GN GQ GR GT ' +
  'GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KP KR KW KZ LA LB LK LR LS LT LU ' +
  'LV LY MA MD ME MG MK ML MM MN MR MW MX MY MZ NA NC NE NG NI NL NO NP NZ OM PA PE PF PG PH PK ' +
  'PL PS PT PY QA RO RS RU RW SA SB SD SE SI SK SL SN SO SR SS ST SV SY SZ TD TF TG TH TJ TL TM ' +
  'TN TR TT TW TZ UA UG US UY UZ VE VN VU WS XK YE ZA ZM ZW'
).split(' ');

/**
 * Só o contorno: menores que 500 km², só com divisões menores que isso, com uma divisão só ou sem divisões na fonte. Os que a
 * fonte desenha com poucos pontos vêm do OpenStreetMap, em outro script.
 */
export const SEM_DIVISOES = (
  'AD AG AI AQ AS AX BB BH BM BQ BV CC CK CX DM EH FK FM FO GD GF GP GS GU HK HM IM IO KI KN KY LC ' +
  'LI MH MO MP MQ MT MU MV NR PM PR PW RE SC SG SH SJ SM TC TO TV UM VC VG VI WF YT'
).split(' ');

/** Área que a fonte atribui a outro país ou a nenhum, pelo `adm1_code`. As fronteiras seguem as do Mapa-múndi. */
export const PAIS_DA_AREA: Readonly<Record<string, string>> = {
  // Crimeia e Sevastopol.
  'RUS-283': 'UA',
  'RUS-5482': 'UA',
  // Norte de Chipre e Somalilândia.
  'CYN+00?': 'CY',
  'SOL+00?': 'SO',
  // Baía de Guantánamo, área de Baikonur e geleira de Siachen.
  'USG+00?': 'CU',
  'KAB+00?': 'KZ',
  'KAS+00?': 'IN',
};

/** Áreas que não entram no mapa do país. */
export const FORA_DO_PAIS: readonly string[] = [
  // Territórios com código próprio: Guiana Francesa, Guadalupe, Martinica, Reunião, Mayotte, Svalbard, Bouvet e Caribe neerlandês.
  ...['FRA-2000', 'FRA-4603', 'FRA-1442', 'FRA-4601', 'FRA-4602', 'NOR-901', 'BVT+00?'],
  ...['NLD-5147', 'NLD-5148', 'NLD-5149'],
  // Ilhas desabitadas da Nova Zelândia, fora de qualquer região.
  ...['NZL-5471', 'NZL-5476', 'NZL-5477', 'NZL-5478', 'NZL-5479', 'NZL-5480'],
  // Ilhas Ashmore e Cartier, território externo da Austrália, e Paracel, em disputa.
  ...['ATC+00?', 'PFA+00?'],
];

/** Países em que só entra a parte das divisões que fica dentro do contorno do Mapa-múndi. */
export const RECORTADOS: readonly string[] = ['MA'];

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
  BA: {
    campo: 'region',
    tipo: 'Entidade',
    regioes: {
      'Federacija Bosna i Hercegovina': ['BIH', 'Federação da Bósnia e Herzegovina'],
      'Repuplika Srpska': ['SRP', 'República Srpska'],
      'Distrito de Brčko': ['BRC', 'Distrito de Brčko'],
    },
  },
  FR: {
    campo: 'region',
    tipo: 'Região',
    regioes: {
      'Auvergne-Rhône-Alpes': ['ARA', 'Auvérnia-Ródano-Alpes'],
      'Bourgogne-Franche-Comté': ['BFC', 'Borgonha-Franco-Condado'],
      Bretagne: ['BRE', 'Bretanha'],
      'Centre-Val de Loire': ['CVL', 'Centro-Vale do Loire'],
      Corse: ['20R', 'Córsega'],
      'Grand Est': ['GES', 'Grande Leste'],
      'Hauts-de-France': ['HDF', 'Altos da França'],
      Normandie: ['NOR', 'Normandia'],
      'Nouvelle-Aquitaine': ['NAQ', 'Nova Aquitânia'],
      Occitanie: ['OCC', 'Occitânia'],
      'Pays de la Loire': ['PDL', 'País do Loire'],
      "Provence-Alpes-Côte-d'Azur": ['PAC', 'Provença-Alpes-Costa Azul'],
      'Île-de-France': ['IDF', 'Ilha de França'],
    },
  },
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
  IT: {
    campo: 'region',
    tipo: 'Região',
    regioes: {
      Abruzzo: ['65', 'Abruzos'],
      Apulia: ['75', 'Apúlia'],
      Basilicata: ['77', 'Basilicata'],
      Calabria: ['78', 'Calábria'],
      Campania: ['72', 'Campânia'],
      'Emilia-Romagna': ['45', 'Emília-Romanha'],
      'Friuli-Venezia Giulia': ['36', 'Friul-Veneza Júlia'],
      Lazio: ['62', 'Lácio'],
      Liguria: ['42', 'Ligúria'],
      Lombardia: ['25', 'Lombardia'],
      Marche: ['57', 'Marcas'],
      Molise: ['67', 'Molise'],
      Piemonte: ['21', 'Piemonte'],
      Sardegna: ['88', 'Sardenha'],
      Sicily: ['82', 'Sicília'],
      Toscana: ['52', 'Toscana'],
      'Trentino-Alto Adige': ['32', 'Trentino-Alto Ádige'],
      Umbria: ['55', 'Úmbria'],
      "Valle d'Aosta": ['23', 'Vale de Aosta'],
      Veneto: ['34', 'Vêneto'],
    },
  },
  // Letônia, Macedônia do Norte, Eslovênia e Kosovo não têm código ISO para as regiões: o nome serve de código.
  LV: {
    campo: 'region',
    tipo: 'Região de planejamento',
    regioes: {
      Kurzeme: ['KURZEME', 'Curlândia'],
      Latgale: ['LATGALE', 'Latgália'],
      Riga: ['RIGA', 'Riga'],
      Vidzeme: ['VIDZEME', 'Vidzeme'],
      Zemgale: ['ZEMGALE', 'Zemgale'],
    },
  },
  MK: {
    campo: 'region',
    tipo: 'Região estatística',
    regioes: {
      Eastern: ['LESTE', 'Leste'],
      'Greater Skopje': ['SKOPJE', 'Skopje'],
      Northeastern: ['NORDESTE', 'Nordeste'],
      Pelagonia: ['PELAGONIA', 'Pelagônia'],
      Polog: ['POLOG', 'Polog'],
      Skopje: ['SKOPJE', 'Skopje'],
      Southeastern: ['SUDESTE', 'Sudeste'],
      Southwestern: ['SUDOESTE', 'Sudoeste'],
      Vardar: ['VARDAR', 'Vardar'],
    },
  },
  PH: {
    campo: 'region',
    tipo: 'Região',
    regioes: {
      'Autonomous Region in Muslim Mindanao (ARMM)': ['14', 'Bangsamoro'],
      'Bicol (Region V)': ['05', 'Bicol'],
      'CALABARZON (Region IV-A)': ['40', 'Calabarzon'],
      'Cagayan Valley (Region II)': ['02', 'Vale do Cagayan'],
      'Central Luzon (Region III)': ['03', 'Luzon Central'],
      'Central Visayas (Region VII)': ['07', 'Visayas Central'],
      'Cordillera Administrative Region (CAR)': ['15', 'Cordillera'],
      'Davao (Region XI)': ['11', 'Davao'],
      'Dinagat Islands (Region XIII)': ['13', 'Caraga'],
      'Eastern Visayas (Region VIII)': ['08', 'Visayas Oriental'],
      'Ilocos (Region I)': ['01', 'Ilocos'],
      'MIMAROPA (Region IV-B)': ['41', 'Mimaropa'],
      'National Capital Region': ['00', 'Região da Capital Nacional'],
      'Northern Mindanao (Region X)': ['10', 'Mindanao do Norte'],
      'SOCCSKSARGEN (Region XII)': ['12', 'Soccsksargen'],
      'Western Visayas (Region VI)': ['06', 'Visayas Ocidental'],
      'Zamboanga Peninsula (Region IX)': ['09', 'Península de Zamboanga'],
    },
  },
  SI: {
    campo: 'region',
    tipo: 'Região estatística',
    regioes: {
      Gorenjska: ['GORENJSKA', 'Gorenjska'],
      Goriška: ['GORISKA', 'Goriška'],
      'Jugovzhodna Slovenija': ['JUGOVZHODNA', 'Eslovênia do Sudeste'],
      Koroška: ['KOROSKA', 'Koroška'],
      'Notranjsko-kraška': ['PRIMORSKO-NOTRANJSKA', 'Primorsko-notranjska'],
      'Obalno-kraška': ['OBALNO-KRASKA', 'Obalno-kraška'],
      Osrednjeslovenska: ['OSREDNJESLOVENSKA', 'Eslovênia Central'],
      Podravska: ['PODRAVSKA', 'Podravska'],
      Pomurska: ['POMURSKA', 'Pomurska'],
      Savinjska: ['SAVINJSKA', 'Savinjska'],
      Spodnjeposavska: ['POSAVSKA', 'Posavska'],
      Zasavska: ['ZASAVSKA', 'Zasavska'],
    },
  },
  UG: {
    campo: 'region',
    tipo: 'Região',
    regioes: {
      Central: ['C', 'Central'],
      Eastern: ['E', 'Oriental'],
      Northern: ['N', 'Norte'],
      Western: ['W', 'Ocidental'],
    },
  },
  XK: {
    campo: 'region',
    tipo: 'Distrito',
    regioes: {
      Gnjilane: ['GJILAN', 'Gjilan'],
      'Kosovska Mitrovica': ['MITROVICA', 'Mitrovica'],
      Peć: ['PEJA', 'Peja'],
      Pristina: ['PRISTINA', 'Pristina'],
      Prizren: ['PRIZREN', 'Prizren'],
      Uroševac: ['FERIZAJ', 'Ferizaj'],
      Đakovica: ['GJAKOVA', 'Gjakova'],
    },
  },
};

/** Região que falta ou está errada na fonte, pelo `adm1_code`. */
export const REGIAO_DA_AREA: Readonly<Record<string, string>> = {
  'BIH-4803': 'Distrito de Brčko',
  // Cantão da Posavina, da Federação.
  'BIH-3153': 'Federacija Bosna i Hercegovina',
  // Macedônia do Norte: a fonte deixa vazia ou erra a região estatística.
  'MKD-2907': 'Vardar',
  'MKD-2914': 'Vardar',
  'MKD-2927': 'Vardar',
  'MKD-2993': 'Southeastern',
  'MKD-2998': 'Southeastern',
  'MKD-2997': 'Southeastern',
  'MKD-2905': 'Southeastern',
  'MKD-2963': 'Polog',
  'MKD-2957': 'Polog',
  'MKD-2958': 'Polog',
  'MKD-2959': 'Polog',
  'MKD-2910': 'Northeastern',
  'MKD-2920': 'Northeastern',
  'MKD-2956': 'Southwestern',
  'MKD-2953': 'Southwestern',
  'MKD-2902': 'Southwestern',
  'MKD-2944': 'Southwestern',
  'MKD-2945': 'Pelagonia',
  'MKD-2897': 'Pelagonia',
  'MKD-2894': 'Pelagonia',
  'MKD-2901': 'Skopje',
  'MKD-2924': 'Eastern',
  'MKD-3004': 'Eastern',
  'MKD-2904': 'Eastern',
  // Eslovênia, com as mudanças de 2015.
  'SVN-1047': 'Podravska',
  'SVN-961': 'Zasavska',
  'SVN-980': 'Spodnjeposavska',
  'SVN-213': 'Spodnjeposavska',
  'SVN-939': 'Spodnjeposavska',
};

/**
 * Países cujas divisões na fonte não têm código ISO 3166-2 em vigor, quase sempre por serem anteriores a uma reforma. O código
 * antigo pode ter passado para outra região: usam o `adm1_code`.
 */
export const SEM_CODIGO_ISO: readonly string[] = 'BI CI KE LU MA MG NC NP PF PS TF'.split(' ');

/**
 * Código que falta, está repetido, trocado ou desatualizado na fonte, pelo `adm1_code`. Conferidos com o Wikidata em dezembro de
 * 2026. Um código igual ao `adm1_code` é de uma divisão que o ISO 3166-2 não tem.
 */
export const CODIGOS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  PS: { 'GAZ+00?': 'FAIXA-DE-GAZA', 'WEB+00?': 'CISJORDANIA' },
  AE: {
    'ARE-344': 'FU',
    'ARE-347': 'SH',
  },
  AF: {
    'AFG-1753': 'DAY',
    'AFG-1759': 'PKA',
    'AFG-1769': 'PAN',
    'AFG-3413': 'PIA',
  },
  AU: {
    'AUS+00?': 'TAS',
    'AUS-1932': 'ACT',
  },
  AZ: {
    'AZE-1707': 'LAN',
    'AZE-1727': 'SAK',
    'AZE-1735': 'LAC',
    'AZE-2422': 'NV',
    'AZE-5565': 'SUS',
    'AZE-5566': 'YE',
  },
  BS: {
    'BHS-5009': 'NP',
  },
  CD: {
    'COD-1559': 'COD-1559',
    'COD-1871': 'COD-1871',
    'COD-1872': 'COD-1872',
    'COD-1897': 'COD-1897',
  },
  CO: {
    'COL+99?': 'VAC',
    'COL-1399': 'DC',
  },
  CU: {
    'USG+00?': '14',
  },
  CY: {
    'CYN+00?': 'NORTE-DE-CHIPRE',
  },
  CZ: {
    'CZE-10368': '42',
    'CZE-10369': '32',
    'CZE-10370': '64',
    'CZE-10371': '72',
    'CZE-10372': '71',
    'CZE-10373': '53',
    'CZE-1590': '41',
    'CZE-1593': '31',
    'CZE-1594': '63',
    'CZE-1595': '10',
    'CZE-1596': '20',
    'CZE-1597': '51',
    'CZE-1598': '52',
    'CZE-1612': '80',
  },
  EE: {
    'EST-1655': '45',
    'EST-1656': '52',
    'EST-1657': '50',
    'EST-1658': '60',
    'EST-1659': '79',
    'EST-1661': '56',
    'EST-2346': '68',
    'EST-2347': '64',
    'EST-2348': '71',
    'EST-2349': '81',
    'EST-2351': '87',
  },
  ES: {
    'ESP-5808': 'IB',
  },
  ET: {
    'ETH-3129': 'ETH-3129',
  },
  GH: {
    'GHA-2159': 'GHA-2159',
  },
  GL: {
    'GRL-2738': 'GRL-2738',
    'GRL-2742': 'GRL-2742',
    'GRL-2743': 'GRL-2743',
  },
  GR: {
    'GRC-2884': 'I',
  },
  GT: {
    'GTM-1942': '15',
    'GTM-1943': '13',
    'GTM-1944': '17',
    'GTM-1945': '09',
    'GTM-1946': '11',
    'GTM-1947': '12',
    'GTM-1948': '16',
    'GTM-1949': '04',
    'GTM-1950': '05',
    'GTM-1951': '01',
    'GTM-1952': '10',
    'GTM-1953': '03',
    'GTM-1954': '07',
    'GTM-1955': '08',
    'GTM-1956': '02',
    'GTM-1957': '06',
    'GTM-1959': '18',
    'GTM-1960': '20',
    'GTM-1961': '21',
    'GTM-1962': '22',
    'GTM-1963': '19',
    'GTM-3467': '14',
  },
  HR: {
    'HRV-1604': '11',
  },
  HU: {
    'HUN-4907': 'ER',
  },
  IN: {
    'IND-20011': 'TS',
    'IND-2444': 'OD',
    'IND-3254': 'UK',
    'IND-3260': 'CG',
    'KAS+00?': 'LA',
  },
  IQ: {
    'IRQ-3049': 'KI',
  },
  IR: {
    'IRN-3209': '17',
    'IRN-3210': '18',
    'IRN-3211': '10',
    'IRN-3212': '07',
    'IRN-3214': '02',
    'IRN-3215': '20',
    'IRN-3216': '23',
    'IRN-3217': '21',
    'IRN-3218': '14',
    'IRN-3219': '06',
    'IRN-3220': '15',
    'IRN-3221': '16',
    'IRN-3228': '22',
    'IRN-3230': '24',
    'IRN-3231': '00',
    'IRN-3232': '25',
    'IRN-3233': '13',
    'IRN-3234': '19',
    'IRN-3235': '26',
    'IRN-3237': '04',
    'IRN-3238': '03',
    'IRN-3239': '05',
    'IRN-3240': '01',
    'IRN-3241': '12',
    'IRN-3245': '09',
    'IRN-3246': '28',
    'IRN-3247': '11',
    'IRN-3248': '08',
    'IRN-5490': '30',
  },
  IS: {
    'ISL-5131': '1',
  },
  KZ: {
    'KAB+00?': '43',
    'KAZ-3195': '15',
    'KAZ-3196': '39',
    'KAZ-3197': '43',
    'KAZ-3198': '23',
    'KAZ-3201': '27',
    'KAZ-3202': '11',
    'KAZ-3203': '35',
    'KAZ-3204': '59',
    'KAZ-3205': '55',
    'KAZ-3206': '63',
    'KAZ-3207': '19',
    'KAZ-3236': '47',
    'KAZ-3251': '61',
    'KAZ-3252': '31',
    'KAZ-4829': '75',
    'KAZ-4830': '71',
  },
  LA: {
    'LAO-3283': 'VT',
  },
  LR: {
    'LBR-1458': 'RG',
    'LBR-1459': 'GP',
  },
  LY: {
    'LBY-2882': 'LBY-2882',
    'LBY-2976': 'LBY-2976',
    'LBY-2978': 'LBY-2978',
    'LBY-2983': 'LBY-2983',
    'LBY-2986': 'LBY-2986',
  },
  MD: {
    'MDA-1637': 'SN',
    'MDA-1638': 'DU',
    'MDA-1645': 'SN',
    'MDA-1652': 'SN',
  },
  MR: {
    'MRT-2787': 'MRT-2787',
  },
  MW: {
    'MWI-1194': 'KR',
  },
  MX: {
    'MEX+99?': 'YUC',
    'MEX-2727': 'CMX',
  },
  MZ: {
    'MOZ-5854': 'MPM',
  },
  NA: {
    'NAM-3354': 'NAM-3354',
  },
  NO: {
    'NOR-1062': '56',
    'NOR-900': '55',
    'NOR-911': '50',
    'NOR-912': '42',
    'NOR-913': '46',
    'NOR-915': '46',
    'NOR-916': '42',
    'NOR-917': '32',
    'NOR-918': '33',
    'NOR-919': '34',
    'NOR-920': '34',
    'NOR-922': '40',
    'NOR-923': '39',
    'NOR-924': '31',
    'NOR-925': '50',
  },
  OM: {
    'OMN-2406': 'SJ',
    'OMN-2424': 'BS',
  },
  PE: {
    'PER-587': 'LMA',
  },
  PK: {
    'PAK-1112': 'KP',
  },
  PL: {
    'POL-3139': '28',
    'POL-3140': '22',
    'POL-3141': '02',
    'POL-3142': '32',
    'POL-3143': '08',
    'POL-3144': '30',
    'POL-3145': '04',
    'POL-3146': '24',
    'POL-3147': '10',
    'POL-3148': '14',
    'POL-3149': '26',
    'POL-3150': '20',
    'POL-3151': '06',
    'POL-3152': '18',
    'POL-3167': '16',
    'POL-3170': '12',
  },
  RU: {
    'RUS+99?': 'YAN',
    'RUS-2364': 'MOS',
    'RUS-2365': 'MOW',
  },
  SB: {
    'SLB-3507': 'WE',
  },
  SD: {
    'SDN-5857': 'DE',
    'SDN-5859': 'DC',
  },
  SO: {
    'SOL+00?': 'SOMALILANDIA',
  },
  ST: {
    'STP-4861': 'STP-4861',
  },
  SY: {
    'SYR-5261': 'QU',
  },
  TJ: {
    'TJK-368': 'RA',
  },
  TT: {
    'TTO-50': 'TOB',
    'TTO-5090': 'TOB',
    'TTO-55': 'MRC',
  },
  TW: {
    'TWN-1167': 'NWT',
  },
  VE: {
    'VEN+99?': 'W',
  },
  VN: {
    'VNM-451': 'VNM-451',
    'VNM-458': 'VNM-458',
    'VNM-459': 'VNM-459',
    'VNM-460': 'VNM-460',
    'VNM-464': 'VNM-464',
    'VNM-467': 'VNM-467',
    'VNM-468': 'VNM-468',
    'VNM-470': 'VNM-470',
    'VNM-471': 'VNM-471',
    'VNM-476': 'VNM-476',
    'VNM-481': 'VNM-481',
    'VNM-482': 'VNM-482',
    'VNM-483': 'VNM-483',
    'VNM-4834': 'VNM-4834',
    'VNM-4835': 'VNM-4835',
    'VNM-484': 'VNM-484',
    'VNM-485': 'VNM-485',
    'VNM-486': 'VNM-486',
    'VNM-487': 'VNM-487',
    'VNM-495': 'VNM-495',
    'VNM-496': 'VNM-496',
    'VNM-502': 'VNM-502',
    'VNM-503': 'VNM-503',
    'VNM-504': 'VNM-504',
    'VNM-505': 'VNM-505',
    'VNM-506': 'VNM-506',
    'VNM-508': 'VNM-508',
    'VNM-509': 'VNM-509',
    'VNM-512': 'VNM-512',
  },
  ZA: {
    'ZAF-1208': 'GP',
    'ZAF-1216': 'KZN',
  },
};

/** Códigos que mais de uma área da fonte recebe de propósito, para formar uma divisão só. */
export const UNIDOS: Readonly<Record<string, string>> = {
  AE: 'FU SH',
  AU: 'ACT NSW TAS',
  AZ: 'SUS',
  CO: 'VAC',
  CU: '14',
  IE: 'CO D G LK TA WD',
  IN: 'LA',
  IS: '1',
  KZ: '43',
  MD: 'SN',
  MX: 'YUC',
  NO: '34 42 46 50',
  PK: 'KP',
  RU: 'YAN',
  SY: 'QU',
  TT: 'TOB',
  VE: 'W',
};

/** Nome errado, repetido ou em outra grafia, pelo código final. Os outros vêm da fonte. */
export const NOMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  AE: {
    AZ: 'Abu Dhabi',
    FU: 'Fujairah',
    SH: 'Sharjah',
    UQ: 'Umm al-Quwain',
  },
  AF: {
    GHO: 'Ghor',
    KAP: 'Kapisa',
    PIA: 'Paktia',
    DAY: 'Daikundi',
    PAN: 'Panjshir',
    URU: 'Uruzgan',
  },
  AM: {
    AR: 'Ararat',
    ER: 'Erevan',
    LO: 'Lori',
  },
  AO: {
    CCU: 'Cuando-Cubango',
  },
  AR: {
    C: 'Cidade Autônoma de Buenos Aires',
    F: 'La Rioja',
    S: 'Santa Fé',
    X: 'Córdoba',
  },
  AU: {
    NSW: 'Nova Gales do Sul',
    TAS: 'Tasmânia',
    ACT: 'Território da Capital Australiana',
  },
  AZ: {
    NV: 'Nakhchivan (cidade)',
    YE: 'Yevlakh (cidade)',
    YEV: 'Yevlakh',
    XA: 'Khankendi',
    LAC: 'Lachin',
    LA: 'Lankaran (cidade)',
    LAN: 'Lankaran',
    SA: 'Shaki (cidade)',
    SAK: 'Shaki',
    SUS: 'Shusha',
    QOB: 'Gobustan',
  },
  BD: {
    D: 'Khulna',
    E: 'Rajshahi',
    F: 'Rangpur',
  },
  BE: {
    BRU: 'Bruxelas',
  },
  BG: {
    22: 'Sófia (cidade)',
    23: 'Sófia (província)',
  },
  BJ: {
    OU: 'Ouémé',
  },
  BS: {
    CI: 'Cat Island',
    NP: 'New Providence',
  },
  BT: {
    31: 'Sarpang',
    TY: 'Trashiyangtse',
  },
  BY: {
    HM: 'Minsk (cidade)',
    MI: 'Minsk (região)',
    HO: 'Gomel',
    HR: 'Grodno',
    MA: 'Mogilev',
    VI: 'Vitebsk',
  },
  CA: {
    QC: 'Quebec',
  },
  CD: {
    KE: 'Kasai Oriental',
    'COD-1872': 'Kasai Ocidental',
    NK: 'Kivu do Norte',
    SK: 'Kivu do Sul',
    'COD-1559': 'Oriental',
  },
  CG: {
    BZV: 'Brazzaville',
  },
  CH: {
    NW: 'Nidwalden',
    OW: 'Obwalden',
  },
  CL: {
    RM: 'Região Metropolitana de Santiago',
    LR: 'Los Ríos',
    BI: 'Biobío',
  },
  CN: {
    SC: 'Sichuan',
  },
  CO: {
    LAG: 'La Guajira',
    SAP: 'San Andrés e Providencia',
    VAC: 'Valle del Cauca',
  },
  CU: {
    14: 'Guantánamo',
  },
  CY: {
    '05': 'Pafos',
    'NORTE-DE-CHIPRE': 'Norte de Chipre',
  },
  CZ: {
    20: 'Boêmia Central',
    32: 'Plzeň',
    72: 'Zlín',
  },
  DE: {
    SN: 'Saxônia',
  },
  DJ: {
    DJ: 'Djibuti',
  },
  DO: {
    '01': 'Distrito Nacional',
  },
  EE: {
    74: 'Saaremaa',
  },
  EG: {
    ASN: 'Assuã',
    BH: 'Beheira',
  },
  ES: {
    C: 'A Corunha',
    CO: 'Córdoba',
    CS: 'Castellón',
    IB: 'Ilhas Baleares',
    LE: 'León',
    M: 'Madri',
    VA: 'Valladolid',
  },
  ET: {
    'ETH-3129': 'Nações, Nacionalidades e Povos do Sul',
    TI: 'Tigré',
  },
  FI: {
    16: 'Päijät-Häme',
  },
  FJ: {
    C: 'Central',
    E: 'Leste',
    N: 'Norte',
    W: 'Oeste',
  },
  GH: {
    TV: 'Volta',
  },
  GL: {
    'GRL-2742': 'Parque Nacional do Nordeste da Groenlândia',
  },
  GM: {
    L: 'Lower River',
    M: 'Central River',
    N: 'North Bank',
    U: 'Upper River',
    W: 'West Coast',
  },
  GN: {
    C: 'Conacri',
  },
  GR: {
    F: 'Ilhas Jônicas',
    I: 'Ática',
    J: 'Peloponeso',
  },
  GT: {
    14: 'Quiché',
    17: 'Petén',
  },
  GY: {
    MA: 'Mahaica-Berbice',
    ES: 'Ilhas Essequibo-Demerara Ocidental',
  },
  HR: {
    14: 'Osijek-Baranja',
    16: 'Vukovar-Srijem',
    21: 'Zagreb (cidade)',
    '01': 'Zagreb (condado)',
    '08': 'Primorje-Gorski Kotar',
  },
  HT: {
    AR: 'Artibonite',
    GA: "Grand'Anse",
  },
  HU: {
    VE: 'Veszprém (condado)',
    VM: 'Veszprém (cidade)',
  },
  IE: {
    CO: 'Cork',
    D: 'Dublin',
    G: 'Galway',
    LK: 'Limerick',
    TA: 'Tipperary',
    WD: 'Waterford',
  },
  IN: {
    AP: 'Andhra Pradesh',
    DL: 'Délhi',
    GJ: 'Gujarat',
    KA: 'Karnataka',
    LA: 'Ladakh',
    OD: 'Odisha',
    SK: 'Sikkim',
  },
  IQ: {
    AR: 'Erbil',
    BA: 'Basra',
    DA: 'Dohuk',
    DQ: 'Dhi Qar',
    NA: 'Najaf',
    NI: 'Nínive',
    SD: 'Saladino',
  },
  IR: {
    10: 'Isfahan',
    13: 'Hamadan',
    14: 'Chaharmahal e Bakhtiari',
    17: 'Kohgiluyeh e Boyer-Ahmad',
    23: 'Teerã',
    28: 'Khorasan do Norte',
    29: 'Khorasan do Sul',
    '09': 'Khorasan Razavi',
  },
  IS: {
    1: 'Região da Capital',
  },
  JO: {
    AQ: 'Aqaba',
    AZ: 'Zarqa',
    IR: 'Irbid',
    JA: 'Jerash',
    MN: 'Maan',
  },
  JP: {
    28: 'Hyogo',
  },
  KG: {
    GB: 'Bishkek',
    Y: 'Issyk-Kul',
  },
  KH: {
    23: 'Kep',
  },
  KP: {
    '02': 'Pyongan do Sul',
    '03': 'Pyongan do Norte',
    '05': 'Hwanghae do Sul',
    '06': 'Hwanghae do Norte',
    '08': 'Hamgyong do Sul',
    '09': 'Hamgyong do Norte',
  },
  KR: {
    50: 'Sejong',
  },
  KZ: {
    11: 'Akmola',
    15: 'Aktobe',
    19: 'Almaty (região)',
    31: 'Jambyl',
    35: 'Karaganda',
    39: 'Kostanay',
    43: 'Kyzylorda',
    47: 'Mangystau',
    61: 'Turquestão',
    71: 'Astana',
    75: 'Almaty (cidade)',
  },
  LA: {
    CH: 'Champasak',
    VI: 'Vientiane (província)',
    VT: 'Vientiane (prefeitura)',
  },
  LB: {
    NA: 'Nabatieh',
  },
  LU: {
    'LUX-908': 'Luxemburgo',
  },
  KM: {
    G: 'Grande Comore',
  },
  LK: {
    11: 'Colombo',
    13: 'Kalutara',
    44: 'Vavuniya',
    51: 'Batticaloa',
    71: 'Anuradhapura',
    82: 'Monaragala',
  },
  LY: {
    'LBY-2986': 'Al Qubbah',
    'LBY-2978': 'Tajura e An Nawahi al Arba',
  },
  MD: {
    BA: 'Bălți',
    BD: 'Bender',
    DU: 'Dubăsari',
    GA: 'Gagaúzia',
    SN: 'Transnístria',
  },
  ME: {
    12: 'Nikšić',
    15: 'Plužine',
  },
  MG: {
    'MDG-5863': 'Analanjirofo',
    'MDG-5868': 'Atsinanana',
    'MDG-5862': 'Analamanga',
    'MDG-5871': 'Bongolava',
    'MDG-5881': 'Vakinankaratra',
    'MDG-5860': 'Alaotra-Mangoro',
    'MDG-5875': 'Itasy',
    'MDG-5880': 'Sofia',
  },
  MM: {
    16: 'Rakhine',
  },
  MN: {
    '035': 'Orkhon',
    '039': 'Khentii',
    '043': 'Khovd',
    '053': 'Ömnögovi',
    '055': 'Övörkhangai',
    '059': 'Dundgovi',
    '063': 'Dornogovi',
    '064': 'Govisümber',
    '065': 'Govi-Altai',
    '069': 'Bayankhongor',
    '071': 'Bayan-Ölgii',
    '073': 'Arkhangai',
  },
  MW: {
    KR: 'Karonga',
    CT: 'Chitipa',
  },
  MX: {
    BCN: 'Baja California',
    COA: 'Coahuila',
    MEX: 'Estado do México',
    YUC: 'Iucatã',
  },
  MY: {
    12: 'Sabah',
    '02': 'Kedah',
  },
  MZ: {
    L: 'Maputo (província)',
    MPM: 'Maputo (cidade)',
  },
  NA: {
    CA: 'Zambezi',
  },
  NC: {
    'NCL-1259': 'Sul',
    'NCL-1258': 'Ilhas da Lealdade',
  },
  NG: {
    RI: 'Rivers',
  },
  NI: {
    AN: 'Costa Caribe Norte',
    AS: 'Costa Caribe Sul',
  },
  NL: {
    DR: 'Drenthe',
    GR: 'Groningen',
    OV: 'Overijssel',
  },
  NO: {
    34: 'Innlandet',
    42: 'Agder',
    46: 'Vestland',
    50: 'Trøndelag',
  },
  NP: {
    'NPL-1125': 'Dhawalagiri',
    'NPL-1134': 'Koshi',
  },
  NZ: {
    BOP: 'Baía de Plenty',
    MBH: 'Marlborough',
    MWT: 'Manawatū-Whanganui',
  },
  OM: {
    BJ: 'Al Batinah do Sul',
    BS: 'Al Batinah do Norte',
    MA: 'Mascate',
    MU: 'Musandam',
    SJ: 'Ash Sharqiyah do Sul',
    SS: 'Ash Sharqiyah do Norte',
    ZU: 'Dhofar',
  },
  PA: {
    EM: 'Emberá-Wounaan',
    KY: 'Guna Yala',
  },
  PE: {
    LAL: 'La Libertad',
    LIM: 'Lima (região)',
    LMA: 'Lima (província)',
    MDD: 'Madre de Dios',
  },
  PF: {
    'PYF-4965': 'Tuamotu-Gambier',
    'PYF-4967': 'Ilhas Marquesas',
  },
  PG: {
    EHG: 'Terras Altas Orientais',
    ESW: 'Sepik Oriental',
    GPK: 'Golfo',
    SHM: 'Terras Altas do Sul',
    WHM: 'Terras Altas Ocidentais',
  },
  PK: {
    IS: 'Islamabad',
    KP: 'Khyber Pakhtunkhwa',
    SD: 'Sindh',
  },
  PL: {
    10: 'Łódź',
    12: 'Pequena Polônia',
    16: 'Opole',
    26: 'Santa Cruz',
    30: 'Grande Polônia',
    '06': 'Lublin',
    '08': 'Lubusz',
  },
  PT: {
    30: 'Madeira',
  },
  RS: {
    12: 'Šumadija',
    15: 'Zaječar',
    18: 'Raška',
    20: 'Nišava',
    24: 'Pčinja',
    '01': 'Bačka do Norte',
    '02': 'Banat Central',
    '03': 'Banat do Norte',
    '04': 'Banat do Sul',
    '05': 'Bačka Ocidental',
    '06': 'Bačka do Sul',
    '07': 'Sírmia',
  },
  RU: {
    AL: 'Altai (república)',
    ALT: 'Altai (krai)',
    CE: 'Chechênia',
    IN: 'Inguchétia',
    KAM: 'Kamtchatka',
    MOS: 'Moscou (oblast)',
    MOW: 'Moscou (cidade)',
    PRI: 'Primorie',
    SE: 'Ossétia do Norte',
    YAN: 'Iamália',
    YEV: 'Oblast Autônomo Judaico',
    ZAB: 'Transbaikal',
  },
  SA: {
    14: 'Asir',
    '01': 'Riad',
    '03': 'Medina',
    '04': 'Oriental',
    '08': 'Fronteiras do Norte',
  },
  SD: {
    DE: 'Darfur Oriental',
    GD: 'Gedaref',
    GZ: 'Gezira',
  },
  SL: {
    E: 'Leste',
    N: 'Norte',
    W: 'Área Ocidental',
  },
  SO: {
    SOMALILANDIA: 'Somalilândia',
  },
  SS: {
    JG: 'Jonglei',
  },
  SY: {
    DR: 'Daraa',
    QU: 'Quneitra',
  },
  SZ: {
    SH: 'Shiselweni',
  },
  TD: {
    GR: 'Guéra',
    LO: 'Logone Ocidental',
    LR: 'Logone Oriental',
    ND: "N'Djamena",
  },
  TF: {
    'ATF-5916': 'Kerguelen',
    'ATF-5917': 'Crozet',
    'ATF-5918': 'São Paulo e Nova Amsterdã',
  },
  TG: {
    C: 'Central',
  },
  TH: {
    10: 'Bangkok',
    38: 'Bueng Kan',
  },
  TJ: {
    DU: 'Dushanbe',
    RA: 'Distritos de Subordinação Republicana',
    SU: 'Sughd',
  },
  TL: {
    OE: 'Oecusse',
  },
  TN: {
    43: 'Sidi Bouzid',
  },
  TR: {
    '09': 'Aydın',
  },
  TT: {
    CTT: 'Couva-Tabaquite-Talparo',
    MRC: 'Rio Claro-Mayaro',
    PED: 'Penal-Debe',
    PRT: 'Princes Town',
    TOB: 'Tobago',
    TUP: 'Tunapuna-Piarco',
  },
  TW: {
    CYI: 'Chiayi (cidade)',
    CYQ: 'Chiayi (condado)',
    HSQ: 'Hsinchu (condado)',
    HSZ: 'Hsinchu (cidade)',
    TXG: 'Taichung',
  },
  TZ: {
    10: 'Pemba do Sul',
    11: 'Zanzibar Sul e Central',
    15: 'Zanzibar Urbana e Ocidental',
    '06': 'Pemba do Norte',
    '07': 'Zanzibar Norte',
  },
  UA: {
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
    '09': 'Luhansk',
  },
  US: {
    DC: 'Distrito de Colúmbia',
    NJ: 'Nova Jersey',
    NY: 'Nova York',
  },
  UZ: {
    TK: 'Tashkent (cidade)',
    TO: 'Tashkent (região)',
  },
  VE: {
    A: 'Distrito Capital',
    W: 'Dependências Federais',
    X: 'La Guaira',
  },
  VN: {
    33: 'Dak Lak',
    39: 'Dong Nai',
    59: 'Ca Mau',
    66: 'Hung Yen',
    69: 'Thai Nguyen',
    'VNM-451': 'Bac Kan',
    'VNM-467': 'Ha Nam',
  },
  YE: {
    SA: 'Sanaa (cidade)',
    SN: 'Sanaa (governadoria)',
    SD: 'Saada',
    SH: 'Shabwah',
  },
  ZA: {
    FS: 'Estado Livre',
  },
  ZW: {
    ME: 'Mashonaland Oriental',
    MN: 'Matabeleland do Norte',
    MS: 'Matabeleland do Sul',
    MW: 'Mashonaland Ocidental',
  },
};

/** Tradução dos tipos da fonte. */
export const TIPOS: Readonly<Record<string, string>> = {
  'Administrative State': 'Estado regional',
  'Autonomous City': 'Cidade autônoma',
  'Autonomous Commune': 'Comuna autônoma',
  'Autonomous Monastic State': 'Estado monástico autônomo',
  'Autonomous Province': 'Província autônoma',
  'Autonomous Region': 'Região autônoma',
  'Autonomous region': 'Região autônoma',
  'Automonous Region': 'República autônoma',
  'Autonomous Republic': 'República autônoma',
  'Autonomous Sector': 'Setor autônomo',
  'Autonomous Territory': 'Unidade territorial autônoma',
  Canton: 'Cantão',
  Capital: 'Capital',
  'Capital City': 'Capital',
  'Capital District': 'Distrito capital',
  'Capital Metropolitan City': 'Cidade especial',
  'Capital Region': 'Região',
  'Capital Territory': 'Território da capital',
  Circuit: 'Província',
  City: 'Cidade',
  'City|Municipality|Thanh Pho': 'Município',
  County: 'Condado',
  Departamento: 'Departamento',
  Department: 'Departamento',
  District: 'Distrito',
  'District|Regencies': 'Município',
  Division: 'Divisão',
  'Economic Prefecture': 'Prefeitura econômica',
  Emirate: 'Emirado',
  'Federal City': 'Cidade federal',
  'Federal Dependency': 'Dependência federal',
  'Federal District': 'Distrito federal',
  'Federal Territory': 'Território federal',
  Governorate: 'Governadoria',
  'Independent City': 'Cidade',
  'Indigenous Territory': 'Comarca indígena',
  Metropolis: 'Metrópole',
  'Metropolitan City': 'Cidade metropolitana',
  Municipality: 'Município',
  'National District': 'Distrito nacional',
  'Neutral City': 'Cidade',
  Parish: 'Paróquia',
  Prefecture: 'Prefeitura',
  Province: 'Província',
  'Provincial City': 'Cidade',
  Region: 'Região',
  Republic: 'República',
  'Special Municipality': 'Município especial',
  'Special City': 'Cidade especial',
  'Special district': 'Distrito especial',
  'Special region': 'Região especial',
  'Special self-governing city': 'Cidade autônoma especial',
  State: 'Estado',
  Territory: 'Território',
  Town: 'Cidade',
  Township: 'Cidade',
  'Union Territory': 'Território da união',
  'Urban Prefecture': 'Prefeitura',
  'Urban county': 'Cidade com estatuto de condado',
  'Voivodeship|Province': 'Voivodia',
};

/** Tipo diferente do da fonte: pelo código final, pelo tipo original ou, com `*`, no país inteiro, nesta ordem. */
export const TIPOS_DO_PAIS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  AR: { B: 'Província', C: 'Cidade autônoma', V: 'Província' },
  AZ: { Municipality: 'Cidade' },
  BS: { '*': 'Distrito' },
  BY: { HM: 'Cidade', MI: 'Região' },
  CI: { '*': 'Região' },
  CM: { '*': 'Região' },
  CN: { Municipality: 'Municipalidade' },
  CO: { '*': 'Departamento', DC: 'Distrito capital' },
  CU: { 14: 'Província' },
  CV: { '*': 'Concelho' },
  CY: { 'NORTE-DE-CHIPRE': 'Área em disputa' },
  EE: { '*': 'Condado' },
  ES: { '*': 'Província', CE: 'Cidade autônoma', ML: 'Cidade autônoma' },
  ET: { AA: 'Cidade autônoma', DD: 'Cidade autônoma' },
  FI: { '*': 'Região' },
  FJ: { R: 'Dependência' },
  GL: { '*': 'Município', 'GRL-2738': 'Área não incorporada', 'GRL-2742': 'Área não incorporada' },
  GN: { '*': 'Prefeitura', C: 'Zona especial' },
  IE: { '*': 'Condado' },
  IN: { GJ: 'Estado', HP: 'Estado', LA: 'Território da união' },
  IQ: { '*': 'Governadoria' },
  IS: { '*': 'Região' },
  JO: { '*': 'Governadoria' },
  JP: { '01': 'Prefeitura' },
  KE: { '*': 'Província' },
  KG: { GB: 'Cidade' },
  KH: { 18: 'Província', 24: 'Província' },
  KM: { '*': 'Ilha autônoma' },
  KR: { 46: 'Província', 47: 'Província' },
  KW: { '*': 'Governadoria' },
  KZ: { '*': 'Região', 71: 'Cidade', 75: 'Cidade' },
  LA: { VT: 'Prefeitura' },
  LB: { '*': 'Governadoria' },
  LY: { '*': 'Distrito' },
  MD: { SN: 'Unidade territorial', BA: 'Município', BD: 'Município', CU: 'Município' },
  MG: { '*': 'Região' },
  MM: { Division: 'Região' },
  MN: { '*': 'Província', 1: 'Cidade' },
  MR: { 'MRT-2787': 'Distrito' },
  MX: { CMX: 'Entidade federativa', YUC: 'Estado' },
  MZ: { MPM: 'Cidade' },
  NE: { '*': 'Região', 8: 'Comunidade urbana' },
  NG: { FC: 'Território federal' },
  NL: { '*': 'Província' },
  NO: { '*': 'Condado' },
  NP: { '*': 'Zona' },
  NZ: { '*': 'Região', CIT: 'Território' },
  OM: { '*': 'Governadoria' },
  PE: { '*': 'Região', CAL: 'Província constitucional', LMA: 'Província' },
  PF: { '*': 'Subdivisão administrativa' },
  PG: { NCD: 'Distrito', NSB: 'Região autônoma' },
  PK: { KP: 'Província', GB: 'Território', JK: 'Território' },
  PS: { '*': 'Território' },
  RO: { B: 'Município' },
  RS: { '00': 'Cidade' },
  RU: {
    Region: 'Oblast',
    Territory: 'Krai',
    'Autonomous Province': 'Distrito autônomo',
    'Autonomous Region': 'Oblast autônomo',
    'Autonomous Republic': 'República',
    KAM: 'Krai',
    SA: 'República',
    YAN: 'Distrito autônomo',
    ZAB: 'Krai',
  },
  SB: { CT: 'Território da capital' },
  SD: { '*': 'Estado' },
  SL: { W: 'Área' },
  SO: { SOMALILANDIA: 'Área em disputa' },
  ST: { P: 'Região autônoma', 'STP-4861': 'Ilha' },
  SY: { '*': 'Governadoria' },
  SZ: { '*': 'Região' },
  TD: { '*': 'Província' },
  TF: { '*': 'Distrito' },
  TJ: { RA: 'Região' },
  TT: { TOB: 'Ilha autônoma', City: 'Município' },
  TW: { TAO: 'Município especial' },
  UA: {
    '*': 'Oblast',
    30: 'Cidade com estatuto especial',
    40: 'Cidade com estatuto especial',
    43: 'República autônoma',
  },
  VE: { W: 'Dependência federal' },
  VN: {
    '*': 'Província',
    CT: 'Município',
    DN: 'Município',
    HN: 'Município',
    HP: 'Município',
    SG: 'Município',
  },
  WS: { '*': 'Distrito' },
};

/** Países que atravessam a linha de 180°, e o lado para onde vai a parte que está do outro. */
export const ANTIMERIDIANO: Readonly<Record<string, 'leste' | 'oeste'>> = {
  FJ: 'leste',
  KI: 'leste',
  NZ: 'leste',
  RU: 'leste',
  UM: 'leste',
  US: 'oeste',
};

/** Divisões distantes, desenhadas em quadros. Cada item é um quadro. */
export const QUADROS: Readonly<Record<string, readonly (readonly string[])[]>> = {
  CO: [['SAP']],
  EC: [['W']],
  ES: [['GC', 'TF']],
  GQ: [['BN', 'BS'], ['AN']],
  JP: [['47']],
  NZ: [['CIT']],
  PT: [['20'], ['30']],
  TF: [['ATF-5917'], ['ATF-5918'], ['ATF-5919']],
  US: [['AK'], ['HI']],
};

/**
 * O que o mapa mostra, em um ou mais retângulos: oeste, sul, leste e norte. As ilhas de fora são pequenas demais para se
 * ver e continuam no arquivo, para o mapa de ruas.
 */
export const LIMITES: Readonly<
  Record<string, readonly (readonly [oeste: number, sul: number, leste: number, norte: number])[]>
> = {
  // Lord Howe e Macquarie.
  AU: [[112, -44, 154.5, -9]],
  // Ilha de Páscoa, Juan Fernández e Desventuradas.
  CL: [[-76.5, -57, -66, -17]],
  // Malpelo. O outro retângulo é o de San Andrés, no quadro.
  CO: [
    [-79.5, -5, -66, 13],
    [-82.5, 12, -81, 14],
  ],
  // Ilha do Coco.
  CR: [[-86.5, 8, -82, 11.5]],
  // Ogasawara. O outro retângulo é o de Okinawa, no quadro.
  JP: [
    [128, 29.5, 146, 46],
    [122, 24, 129, 27.9],
  ],
  // Jan Mayen.
  NO: [[3, 57, 32, 72]],
  // Navassa, no Caribe. As outras ficam no Pacífico.
  UM: [[160, -5, 205, 30]],
  // O Havaí tem ilhas desabitadas a 2 mil quilômetros das principais.
  US: [
    [-130, 24, -66, 50],
    [-190, 50, -129, 72],
    [-161, 18, -154, 23],
  ],
  // Ilha de Aves.
  VE: [[-74, 0, -59, 13]],
  // Ilhas do Príncipe Eduardo.
  ZA: [[16, -35, 34, -22]],
};
