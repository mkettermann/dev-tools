import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { version } from '../../package.json';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  it('monta o layout com o menu do catálogo', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector('aside a[href="/jwt"]');
    expect(link?.textContent).toContain('Decodificador de JWT');
  });

  it('mostra o ícone do sistema à esquerda do nome no topo', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const marca = (fixture.nativeElement as HTMLElement).querySelector('header .marca');
    expect(marca?.firstElementChild?.getAttribute('src')).toBe('favicon.svg');
    expect(marca?.textContent?.trim()).toBe('DEV MK Tools');
  });

  it('mostra a versão do package.json e o link do changelog no rodapé', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const rodape = (fixture.nativeElement as HTMLElement).querySelector('footer');
    expect(rodape?.textContent).toContain(`Versão ${version}`);
    expect(rodape?.querySelector('a')?.getAttribute('href')).toMatch(/\/CHANGELOG\.md$/);
  });

  it('abre a página da ferramenta com título próprio', async () => {
    const harness = await RouterTestingHarness.create('/jwt');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
      'Decodificador de JWT',
    );
    expect(document.title).toBe('Decodificador de JWT | DEV MK Tools');
  });

  it('mostra uma página amigável em URL inexistente', async () => {
    const harness = await RouterTestingHarness.create('/nao-existe');
    expect(harness.routeNativeElement?.textContent).toContain('Página não encontrada');
    expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe('/');
  });
});
