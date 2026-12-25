import { ICONES_FONTE } from '@masterkeymaterial/ui';
import { rotasDeFerramentas } from './app.routes';
import {
  agruparPorCategoria,
  buscarFerramentas,
  CATALOGO,
  Ferramenta,
  mesPorExtenso,
} from './catalogo';

const ficticias: Ferramenta[] = [
  {
    slug: 'a',
    titulo: 'Codificação',
    descricao: '',
    icone: 'x',
    categoria: 'Um',
    palavrasChave: ['texto'],
  },
  {
    slug: 'b',
    titulo: 'Relógio',
    descricao: '',
    icone: 'x',
    categoria: 'Dois',
    palavrasChave: ['hora', 'data'],
  },
  { slug: 'c', titulo: 'Cores', descricao: '', icone: 'x', categoria: 'Um', palavrasChave: [] },
];

describe('catálogo', () => {
  it('tem exatamente uma rota por ferramenta', () => {
    expect(rotasDeFerramentas.map(({ path }) => path).sort()).toEqual(
      CATALOGO.map(({ slug }) => slug).sort(),
    );
  });

  it('usa slugs únicos e seguros para URL', () => {
    const slugs = CATALOGO.map(({ slug }) => slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
  });

  it('mostra o mês da atualização por extenso', () => {
    expect(mesPorExtenso('2026-01')).toBe('janeiro de 2026');
    CATALOGO.forEach(({ atualizadaEm }) =>
      expect(atualizadaEm ?? '2026-01').toMatch(/^\d{4}-(0[1-9]|1[0-2])$/),
    );
  });

  it('usa ícones que existem na biblioteca', () => {
    CATALOGO.forEach(({ icone }) => expect(ICONES_FONTE).toContain(icone));
  });

  it('agrupa por categoria mantendo a ordem', () => {
    expect(
      agruparPorCategoria(ficticias).map((g) => [
        g.categoria,
        g.ferramentas.map(({ slug }) => slug),
      ]),
    ).toEqual([
      ['Um', ['a', 'c']],
      ['Dois', ['b']],
    ]);
  });

  it.each([
    ['', ['a', 'b', 'c']],
    ['codificacao', ['a']],
    ['  RELÓGIO ', ['b']],
    ['data hora', ['b']],
    ['hora cores', []],
  ])('busca "%s"', (busca, esperado) => {
    expect(buscarFerramentas(ficticias, busca).map(({ slug }) => slug)).toEqual(esperado);
  });
});
