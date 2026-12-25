/** Chave pública da API MasterKey, trocada pelo valor real no build por `scripts/ng.ts`. Vazia se não houver. */
declare const MASTERKEY_CHAVE: string;

declare module '*.svg' {
  const conteudo: string;
  export default conteudo;
}

/** O formato que o empacotador aceita sem aviso. Os tipos são os do pacote. */
declare module 'leaflet/dist/leaflet-src.esm.js' {
  export * from 'leaflet';
}

declare module 'leaflet/dist/leaflet.css' {
  const conteudo: string;
  export default conteudo;
}
