/** Contornos reais das áreas, para o Leaflet. Sem importar nada, porque `scripts/conferir-coordenadas.ts` lê este arquivo no Node. */

/** Lugares com o contorno do OpenStreetMap, sob a licença ODbL. Os outros são do Natural Earth, em domínio público. */
export const DO_OPENSTREETMAP: readonly string[] =
  'AW BL CW GG GI JE MC MF MS NF NU PN SX TK VA'.split(' ');

/** Latitude e longitude, na ordem do Leaflet. */
export type Coordenada = [number, number];

/** Anéis de cada área, pelo código. */
export type Contornos = ReadonlyMap<string, Coordenada[][]>;

/** Lê o formato de `salvarContornos`, em `scripts/desenho.ts`. */
export function lerContornos(texto: string): Contornos {
  const [escala, ...linhas] = texto.trim().split(/\r?\n/);
  return new Map(
    linhas.map((linha) => {
      const [codigo, ...aneis] = linha.split(' ');
      return [codigo, aneis.map((anel) => lerAnel(anel, Number(escala)))];
    }),
  );
}

function lerAnel(texto: string, escala: number): Coordenada[] {
  const numeros: number[] = [];
  let numero = 0;
  let deslocamento = 0;
  for (const caractere of texto) {
    const bits = caractere.charCodeAt(0) - 63;
    numero |= (bits & 31) << deslocamento;
    deslocamento += 5;
    if (bits < 32) {
      numeros.push(numero & 1 ? ~(numero >> 1) : numero >> 1);
      numero = 0;
      deslocamento = 0;
    }
  }
  const anel: Coordenada[] = [];
  let latitude = 0;
  let longitude = 0;
  for (let i = 0; i < numeros.length; i += 2) {
    latitude += numeros[i];
    longitude += numeros[i + 1];
    anel.push([latitude / escala, longitude / escala]);
  }
  return anel;
}

export interface AreaDoPais {
  /** O final do ISO 3166-2, como `B` em `AR-B`, ou o código da fonte. No país sem divisões, o código dele. */
  readonly codigo: string;
  /** Vazio no país sem divisões, como o tipo. */
  readonly nome: string;
  readonly tipo: string;
  /** Número do quadro em que a área aparece, ou zero, se ela fica no lugar real. */
  readonly quadro: number;
  readonly aneis: Coordenada[][];
}

export interface MapaDoPais {
  /** Retângulos do que o mapa mostra, quando há ilhas distantes: oeste, sul, leste e norte. Vazio se mostra tudo. */
  readonly limites: readonly (readonly number[])[];
  readonly areas: readonly AreaDoPais[];
}

/** Lê o formato de `salvarMapa`, em `scripts/mapa-do-pais.ts`. */
export function lerPais(texto: string): MapaDoPais {
  const [cabecalho, ...linhas] = texto.trim().split(/\r?\n/);
  const [escala, ...limites] = cabecalho.split(' ').map(Number);
  return {
    limites: Array.from({ length: limites.length / 4 }, (_, i) => limites.slice(4 * i, 4 * i + 4)),
    areas: linhas.map((linha) => {
      const [codigo, nome, tipo, quadro, aneis] = linha.split('\t');
      return {
        codigo,
        nome,
        tipo,
        quadro: Number(quadro),
        aneis: aneis.split(' ').map((anel) => lerAnel(anel, escala)),
      };
    }),
  };
}

async function baixar(caminho: string, cancelar: AbortSignal): Promise<string> {
  const resposta = await fetch(new URL(caminho, document.baseURI), { signal: cancelar });
  if (!resposta.ok) {
    throw new Error(String(resposta.status));
  }
  return resposta.text();
}

/** Cidades do Brasil, em um arquivo por estado. Vem do próprio site e fica fora do cache do aplicativo. */
export async function abrirContornos(arquivo: string, cancelar: AbortSignal): Promise<Contornos> {
  try {
    return lerContornos(await baixar(`contornos/${arquivo}.txt`, cancelar));
  } catch {
    throw new Error('O mapa de ruas não abriu. Confira sua internet e tente de novo.');
  }
}

/** Um arquivo por país, no cache do aplicativo: abre sem internet. */
export async function abrirPais(pais: string, cancelar: AbortSignal): Promise<MapaDoPais> {
  try {
    return lerPais(await baixar(`mapas/${pais.toLowerCase()}.txt`, cancelar));
  } catch {
    throw new Error('O mapa deste país não abriu. Confira sua internet e tente de novo.');
  }
}
