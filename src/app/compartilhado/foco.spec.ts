import { ElementRef } from '@angular/core';
import { devolverFoco } from './foco';

describe('devolverFoco', () => {
  let seletor: HTMLElement;
  let campo: HTMLInputElement;
  const abrir = vi.fn();

  beforeEach(() => {
    abrir.mockClear();
    seletor = document.createElement('div');
    campo = document.createElement('input');
    campo.addEventListener('keyup', abrir);
    seletor.append(campo);
    document.body.append(seletor);
  });
  afterEach(() => seletor.remove());

  const tecla = (tipo: string, key: string) =>
    campo.dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true }));

  it('pelo teclado, foca o campo e ignora só a soltura do mesmo Enter', () => {
    devolverFoco(new MouseEvent('click', { detail: 0 }), new ElementRef(seletor));
    expect(document.activeElement).toBe(campo);
    tecla('keyup', 'Enter');
    expect(abrir).not.toHaveBeenCalled();
    tecla('keydown', 'Enter');
    tecla('keyup', 'Enter');
    expect(abrir).toHaveBeenCalledOnce();
  });

  it('com Espaço, que não deixa tecla pendente, o próximo Enter funciona', () => {
    devolverFoco(new MouseEvent('click', { detail: 0 }), new ElementRef(seletor));
    tecla('keydown', 'Enter');
    tecla('keyup', 'Enter');
    expect(abrir).toHaveBeenCalledOnce();
  });

  it('com o mouse, não mexe no foco', () => {
    devolverFoco(new MouseEvent('click', { detail: 1 }), new ElementRef(seletor));
    expect(document.activeElement).not.toBe(campo);
  });
});
