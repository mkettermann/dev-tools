import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MapaMundi } from './mapa-mundi';
import { ROTULOS_DO_PAIS } from '../../compartilhado/pais';

/** Nos testes, `MASTERKEY_CHAVE` é vazia: a consulta falha sem chamar a rede. */
describe('MapaMundi', () => {
  afterEach(() => vi.restoreAllMocks());

  it('começa sem foco forçado e sem país escolhido', async () => {
    const fixture = TestBed.createComponent(MapaMundi);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const elemento = fixture.nativeElement as HTMLElement;
    expect(elemento.contains(document.activeElement)).toBe(false);
    expect(elemento.querySelectorAll('app-globo [data-code]')).toHaveLength(250);
    expect(elemento.querySelector('header')?.textContent).toMatch(
      /Última atualização:\s*[a-zç]+ de \d{4}/,
    );
    expect(elemento.textContent).toContain('Nenhum país escolhido');
  });

  it('mostra o placeholder ao clicar, depois o erro, e limpa', async () => {
    const rede = vi.spyOn(globalThis, 'fetch');
    const fixture = TestBed.createComponent(MapaMundi);
    await fixture.whenStable();
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector('[data-code=BR]')!.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(elemento.querySelector('h2')?.textContent).toBe('Brasil');
    expect(elemento.querySelectorAll('ui-skeleton')).toHaveLength(ROTULOS_DO_PAIS.length);

    await fixture.whenStable();
    expect(elemento.querySelector('ui-skeleton')).toBeNull();
    expect(elemento.querySelector('[role=alert]')?.textContent).toContain('não foi configurada');
    expect(rede).not.toHaveBeenCalled();
    expect(elemento.querySelector('path.escolhido')?.getAttribute('data-code')).toBe('BR');
    expect(elemento.querySelector('g.escolhido')?.getAttribute('data-grupo')).toBe('América');

    [...elemento.querySelectorAll('button')]
      .find(({ textContent }) => textContent?.includes('Limpar'))!
      .click();
    await fixture.whenStable();
    expect(elemento.querySelector('path.escolhido')).toBeNull();
    expect(elemento.textContent).toContain('Nenhum país escolhido');
  });

  it('troca entre esfera e plano sem perder o país escolhido', async () => {
    const fixture = TestBed.createComponent(MapaMundi);
    await fixture.whenStable();
    const elemento = fixture.nativeElement as HTMLElement;
    elemento.querySelector('[data-code=BR]')!.dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();

    [...elemento.querySelectorAll('button')]
      .find(({ textContent }) => textContent?.trim() === 'Plano')!
      .click();
    await fixture.whenStable();
    expect(elemento.querySelector('app-globo')).toBeNull();
    expect(elemento.querySelectorAll('app-mapa [data-code]')).toHaveLength(250);
    expect(elemento.querySelector('path.escolhido')?.getAttribute('data-code')).toBe('BR');
  });

  it('marca o lugar pequeno na esfera e no plano, sem esperar a API', async () => {
    const fixture = TestBed.createComponent(MapaMundi);
    await fixture.whenStable();
    const elemento = fixture.nativeElement as HTMLElement;
    elemento.querySelector('[data-code=SG]')!.dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    // Aparece quando o giro traz o lugar para a frente.
    await vi.waitFor(
      () => expect(elemento.querySelector('app-globo path.ponto')).not.toBeNull(),
      2000,
    );

    [...elemento.querySelectorAll('button')]
      .find(({ textContent }) => textContent?.trim() === 'Plano')!
      .click();
    await fixture.whenStable();
    expect(elemento.querySelector('path.ponto')).not.toBeNull();
  });

  it('só vai para o país que já tem mapa, com o código na URL', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(MapaMundi);
    await fixture.whenStable();
    const elemento = fixture.nativeElement as HTMLElement;
    const botao = [...elemento.querySelectorAll('button')].find(({ textContent }) =>
      textContent?.includes('Ir para o país'),
    )!;
    expect(botao.disabled).toBe(true);

    elemento.querySelector('[data-code=AD]')!.dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(botao.disabled).toBe(true);

    elemento.querySelector('[data-code=BR]')!.dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(botao.disabled).toBe(false);
    botao.click();
    expect(navegar).toHaveBeenCalledExactlyOnceWith(['/mapa-pais'], {
      queryParams: { pais: 'BR' },
    });
  });
});
