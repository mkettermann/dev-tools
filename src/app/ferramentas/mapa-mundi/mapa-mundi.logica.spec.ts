import {
  agruparPorContinente,
  caminhoDoPais,
  coordenadasDoPonto,
  descrever,
  lerMapa,
  marcar,
  Pais,
  ROTULOS,
  VIEW_BOX_PLANO,
} from './mapa-mundi.logica';
import { textoParaCopiar } from '../../compartilhado/valores';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

const PAIS: Pais = {
  iso2: 'BR',
  iso3: 'BRA',
  num3: '076',
  iso_oficial: true,
  nome_oficial: 'República Federativa do Brasil',
  capital: 'Brasília',
  continente: 'América',
  sub_regiao: 'América do Sul',
  populacao: 212812405,
  populacao_ano: 2025,
  populacao_fonte: 'Banco Mundial',
  area_km2: 8510420,
  area_fonte: 'Banco Mundial',
  area_criterio: 'total',
  densidade: 25.01,
  moeda: 'BRL',
  ddi: '+55',
  ddi_area: [],
  fusos: ['America/Sao_Paulo', 'America/Noronha', 'America/Bahia'],
  tld: '.br',
  siscomex: '105',
  sped: '1058',
  latitude: -14,
  longitude: -53,
  _idiomas: [{ ordem: 1, nome: 'Português', tipo: 'oficial_nacional' }],
  _localidades: [{ codigo: 'pt-BR' }],
};

describe('lógica do Mapa-múndi', () => {
  it('lê os 250 lugares da API, todos com desenho, nome em português e em ordem', () => {
    const formas = lerMapa(mapa);
    expect(formas).toHaveLength(250);
    expect(new Set(formas.map(({ codigo }) => codigo)).size).toBe(250);
    expect(formas.filter(({ codigo, nome }) => codigo === nome)).toEqual([]);
    expect(formas[0].nome).toBe('Afeganistão');
    expect(formas.find(({ codigo }) => codigo === 'BR')?.nome).toBe('Brasil');
  });

  it('separa os países pelos continentes da API', () => {
    const grupos = agruparPorContinente(lerMapa(mapa));
    const total = Object.fromEntries(grupos.map((g) => [g.nome, g.formas.length]));
    expect(total).toEqual({
      África: 59,
      América: 55,
      Antártida: 4,
      Ásia: 50,
      Europa: 53,
      Oceania: 29,
    });
  });

  it('busca tudo em uma consulta', () => {
    expect(caminhoDoPais('BR')).toMatch(
      /^pais\/codigo\/BR\?incluir=idiomas,localidades&campos=iso2,iso3,num3,/,
    );
  });

  it('mantém o SVG só com o desenho, sem textos, marcadores nem cores', () => {
    expect(mapa).not.toMatch(/<(text|circle)|fill|stroke|style/);
  });

  it('marca com um ponto só os lugares pequenos demais para se ver', () => {
    const lugares = new Map(lerMapa(mapa).map((lugar) => [lugar.codigo, lugar]));
    const coordenadas = (codigo: string) => {
      const ponto = marcar(lugares.get(codigo)!);
      return ponto && coordenadasDoPonto(ponto);
    };
    expect(coordenadas('SG')?.latitude).toBeCloseTo(1.35, 1);
    expect(coordenadas('SG')?.longitude).toBeCloseTo(103.8, 1);
    expect(coordenadas('VA')?.latitude).toBeCloseTo(41.9, 1);
    expect(coordenadas('VA')?.longitude).toBeCloseTo(12.45, 1);
    // A oeste do antimeridiano do mapa, o lugar dá a volta e aparece à direita.
    expect(marcar(lugares.get('WS')!)?.x).toBeGreaterThan(40_000);
    for (const codigo of ['BR', 'AQ', 'PT', 'JM', 'FJ']) {
      expect(coordenadas(codigo), codigo).toBeUndefined();
    }
  });

  it('usa no mapa plano a mesma área do SVG', () => {
    expect(mapa).toContain(`viewBox="${VIEW_BOX_PLANO}"`);
  });

  it('descreve o país com números em português', () => {
    const valores = descrever(PAIS);
    expect(Object.keys(valores)).toEqual([...ROTULOS]);
    expect(valores['População']).toBe('212.812.405 habitantes em 2025 (Banco Mundial)');
    expect(valores['Área']).toBe('8.510.420 km² (Banco Mundial)');
    expect(valores['Densidade']).toBe('25,01 habitantes por km²');
    expect(valores['Idiomas']).toBe('Português (oficial)');
    expect(valores['Moeda']).toMatch(/^real brasileiro \(BRL\)$/i);
    expect(valores['Fusos horários hoje']).toBe('UTC−03:00, UTC−02:00');
    expect(valores['ISO 3166-1 numérico']).toBe('076');
    expect(textoParaCopiar('Brasil', ROTULOS, valores)).toMatch(
      /^Brasil\nNome oficial: República Federativa do Brasil\n/,
    );
  });

  it('agrupa os idiomas pelo tipo, sem esconder um tipo desconhecido', () => {
    const _idiomas = [
      { ordem: 5, nome: 'Outro', tipo: 'novo' },
      { ordem: 4, nome: 'Romanche', tipo: 'oficial_regional' },
      { ordem: 2, nome: 'Francês', tipo: 'oficial_nacional' },
      { ordem: 1, nome: 'Alemão', tipo: 'oficial_nacional' },
    ];
    expect(descrever({ ...PAIS, _idiomas })['Idiomas']).toBe(
      'Alemão, Francês (oficiais); Romanche (oficial em parte do território); Outro',
    );
  });

  it('mostra os códigos de área, o horário de verão e os códigos fora da ISO', () => {
    const pais: Pais = {
      ...PAIS,
      iso2: 'XK',
      iso_oficial: false,
      ddi: '+1',
      ddi_area: ['787', '939'],
      fusos: ['Europe/London', 'Fuso/Inexistente'],
    };
    const inverno = descrever(pais, new Date('2026-01-15T12:00:00Z'));
    expect(inverno['DDI']).toBe('+1 787, +1 939');
    expect(inverno['ISO 3166-1 alfa-2']).toBe('XK (uso comum, fora da ISO)');
    expect(inverno['Fusos horários hoje']).toBe('UTC+00:00');
    const verao = descrever(pais, new Date('2026-07-15T12:00:00Z'));
    expect(verao['Fusos horários hoje']).toBe('UTC+01:00');
  });

  it('distingue lugar desabitado de dado que falta', () => {
    const deserto = descrever({ ...PAIS, populacao: 0, populacao_ano: null, densidade: 0 });
    expect(deserto['População']).toBe('Sem população permanente');
    expect(deserto['Densidade']).toBe('0 habitantes por km²');
    const vazio = descrever({
      ...PAIS,
      populacao: null,
      area_km2: null,
      densidade: null,
      capital: null,
      moeda: null,
      fusos: [],
      _idiomas: [],
      _localidades: [],
    });
    const semDado = Object.values(vazio).filter((valor) => valor === 'Não informado');
    expect(semDado).toHaveLength(9);
  });
});
