import brasil from './mapas/br.svg' with { loader: 'text' };
import monaco from './mapas/mc.svg' with { loader: 'text' };

/** Mapa de cada país, com a primeira divisão oficial dele. As chaves são as de `PAISES_COM_MAPA`. */
export const MAPAS_DE_PAISES: Readonly<Record<string, string>> = { BR: brasil, MC: monaco };

/**
 * Países do tamanho de Curitiba (435 km²) ou menores. Eles têm um mapa só, seguido das ruas do país inteiro, sem um link por
 * divisão.
 */
export const PAISES_PEQUENOS: readonly string[] = ['MC'];

/** Um arquivo por estado, baixado só quando o estado é escolhido. O empacotador exige o caminho escrito por extenso. */
const MAPAS_DE_ESTADOS: Readonly<Record<string, () => Promise<{ default: string }>>> = {
  'BR-AC': () => import('./mapas/br-ac.svg', { with: { loader: 'text' } }),
  'BR-AL': () => import('./mapas/br-al.svg', { with: { loader: 'text' } }),
  'BR-AM': () => import('./mapas/br-am.svg', { with: { loader: 'text' } }),
  'BR-AP': () => import('./mapas/br-ap.svg', { with: { loader: 'text' } }),
  'BR-BA': () => import('./mapas/br-ba.svg', { with: { loader: 'text' } }),
  'BR-CE': () => import('./mapas/br-ce.svg', { with: { loader: 'text' } }),
  'BR-DF': () => import('./mapas/br-df.svg', { with: { loader: 'text' } }),
  'BR-ES': () => import('./mapas/br-es.svg', { with: { loader: 'text' } }),
  'BR-GO': () => import('./mapas/br-go.svg', { with: { loader: 'text' } }),
  'BR-MA': () => import('./mapas/br-ma.svg', { with: { loader: 'text' } }),
  'BR-MG': () => import('./mapas/br-mg.svg', { with: { loader: 'text' } }),
  'BR-MS': () => import('./mapas/br-ms.svg', { with: { loader: 'text' } }),
  'BR-MT': () => import('./mapas/br-mt.svg', { with: { loader: 'text' } }),
  'BR-PA': () => import('./mapas/br-pa.svg', { with: { loader: 'text' } }),
  'BR-PB': () => import('./mapas/br-pb.svg', { with: { loader: 'text' } }),
  'BR-PE': () => import('./mapas/br-pe.svg', { with: { loader: 'text' } }),
  'BR-PI': () => import('./mapas/br-pi.svg', { with: { loader: 'text' } }),
  'BR-PR': () => import('./mapas/br-pr.svg', { with: { loader: 'text' } }),
  'BR-RJ': () => import('./mapas/br-rj.svg', { with: { loader: 'text' } }),
  'BR-RN': () => import('./mapas/br-rn.svg', { with: { loader: 'text' } }),
  'BR-RO': () => import('./mapas/br-ro.svg', { with: { loader: 'text' } }),
  'BR-RR': () => import('./mapas/br-rr.svg', { with: { loader: 'text' } }),
  'BR-RS': () => import('./mapas/br-rs.svg', { with: { loader: 'text' } }),
  'BR-SC': () => import('./mapas/br-sc.svg', { with: { loader: 'text' } }),
  'BR-SE': () => import('./mapas/br-se.svg', { with: { loader: 'text' } }),
  'BR-SP': () => import('./mapas/br-sp.svg', { with: { loader: 'text' } }),
  'BR-TO': () => import('./mapas/br-to.svg', { with: { loader: 'text' } }),
};

export async function abrirMapaDoEstado(pais: string, estado: string): Promise<string> {
  try {
    return (await MAPAS_DE_ESTADOS[`${pais}-${estado}`]()).default;
  } catch {
    throw new Error('O mapa deste estado não abriu. Confira sua internet e recarregue a página.');
  }
}
