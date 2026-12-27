import {
  CIDADE_UNICA,
  caminhoDaCidade,
  caminhoDoEstado,
  Cidade,
  criarLink,
  descreverCidade,
  descreverDivisao,
  descreverEstado,
  Estado,
  lerLink,
  lerMapa,
  listar,
  ROTULOS_DA_CIDADE,
  ROTULOS_DO_ESTADO,
} from './mapa-pais.logica';
import { abrirMapaDoEstado, MAPA_DO_BRASIL } from './mapas';

const ESTADO: Estado = {
  uf: 'PR',
  num: '41',
  regiao: 'Sul',
  populacao: 11952456,
  populacao_ano: 2026,
  populacao_fonte: 'IBGE, estimativas da população (tabela 6579)',
  area_km2: 199298.981,
  densidade: 59.97,
  gentilico: 'paranaense',
  ddds: [41, 42],
  fusos: ['America/Sao_Paulo'],
  _capital: { nome: 'Curitiba' },
};

const CIDADE: Cidade = {
  num: '4106902',
  populacao: 1832183,
  populacao_ano: 2026,
  populacao_fonte: null,
  area_km2: null,
  densidade: null,
  gentilico: 'curitibano',
  is_capital: true,
  ddd: 41,
  fuso: 'America/Sao_Paulo',
  regiao_imediata: 'Curitiba',
  regiao_intermediaria: 'Curitiba',
  siafi: '7535',
  latitude: -25.4133,
  longitude: -49.2679,
  nomes_anteriores: [],
};

describe('lógica do Mapa do país', () => {
  it('cria e lê o link de cada passo, e recusa os outros', () => {
    for (const link of [
      'regiao-PR',
      'estado-PR',
      'pais-MC',
      'cidade-PR-4106902',
      'divisao-B',
      'divisao-09',
      'divisao-ARG-1309',
    ]) {
      expect(criarLink(lerLink(link)!)).toBe(link);
    }
    for (const link of [
      null,
      '',
      'conteudo',
      'estado-pr',
      'estado-PR-1',
      'cidade-PR',
      'xestado-PR',
      'divisao-',
      'divisao-b',
      'divisao-B-',
    ]) {
      expect(lerLink(link)).toBeNull();
    }
  });

  it('lê os 27 estados nas cinco regiões', () => {
    const mapa = lerMapa(MAPA_DO_BRASIL);
    const total: Record<string, number> = {};
    mapa.regioes.forEach(({ grupo }) => (total[grupo!] = (total[grupo!] ?? 0) + 1));
    expect(total).toEqual({
      Norte: 7,
      Nordeste: 9,
      Sudeste: 4,
      Sul: 3,
      'Centro-Oeste': 4,
    });
    expect(mapa.caixas.size).toBe(5);
    mapa.caixas.forEach((caixa) => expect(caixa).toMatch(/^\d+ \d+ \d+ \d+$/));
    expect(listar(mapa)[0]).toEqual({ k: 'AC', v: 'Acre' });
  });

  it('abre o mapa de cada estado, com os 5571 municípios no estado certo', async () => {
    const codigos = new Set<string>();
    const prefixos = new Set<string>();
    for (const { k } of listar(lerMapa(MAPA_DO_BRASIL))) {
      const unica = CIDADE_UNICA[k];
      const cidades = unica ? [unica] : listar(lerMapa(await abrirMapaDoEstado('BR', k)));
      expect(new Set(cidades.map((cidade) => cidade.k.slice(0, 2))).size).toBe(1);
      prefixos.add(cidades[0].k.slice(0, 2));
      cidades.forEach((cidade) => codigos.add(cidade.k));
    }
    expect(prefixos.size).toBe(27);
    expect(codigos.size).toBe(5571);
  });

  it('põe Fernando de Noronha em um quadro', async () => {
    expect(lerMapa(await abrirMapaDoEstado('BR', 'PE')).quadro).toMatch(/^M\d/);
    const parana = lerMapa(await abrirMapaDoEstado('BR', 'PR'));
    expect(parana.quadro).toBeNull();
    expect(listar(parana)).toContainEqual({ k: '4106902', v: 'Curitiba' });
  });

  it('avisa quando o mapa do estado não abre', async () => {
    await expect(abrirMapaDoEstado('BR', 'XX')).rejects.toThrow('não abriu');
  });

  it('pede à API só o que a tela mostra', () => {
    expect(caminhoDoEstado('PR')).toMatch(/^estado\/codigo\/PR\?incluir=capital&campos=num,/);
    expect(caminhoDaCidade('4106902')).toMatch(/^cidade\/codigo\/4106902\?campos=num,/);
  });

  it('descreve a divisão de outro país, com ou sem código oficial', () => {
    expect(descreverDivisao({ codigo: 'B', tipo: 'Província' }, 'AR', 'Argentina')).toEqual({
      Tipo: 'Província',
      País: 'Argentina',
      'ISO 3166-2': 'AR-B',
    });
    const semCodigo = descreverDivisao({ codigo: 'ARG-1309', tipo: '' }, 'AR', 'Argentina');
    expect(semCodigo['ISO 3166-2']).toBe('Sem código');
    expect(semCodigo['Tipo']).toBe('Não informado');
  });

  it('descreve o estado', () => {
    const valores = descreverEstado(ESTADO);
    expect(Object.keys(valores)).toEqual([...ROTULOS_DO_ESTADO]);
    expect(valores['População']).toBe(
      '11.952.456 habitantes em 2026 (IBGE, estimativas da população)',
    );
    expect(valores['Área']).toBe('199.298,98 km²');
    expect(valores['Capital']).toBe('Curitiba');
    expect(valores['DDDs']).toBe('41, 42');
    expect(valores['Fusos horários hoje']).toBe('UTC−03:00');
    expect(descreverEstado({ ...ESTADO, _capital: null })['Capital']).toBe('Não informado');
  });

  it('descreve a cidade, também com dados que faltam', () => {
    const valores = descreverCidade(CIDADE);
    expect(Object.keys(valores)).toEqual([...ROTULOS_DA_CIDADE]);
    expect(valores['Capital do estado']).toBe('Sim');
    expect(valores['Área']).toBe('Não informado');
    expect(valores['Latitude e longitude da sede']).toBe('-25.4133, -49.2679');
    expect(valores['Nomes anteriores']).toBe('Nenhum registrado');
  });
});
