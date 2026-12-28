import { codificar, converter, decodificar } from './base64.logica';

const texto = (valor: string) => ({ tipo: 'texto', texto: valor });

describe('base64.logica', () => {
  // Vetores da RFC 4648, seção 10.
  it.each([
    ['f', 'Zg=='],
    ['fo', 'Zm8='],
    ['foo', 'Zm9v'],
    ['foob', 'Zm9vYg=='],
    ['fooba', 'Zm9vYmE='],
    ['foobar', 'Zm9vYmFy'],
    ['Olá, ação! 🚀', 'T2zDoSwgYcOnw6NvISDwn5qA'],
  ])('converte %s nos dois sentidos', (original, base64) => {
    expect(codificar(original)).toBe(base64);
    expect(decodificar(base64)).toEqual(texto(original));
  });

  it('gera a variante para URL e lê as duas', () => {
    expect(codificar('~~?~~>')).toBe('fn4/fn4+');
    expect(codificar('~~?~~>', true)).toBe('fn4_fn4-');
    expect(codificar('f', true)).toBe('Zg');
    for (const base64 of ['fn4/fn4+', 'fn4_fn4-']) {
      expect(decodificar(base64)).toEqual(texto('~~?~~>'));
    }
    expect(decodificar('Zg')).toEqual(texto('f'));
  });

  it('mantém espaços, quebras de linha e BOM do texto', () => {
    for (const original of [' a\r\nb\n', '\uFEFFa', '\t']) {
      expect(decodificar(codificar(original))).toEqual(texto(original));
    }
  });

  it('converte textos grandes', () => {
    const grande = 'ação '.repeat(100_000);
    expect(decodificar(codificar(grande))).toEqual(texto(grande));
  });

  it('ignora espaços, quebras de linha e o prefixo data:', () => {
    expect(decodificar(' Zm9v\r\n YmFy ')).toEqual(texto('foobar'));
    expect(decodificar('data:text/plain;charset=utf-8;base64,Zm9v')).toEqual(texto('foo'));
  });

  it.each([
    ['Zm9v!', '“!”'],
    ['Zm9vYç', '“ç”'],
    ['Zm9v🚀', '“🚀”'],
    ['Zm9vY', 'incompleto'],
    ['Zg=v', 'incompleto'],
    ['/9j/4A==', 'não é um texto'],
  ])('explica o erro de %s', (base64, mensagem) => {
    expect(decodificar(base64)).toEqual({
      tipo: 'erro',
      mensagem: expect.stringContaining(mensagem),
    });
  });

  it('não tem resultado sem texto', () => {
    expect(converter('', 'codificar', false)).toEqual({ tipo: 'vazio' });
    expect(converter(' \n', 'decodificar', false)).toEqual({ tipo: 'vazio' });
    expect(converter(' ', 'codificar', false)).toEqual(texto('IA=='));
  });
});
