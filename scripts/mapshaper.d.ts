/** O pacote não traz tipos: só o que os scripts dos mapas usam. */
declare module 'mapshaper' {
  const mapshaper: {
    applyCommands(
      comandos: string,
      entrada: Readonly<Record<string, unknown>>,
    ): Promise<Record<string, string | Uint8Array>>;
  };
  export default mapshaper;
}
