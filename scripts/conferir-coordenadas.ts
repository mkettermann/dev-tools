/**
 * Confere se a sede de cada município, na API MasterKey, fica dentro do contorno que o Mapa do país mostra. Rode com
 * `npm run conferir-coordenadas` depois de `npm run mapas` ou de uma mudança nas coordenadas da API.
 * Precisa da chave `MK-DEV-TOOLS-TEST-DEV`, de servidor: as outras só funcionam no navegador.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { API_MASTERKEY } from '../src/app/catalogo.ts';
import { type Coordenada, lerContornos } from '../src/app/ferramentas/mapa-pais/contornos.ts';
import { lerChave, temFormatoDeChave } from './chave.ts';
import { PASTA_DOS_CONTORNOS } from './desenho.ts';

/** Em metros. A API arredonda a coordenada, e o contorno é simplificado: perto da divisa, isso não é erro. */
const MARGEM = 100;

const chave = lerChave('MK-DEV-TOOLS-TEST-DEV');
if (!temFormatoDeChave(chave)) {
  console.error('Cadastre no .env a chave MK-DEV-TOOLS-TEST-DEV, de servidor (mk_...).');
  process.exit(1);
}

interface Cidade {
  readonly num: string;
  readonly nome: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
}

async function baixarCidades(): Promise<Cidade[]> {
  const cidades: Cidade[] = [];
  for (let pagina = 1; ; pagina++) {
    const resposta = await fetch(
      `${API_MASTERKEY}/api/publica/v1/cidade?campos=num,nome,latitude,longitude&tamanho=100&pagina=${pagina}`,
      { headers: { Authorization: `Bearer ${chave}` } },
    );
    if (!resposta.ok) {
      throw new Error(`A API respondeu ${resposta.status} na página ${pagina}.`);
    }
    const { dados } = (await resposta.json()) as { dados: { itens: Cidade[]; total: number } };
    cidades.push(...dados.itens);
    if (cidades.length >= dados.total || !dados.itens.length) {
      return cidades;
    }
  }
}

/** Zero dentro da área. Fora, a distância em metros até a borda. */
function distancia(aneis: readonly Coordenada[][], latitude: number, longitude: number): number {
  const metros = 111_195;
  const reducao = Math.cos((latitude * Math.PI) / 180);
  let dentro = false;
  let menor = Infinity;
  for (const anel of aneis) {
    anel.forEach((ponto, i) => {
      const anterior = anel.at(i - 1)!;
      const [ax, ay] = [(anterior[1] - longitude) * reducao, anterior[0] - latitude];
      const [bx, by] = [(ponto[1] - longitude) * reducao, ponto[0] - latitude];
      if (ay > 0 !== by > 0 && ax - (ay * (bx - ax)) / (by - ay) > 0) {
        dentro = !dentro;
      }
      const [dx, dy] = [bx - ax, by - ay];
      const parte = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      menor = Math.min(menor, Math.hypot(ax + parte * dx, ay + parte * dy));
    });
  }
  return dentro ? 0 : menor * metros;
}

const contornos = new Map<string, Coordenada[][]>();
for (const arquivo of await readdir(PASTA_DOS_CONTORNOS)) {
  if (arquivo.startsWith('br-')) {
    const texto = await readFile(join(PASTA_DOS_CONTORNOS, arquivo), 'utf8');
    lerContornos(texto).forEach((aneis, codigo) => contornos.set(codigo, aneis));
  }
}

const cidades = await baixarCidades();
let dentro = 0;
let falhas = Math.abs(contornos.size - cidades.length);
for (const { num, nome, latitude, longitude } of cidades) {
  const aneis = contornos.get(num);
  if (!aneis || latitude === null || longitude === null) {
    console.log(`${num} ${nome}: sem ${aneis ? 'coordenada' : 'contorno'}`);
    falhas++;
    continue;
  }
  const metros = distancia(aneis, latitude, longitude);
  if (metros === 0) {
    dentro++;
  } else {
    console.log(
      `${num} ${nome}: ${Math.round(metros)} m fora da borda (${latitude}, ${longitude})`,
    );
    falhas += metros > MARGEM ? 1 : 0;
  }
}
console.log(`${dentro} de ${cidades.length} sedes dentro do contorno. Falhas: ${falhas}.`);
process.exitCode = falhas ? 1 : 0;
