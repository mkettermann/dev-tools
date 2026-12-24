/** Chave pública da API MasterKey, trocada pelo valor real no build por `scripts/ng.ts`. Vazia se não houver. */
declare const MASTERKEY_CHAVE: string;

declare module '*.svg' {
  const conteudo: string;
  export default conteudo;
}
