import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Inicio } from './inicio';

async function criar() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Inicio);
  await fixture.whenStable();
  return { fixture, elemento: fixture.nativeElement as HTMLElement };
}

describe('Inicio', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('fixa a ferramenta no topo e guarda só o slug', async () => {
    const { fixture, elemento } = await criar();
    elemento.querySelector<HTMLElement>('ui-card button')!.click();
    await fixture.whenStable();
    expect(elemento.querySelector('h2')?.textContent).toBe('Fixadas');
    expect({ ...localStorage }).toEqual({ 'dev-tools:fixadas': '["jwt"]' });
  });

  it('mantém o foco no botão de fixar quando o cartão muda de lugar', async () => {
    const { fixture, elemento } = await criar();
    document.body.append(elemento);
    elemento.querySelector<HTMLElement>('ui-card button')!.click();
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Fixar Decodificador de JWT');
  });

  it.each(['{', '{"a":1}', '["não-existe"]'])('ignora fixadas inválidas: %s', async (valor) => {
    localStorage.setItem('dev-tools:fixadas', valor);
    const { elemento } = await criar();
    expect(elemento.querySelector('h2')?.textContent).not.toBe('Fixadas');
  });

  it('avisa quando a busca não encontra nada e não guarda o termo', async () => {
    const { fixture, elemento } = await criar();
    const campo = elemento.querySelector('input')!;
    campo.value = 'zzz';
    campo.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(elemento.textContent).toContain('Nenhuma ferramenta encontrada');
    expect(localStorage.length).toBe(0);
  });
});
