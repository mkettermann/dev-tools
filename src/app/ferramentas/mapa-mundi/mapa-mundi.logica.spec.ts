import {
  agruparPorContinente,
  descrever,
  escolherPrincipal,
  lerMapa,
  Pais,
  textoParaCopiar,
} from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

const PAIS: Pais = {
  id: '1',
  nome: 'Brasil',
  iso2: 'BR',
  iso3: 'BRA',
  num: '76',
  continente: 'América',
  ddi: '+55',
  siscomex: '105',
  sped: '1058',
  pop: '200000',
  km2: '8515767.00',
};

describe('lógica do Mapa-múndi', () => {
  it('lê todos os países do SVG, com nome em português e em ordem', () => {
    const formas = lerMapa(mapa);
    expect(formas).toHaveLength(175);
    expect(formas.filter(({ codigo, nome }) => codigo === nome)).toEqual([]);
    expect(formas[0].nome).toBe('Afeganistão');
    expect(formas.find(({ codigo }) => codigo === 'BR')?.nome).toBe('Brasil');
  });

  it('separa os países pelos continentes da API', () => {
    const grupos = agruparPorContinente(lerMapa(mapa));
    const total = Object.fromEntries(grupos.map((g) => [g.continente, g.formas.length]));
    expect(total).toEqual({ África: 50, América: 32, Ásia: 45, Europa: 41, Oceania: 7 });
  });

  it('mantém o SVG só com o desenho, sem textos, marcadores nem cores', () => {
    expect(mapa).not.toMatch(/<(text|circle)|fill|stroke|style/);
  });

  it('descarta as ilhas que dividem o código com o país', () => {
    const ilha = { ...PAIS, nome: 'Ilha', km2: '741.00' };
    expect(escolherPrincipal([ilha, PAIS])?.nome).toBe('Brasil');
    expect(escolherPrincipal([PAIS, ilha])?.nome).toBe('Brasil');
    expect(escolherPrincipal([])).toBeNull();
  });

  it('descreve o país com números em português e idiomas em ordem', () => {
    const valores = descrever({
      pais: PAIS,
      idiomas: [
        { ordem: 2, oficialidade: false, _lingua: { nome: 'Espanhol' } },
        { ordem: 1, oficialidade: true, _lingua: { nome: 'Português' } },
      ],
      locales: [{ codigo: 'pt-BR' }],
    });
    expect(valores['População']).toBe('Cerca de 200 milhões de habitantes');
    expect(valores['Área']).toBe('8.515.767 km²');
    expect(valores['Idiomas']).toBe('Português (oficial), Espanhol');
    expect(valores['ISO 3166-1 numérico']).toBe('076');
    expect(textoParaCopiar('Brasil', valores)).toMatch(/^Brasil\nContinente: América\n/);
  });

  it.each([
    ['10', 'Cerca de 10 mil habitantes'],
    ['1354000', 'Cerca de 1,354 bilhão de habitantes'],
    ['0', 'Não informado'],
    [null, 'Não informado'],
  ])('formata a população %s', (pop, esperado) => {
    const valores = descrever({ pais: { ...PAIS, pop }, idiomas: [], locales: [] });
    expect(valores['População']).toBe(esperado);
    expect(valores['Idiomas']).toBe('Não informado');
  });
});
