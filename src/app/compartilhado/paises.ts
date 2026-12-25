const NOMES = new Intl.DisplayNames(['pt-BR'], { type: 'region' });

/** Países que a ferramenta Mapa do país já desenha, em ISO 3166-1 alfa-2. */
export const PAISES_COM_MAPA: readonly string[] = (
  'AE AF AL AM AO AR AT AU AZ BA BD BE BF BG BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN ' +
  'CO CR CU CV CY CZ DE DJ DK DO DZ EC EE EG ER ES ET FI FJ FR GA GB GE GH GL GM GN GQ GR GT GW GY HN ' +
  'HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KP KR KW KZ LA LB LK LR LS LT LU LV LY MA MC ' +
  'MD ME MG MK ML MM MN MR MW MX MY MZ NA NC NE NG NI NL NO NP NZ OM PA PE PF PG PH PK PL PS PT PY QA ' +
  'RO RS RU RW SA SB SD SE SG SI SK SL SN SO SR SS ST SV SY SZ TD TF TG TH TJ TL TM TN TR TT TW TZ UA ' +
  'UG US UY UZ VE VN VU WS XK YE ZA ZM ZW'
).split(' ');

/** Nome em português, que vem do navegador e não depende da API. */
export function nomeDoPais(codigo: string): string {
  return NOMES.of(codigo) ?? codigo;
}
