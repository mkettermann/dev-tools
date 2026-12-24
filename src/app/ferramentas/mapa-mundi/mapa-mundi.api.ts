import { API_MASTERKEY } from '../../catalogo';
import { DadosDoPais, escolherPrincipal, Idioma, Locale, Pais } from './mapa-mundi.logica';

const LIMITE_MS = 15_000;

/** A mensagem é escrita para quem usa a página. */
export class ErroDaApi extends Error {}

const MENSAGENS: Readonly<Record<string, string>> = {
  API_KEY_MISSING: 'A chave da API não foi configurada nesta publicação do site.',
  API_KEY_INVALID: 'A chave da API não é mais válida. Ela pode ter expirado ou sido revogada.',
  API_ORIGIN_DENIED: 'A chave da API não está liberada para o endereço deste site.',
  API_SCOPE_DENIED: 'A chave da API não tem permissão para consultar dados geográficos.',
  SUBSCRIPTION_INACTIVE: 'O acesso à API está suspenso.',
};

/** Devolve `null` quando a API não tem o país. */
export async function consultarPais(
  codigo: string,
  chave: string,
  cancelar: AbortSignal,
): Promise<DadosDoPais | null> {
  if (!chave) {
    throw new ErroDaApi(MENSAGENS['API_KEY_MISSING']);
  }
  const sinal = AbortSignal.any([cancelar, AbortSignal.timeout(LIMITE_MS)]);
  const pais = escolherPrincipal(await listar<Pais>('pais', { iso2: codigo }, chave, sinal));
  if (!pais) {
    return null;
  }
  const [idiomas, locales] = await Promise.all([
    listar<Idioma>('pais-idioma', { pais_id: pais.id }, chave, sinal),
    listar<Locale>('locale', { pais_id: pais.id }, chave, sinal),
  ]);
  return { pais, idiomas, locales };
}

async function listar<T>(
  recurso: string,
  filtros: Record<string, string>,
  chave: string,
  signal: AbortSignal,
): Promise<T[]> {
  let resposta: Response;
  let corpo: { dados?: { itens?: T[] } | null; erros?: string[] };
  try {
    resposta = await fetch(
      `${API_MASTERKEY}/api/publica/v1/${recurso}?${new URLSearchParams({ ...filtros, tamanho: '100' })}`,
      {
        headers: { Authorization: `Bearer ${chave}`, 'X-Pagina-Origem': document.baseURI },
        credentials: 'omit',
        signal,
      },
    );
    corpo = await resposta.json();
  } catch {
    throw new ErroDaApi('A API não respondeu. Confira sua internet e tente de novo.');
  }
  if (resposta.status === 429) {
    const segundos = Number(resposta.headers.get('Retry-After'));
    throw new ErroDaApi(
      `Muitas consultas em pouco tempo. Tente de novo em ${segundos > 0 ? `${segundos} segundos` : 'um minuto'}.`,
    );
  }
  if (!resposta.ok || !corpo.dados?.itens) {
    const conhecido = corpo.erros?.find((erro) => Object.hasOwn(MENSAGENS, erro));
    throw new ErroDaApi(
      conhecido ? MENSAGENS[conhecido] : 'A API teve um problema. Tente de novo em instantes.',
    );
  }
  return corpo.dados.itens;
}
