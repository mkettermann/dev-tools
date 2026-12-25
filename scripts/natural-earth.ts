/** Leitura do Natural Earth (domínio público), comum ao Mapa-múndi e aos mapas dos países. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Anel, Ponto } from './desenho.ts';

/** Commit fixo, para o resultado ser sempre o mesmo. */
const COMMIT = 'ca96624a56bd078437bca8184e78163e5039ad19';
const NATURAL_EARTH = `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${COMMIT}/geojson`;

/** As camadas somam 80 MB: o Git ignora esta pasta, e apagá-la só faz o próximo script baixar de novo. */
const COPIA = join(import.meta.dirname, '../node_modules/.cache/natural-earth', COMMIT);

export interface Poligonos<Propriedades> {
  readonly type: 'Feature';
  readonly properties: Propriedades;
  readonly geometry:
    | { readonly type: 'Polygon'; readonly coordinates: readonly Anel[] }
    | { readonly type: 'MultiPolygon'; readonly coordinates: readonly (readonly Anel[])[] };
}

/** Países que seguem a camada com a visão da Ucrânia, que coincide com a da API: Crimeia, Saara Ocidental, Somália e Chipre. */
const DA_VISAO_UCRANIANA = ['CY', 'EH', 'IN', 'MA', 'RU', 'SO', 'UA'];

/** Áreas que o Natural Earth separa, sem código ISO, e o país que fica com elas. */
const AREAS_SEM_CODIGO: Readonly<Record<string, string>> = {
  KNX: 'KR',
  KNZ: 'KP',
  SYU: 'SY',
  USG: 'CU',
};

export async function baixarCamada<Propriedades>(
  camada: string,
): Promise<Poligonos<Propriedades>[]> {
  const arquivo = join(COPIA, `${camada}.geojson`);
  let texto = await readFile(arquivo, 'utf8').catch(() => '');
  if (!texto) {
    const resposta = await fetch(`${NATURAL_EARTH}/ne_10m_${camada}.geojson`);
    if (!resposta.ok) {
      throw new Error(`O Natural Earth respondeu ${resposta.status} na camada ${camada}`);
    }
    texto = await resposta.text();
    await mkdir(COPIA, { recursive: true });
    await writeFile(arquivo, texto);
  }
  return (JSON.parse(texto) as { features: Poligonos<Propriedades>[] }).features;
}

/** Cada lugar da API com a sua área. O mesmo código pode vir em várias partes, unidas depois. */
export async function reunirPaises(
  codigos: readonly string[],
): Promise<Poligonos<{ readonly codigo: string }>[]> {
  type Original = Poligonos<{ readonly ISO_A2_EH: string; readonly GU_A3: string }>;
  // As "map units" separam os territórios que têm código próprio, como a Guiana Francesa.
  const [unidades, visaoUcraniana, paises] = await Promise.all(
    ['admin_0_map_units', 'admin_0_countries_ukr', 'admin_0_countries'].map((camada) =>
      baixarCamada<Original['properties']>(camada),
    ),
  );
  const codigoDe = ({ properties }: Original) =>
    AREAS_SEM_CODIGO[properties.GU_A3] ?? properties.ISO_A2_EH;
  return [
    ...unidades.filter((area) => !DA_VISAO_UCRANIANA.includes(codigoDe(area))),
    ...visaoUcraniana.filter((area) => DA_VISAO_UCRANIANA.includes(codigoDe(area))),
    // As ilhas menores dos Estados Unidos só existem nesta camada.
    ...paises.filter((area) => codigoDe(area) === 'UM'),
  ]
    .filter((area) => codigos.includes(codigoDe(area)))
    .map((area) => ({ ...area, properties: { codigo: codigoDe(area) } }));
}

export function lerAneis({ geometry }: Poligonos<unknown>): readonly Anel[] {
  return geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
}

/** Em km², na esfera de mesma área que a Terra. Desconta os furos. */
export function medirArea({ geometry }: Poligonos<unknown>): number {
  const radianos = Math.PI / 180;
  const medirAnel = (anel: Anel) =>
    Math.abs(
      anel.reduce((soma, [x, y]: Ponto, i) => {
        const [x0, y0] = anel.at(i - 1)!;
        const altura = 2 + Math.sin(y0 * radianos) + Math.sin(y * radianos);
        return soma + (x - x0) * radianos * altura;
      }, 0),
    ) *
    (6371.0072 ** 2 / 2);
  const poligonos = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return poligonos.reduce(
    (total, [fora, ...furos]) =>
      total + medirAnel(fora) - furos.reduce((soma, furo) => soma + medirAnel(furo), 0),
    0,
  );
}
