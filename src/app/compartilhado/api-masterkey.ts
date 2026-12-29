import { API_MASTERKEY } from '../catalogo';

const LIMITE_MS = 15_000;

/** A mensagem é escrita para quem usa a página. */
export class ErroDaApi extends Error {
  constructor(
    mensagem: string,
    /** Código da API, como `API_QUERY_INVALID`, para a ferramenta que tiver uma explicação melhor. */
    readonly codigo = '',
  ) {
    super(mensagem);
  }
}

const MENSAGENS: Readonly<Record<string, string>> = {
  API_KEY_MISSING: 'A chave da API não foi configurada nesta publicação do site.',
  API_KEY_INVALID: 'A chave da API não é mais válida. Ela pode ter expirado ou sido revogada.',
  API_ORIGIN_DENIED: 'A chave da API não está liberada para o endereço deste site.',
  API_SCOPE_DENIED: 'A chave da API não tem permissão para esta consulta.',
  SUBSCRIPTION_INACTIVE: 'O acesso à API está suspenso.',
};

/**
 * Consulta um registro da API pública, como `estado/codigo/PR`. Devolve `null` quando ele não existe.
 * Informe `limiteMs` só se a própria API puder demorar mais que o padrão.
 */
export async function consultarApi<T>(
  caminho: string,
  chave: string,
  cancelar: AbortSignal,
  limiteMs = LIMITE_MS,
): Promise<T | null> {
  if (!chave) {
    throw new ErroDaApi(MENSAGENS['API_KEY_MISSING']);
  }
  const sinal = AbortSignal.any([cancelar, AbortSignal.timeout(limiteMs)]);
  let resposta: Response;
  let corpo: { dados?: T | null; erros?: string[] };
  try {
    resposta = await fetch(`${API_MASTERKEY}/api/publica/v1/${caminho}`, {
      headers: { Authorization: `Bearer ${chave}`, 'X-Pagina-Origem': document.baseURI },
      credentials: 'omit',
      signal: sinal,
    });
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
  if (resposta.status === 404 && corpo.erros?.includes('NOT_FOUND')) {
    return null;
  }
  if (!resposta.ok || !corpo.dados) {
    const conhecido = corpo.erros?.find((erro) => Object.hasOwn(MENSAGENS, erro));
    throw new ErroDaApi(
      conhecido ? MENSAGENS[conhecido] : 'A API teve um problema. Tente de novo em instantes.',
      corpo.erros?.[0],
    );
  }
  return corpo.dados;
}
