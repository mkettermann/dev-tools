/** Contornos reais das áreas, para o Leaflet. Sem importar nada, porque `scripts/conferir-coordenadas.ts` lê este arquivo no Node. */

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

/** Um arquivo por estado, ou por país pequeno. Vem do próprio site e fica fora do cache do aplicativo. */
export async function abrirContornos(arquivo: string, cancelar: AbortSignal): Promise<Contornos> {
  try {
    const resposta = await fetch(new URL(`contornos/${arquivo}.txt`, document.baseURI), {
      signal: cancelar,
    });
    if (!resposta.ok) {
      throw new Error(String(resposta.status));
    }
    return lerContornos(await resposta.text());
  } catch {
    throw new Error('O mapa de ruas não abriu. Confira sua internet e tente de novo.');
  }
}
