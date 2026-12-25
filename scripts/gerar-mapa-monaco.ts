/**
 * Baixa do OpenStreetMap os bairros de Mônaco e gera o SVG e os contornos da ferramenta Mapa do país. Rode com
 * `npm run mapa-monaco` só quando a divisão mudar: nem o build nem o site consultam o Overpass.
 *
 * São os 7 bairros e os 2 setores reservados da Ordonnance Souveraine nº 4.481, de 2013.
 */
import { mkdir } from 'node:fs/promises';
import {
  type Anel,
  type Area,
  desenhar,
  enquadrar,
  PASTA_DOS_CONTORNOS,
  PASTA_DOS_MAPAS,
  type Ponto,
  projetar,
  salvar,
  salvarContornos,
} from './desenho.ts';

const OVERPASS = 'https://overpass-api.de/api/interpreter';

/** Códigos ISO 3166-2, com a grafia do governo de Mônaco. */
const BAIRROS: Readonly<Record<string, string>> = {
  'MC-CO': 'La Condamine',
  'MC-FO': 'Fontvieille',
  'MC-JE': 'Jardin Exotique',
  'MC-LA': 'Larvotto',
  'MC-MC': 'Monte-Carlo',
  'MC-MG': 'Les Moneghetti',
  'MC-MO': 'Monaco-Ville',
  'MC-SD': 'Ravin de Sainte-Dévote',
  'MC-VR': 'La Rousse',
};

/** Cinco casas decimais, cerca de um metro: o país inteiro tem 3 km. */
const ESCALA = 100_000;

interface Relacao {
  readonly tags: Readonly<Record<string, string>>;
  readonly members: readonly {
    readonly type: string;
    readonly role: string;
    readonly geometry?: readonly { readonly lat: number; readonly lon: number }[];
  }[];
}

/** O OpenStreetMap divide o contorno em trechos fora de ordem: junta pelas pontas até fechar cada anel. */
function juntar({ tags, members }: Relacao): Anel[] {
  const trechos = members
    .filter(({ type, role }) => type === 'way' && role === 'outer')
    .map(({ geometry = [] }) => geometry.map(({ lon, lat }): Ponto => [lon, lat]));
  const iguais = (a: Ponto, b: Ponto) => a[0] === b[0] && a[1] === b[1];
  const aneis: Anel[] = [];
  while (trechos.length) {
    const anel = [...trechos.shift()!];
    while (!iguais(anel[0], anel.at(-1)!)) {
      const fim = anel.at(-1)!;
      const i = trechos.findIndex((t) => iguais(t[0], fim) || iguais(t.at(-1)!, fim));
      if (i < 0) {
        throw new Error(`O contorno de ${tags['name']} não fecha.`);
      }
      const [trecho] = trechos.splice(i, 1);
      anel.push(...(iguais(trecho[0], fim) ? trecho : [...trecho].reverse()).slice(1));
    }
    aneis.push(anel);
  }
  return aneis;
}

const consulta = `[out:json][timeout:60];area["ISO3166-1"="MC"][admin_level=2]->.pais;
relation(area.pais)[boundary=administrative]["ISO3166-2"~"^MC-"];out geom;`;
const resposta = await fetch(OVERPASS, {
  method: 'POST',
  headers: { 'User-Agent': 'gerador-de-mapas' },
  body: new URLSearchParams({ data: consulta }),
});
if (!resposta.ok) {
  throw new Error(`O Overpass respondeu ${resposta.status}. Tente de novo em alguns minutos.`);
}
const { elements } = (await resposta.json()) as { elements: Relacao[] };
const areas = elements
  .map((relacao): Area => ({ codigo: relacao.tags['ISO3166-2'], aneis: juntar(relacao) }))
  .sort((a, b) => a.codigo.localeCompare(b.codigo));
if (areas.map(({ codigo }) => codigo).join() !== Object.keys(BAIRROS).join()) {
  throw new Error(`Os bairros não são os esperados: ${areas.map(({ codigo }) => codigo)}`);
}

await mkdir(PASTA_DOS_MAPAS, { recursive: true });
await mkdir(PASTA_DOS_CONTORNOS, { recursive: true });
const mapa = enquadrar(projetar(areas));
await salvar(
  'mc',
  `viewBox="0 0 ${mapa.largura} ${mapa.altura}"`,
  mapa.areas.map(
    ({ codigo, aneis }) =>
      `<path data-code="${codigo}" data-nome="${BAIRROS[codigo]}" d="${desenhar(codigo, aneis)}"/>`,
  ),
);
await salvarContornos('mc', ESCALA, areas);
