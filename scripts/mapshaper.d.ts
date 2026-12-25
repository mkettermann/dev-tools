/** O pacote não traz tipos: só o que `gerar-mapa-mundi.ts` usa. */
declare module 'mapshaper' {
  const mapshaper: {
    applyCommands(
      comandos: string,
      entrada: Readonly<Record<string, unknown>>,
    ): Promise<Record<string, string | Uint8Array>>;
  };
  export default mapshaper;
}
