import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UiSelect } from '@masterkeymaterial/ui';
import { UiGlobo } from '@masterkeymaterial/ui/mapa';
import { By } from '@angular/platform-browser';
import { MapaMundi } from './mapa-mundi';
import { ROTULOS_DO_PAIS } from '../../compartilhado/pais';

/** Nos testes, `MASTERKEY_CHAVE` é vazia: a consulta falha sem chamar a rede. */
describe('MapaMundi', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  afterEach(() => vi.restoreAllMocks());

  async function abrir() {
    const fixture = TestBed.createComponent(MapaMundi);
    await fixture.whenStable();
    return { fixture, elemento: fixture.nativeElement as HTMLElement };
  }

  const globo = (fixture: ComponentFixture<MapaMundi>): UiGlobo =>
    fixture.debugElement.query(By.directive(UiGlobo)).componentInstance;

  async function irParaOPlano(fixture: ComponentFixture<MapaMundi>): Promise<void> {
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find(({ textContent }) => textContent?.trim() === 'Plano')!
      .click();
    await fixture.whenStable();
  }

  it('começa sem foco forçado e sem país escolhido', async () => {
    const { fixture, elemento } = await abrir();
    document.body.append(elemento);
    expect(elemento.contains(document.activeElement)).toBe(false);
    expect(globo(fixture).regioes()).toHaveLength(250);
    expect(elemento.querySelector('header')?.textContent).toMatch(
      /Última atualização:\s*[a-zç]+ de \d{4}/,
    );
    expect(elemento.textContent).toContain('Nenhum país escolhido');
    expect(elemento.textContent).not.toContain('Ir para o país');
    elemento.remove();
  });

  it('mostra o placeholder ao escolher, depois o erro, e limpa', async () => {
    const rede = vi.spyOn(globalThis, 'fetch');
    const { fixture, elemento } = await abrir();
    globo(fixture).value.set('BR');
    fixture.detectChanges();
    expect(elemento.querySelector('h2')?.textContent).toBe('Brasil');
    expect(elemento.querySelectorAll('ui-skeleton')).toHaveLength(ROTULOS_DO_PAIS.length);

    await fixture.whenStable();
    expect(elemento.querySelector('ui-skeleton')).toBeNull();
    expect(elemento.querySelector('[role=alert]')?.textContent).toContain('não foi configurada');
    expect(rede).not.toHaveBeenCalled();

    // A lista mostra o país escolhido no mapa e o limpa.
    const lista: UiSelect = fixture.debugElement.query(By.directive(UiSelect)).componentInstance;
    expect(lista.value()).toBe('BR');
    lista.value.set(undefined);
    await fixture.whenStable();
    expect(globo(fixture).value()).toBeUndefined();
    expect(elemento.textContent).toContain('Nenhum país escolhido');
  });

  it('troca entre esfera e plano sem perder o país escolhido', async () => {
    const { fixture, elemento } = await abrir();
    globo(fixture).value.set('BR');
    await irParaOPlano(fixture);
    expect(elemento.querySelector('ui-globo')).toBeNull();
    expect(elemento.querySelectorAll('ui-mapa [role=option]')).toHaveLength(250);
    const escolhidos = () =>
      [...elemento.querySelectorAll('ui-mapa [aria-selected=true]')].map((regiao) =>
        regiao.getAttribute('data-codigo'),
      );
    expect(escolhidos()).toEqual(['BR']);

    elemento
      .querySelector('ui-mapa [data-codigo=SG]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(escolhidos()).toEqual(['SG']);
    expect(elemento.querySelector('h2')?.textContent).toBe('Singapura');
  });

  it('com um país escolhido, mostra o link para ele, com o código na URL', async () => {
    const { fixture, elemento } = await abrir();
    globo(fixture).value.set('BR');
    await fixture.whenStable();
    expect(elemento.querySelector('.controles a')?.getAttribute('href')).toBe('/mapa-pais?pais=BR');
  });
});
