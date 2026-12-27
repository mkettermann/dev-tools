import { RUAS_OSM } from '../../catalogo';

/** O que todo `ui-mapa-ruas` recebe. */
export const SERVIDOR_DAS_RUAS = {
  servidor: `${RUAS_OSM}/{z}/{x}/{y}.png`,
  atribuicao:
    '<a href="https://leafletjs.com">Leaflet</a> | © colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  /** Sobra página em volta, para rolar com o dedo sem arrastar o mapa. */
  altura: 'min(70vh, 720px)',
} as const;
