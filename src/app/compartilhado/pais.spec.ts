import { caminhoDoPais, descreverPais, Pais, ROTULOS_DO_PAIS } from './pais';
import { textoParaCopiar } from './valores';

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

describe('dados do país', () => {
  it('busca tudo em uma consulta', () => {
    expect(caminhoDoPais('BR')).toMatch(
      /^pais\/codigo\/BR\?incluir=idiomas,localidades&campos=iso2,iso3,num3,/,
    );
  });

  it('descreve o país com números em português', () => {
    const valores = descreverPais(PAIS);
    expect(Object.keys(valores)).toEqual([...ROTULOS_DO_PAIS]);
    expect(valores['População']).toBe('212.812.405 habitantes em 2025 (Banco Mundial)');
    expect(valores['Área']).toBe('8.510.420 km² (Banco Mundial)');
    expect(valores['Densidade']).toBe('25,01 habitantes por km²');
    expect(valores['Idiomas']).toBe('Português (oficial)');
    expect(valores['Moeda']).toMatch(/^real brasileiro \(BRL\)$/i);
    expect(valores['Fusos horários hoje']).toBe('UTC−03:00, UTC−02:00');
    expect(valores['ISO 3166-1 numérico']).toBe('076');
    expect(textoParaCopiar('Brasil', ROTULOS_DO_PAIS, valores)).toMatch(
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
    expect(descreverPais({ ...PAIS, _idiomas })['Idiomas']).toBe(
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
    const inverno = descreverPais(pais, new Date('2026-01-15T12:00:00Z'));
    expect(inverno['DDI']).toBe('+1 787, +1 939');
    expect(inverno['ISO 3166-1 alfa-2']).toBe('XK (uso comum, fora da ISO)');
    expect(inverno['Fusos horários hoje']).toBe('UTC+00:00');
    const verao = descreverPais(pais, new Date('2026-07-15T12:00:00Z'));
    expect(verao['Fusos horários hoje']).toBe('UTC+01:00');
  });

  it('distingue lugar desabitado de dado que falta', () => {
    const deserto = descreverPais({ ...PAIS, populacao: 0, populacao_ano: null, densidade: 0 });
    expect(deserto['População']).toBe('Sem população permanente');
    expect(deserto['Densidade']).toBe('0 habitantes por km²');
    const vazio = descreverPais({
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
