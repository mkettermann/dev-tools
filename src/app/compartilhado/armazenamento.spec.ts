import { lerTema } from './armazenamento';

describe('armazenamento', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it.each([
    ['light', 'claro'],
    ['dark', 'escuro'],
    ['claro', 'claro'],
    ['sistema', 'sistema'],
  ])('lê o tema "%s" como "%s" e guarda o nome novo', (guardado, esperado) => {
    localStorage.setItem('dev-tools:tema', guardado);
    expect(lerTema()).toBe(esperado);
    expect(localStorage.getItem('dev-tools:tema')).toBe(esperado);
  });

  it('não guarda nada para quem nunca escolheu', () => {
    expect(lerTema()).toBeNull();
    expect(localStorage.length).toBe(0);
  });
});
