import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MapaPais } from './mapa-pais';

/** Nos testes, `MASTERKEY_CHAVE` é vazia: a consulta falha sem chamar a rede. */
describe('MapaPais', () => {
  let harness: RouterTestingHarness;

  async function abrir(url: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'mapa-pais', component: MapaPais }])],
    });
    harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    return harness.routeNativeElement!;
  }

  async function clicar(elemento: Element | null | undefined): Promise<void> {
    elemento!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await harness.fixture.whenStable();
  }

  const mapas = (pagina: HTMLElement) => [...pagina.querySelectorAll('app-mapa')];

  it('sem país na URL, mostra só o seletor', async () => {
    const pagina = await abrir('/mapa-pais');
    expect(mapas(pagina)).toHaveLength(0);
    expect(pagina.querySelectorAll('ui-select')).toHaveLength(1);
    expect(pagina.querySelector('[role=alert]')).toBeNull();
  });

  it('com país sem mapa, avisa e mostra o seletor', async () => {
    const pagina = await abrir('/mapa-pais?pais=AR');
    expect(mapas(pagina)).toHaveLength(0);
    expect(pagina.querySelector('[role=alert]')?.textContent).toContain('ainda não tem mapa');
  });

  it('mostra país, região, estado e cidade, e limpa', async () => {
    const pagina = await abrir('/mapa-pais?pais=br');
    expect(mapas(pagina)).toHaveLength(1);

    await clicar(pagina.querySelector('[data-code=PR]'));
    const [pais, regiao, estado] = mapas(pagina);
    expect(pais.querySelector('path.escolhido')?.getAttribute('data-code')).toBe('PR');
    expect(pais.querySelector('g.escolhido')?.getAttribute('data-grupo')).toBe('Sul');
    expect(regiao.querySelector('path.escolhido')?.getAttribute('data-code')).toBe('PR');
    expect(regiao.querySelectorAll('g path')).toHaveLength(3);
    expect(estado.querySelectorAll('g path')).toHaveLength(399);
    expect(pagina.querySelectorAll('app-ficha h2')).toHaveLength(1);

    await clicar(estado.querySelector('[data-code="4106902"]'));
    expect([...pagina.querySelectorAll('app-ficha h2')].map((h2) => h2.textContent)).toEqual([
      'Curitiba',
      'Paraná',
    ]);

    // Limpar a cidade mantém o estado e devolve o foco à lista de cidades.
    const limparCidade = pagina.querySelector<HTMLButtonElement>('.estado .controles button')!;
    expect(limparCidade.disabled).toBe(false);
    await clicar(limparCidade);
    expect(estado.querySelector('path.escolhido')).toBeNull();
    expect(pais.querySelector('path.escolhido')?.getAttribute('data-code')).toBe('PR');
    expect(limparCidade.disabled).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Cidade');
    await clicar(estado.querySelector('[data-code="4106902"]'));

    // Trocar o estado pela região atualiza o país e limpa a cidade.
    await clicar(regiao.querySelector('[data-code=SC]'));
    expect(pais.querySelector('path.escolhido')?.getAttribute('data-code')).toBe('SC');
    expect([...pagina.querySelectorAll('app-ficha h2')].map((h2) => h2.textContent)).toEqual([
      'Santa Catarina',
    ]);

    await clicar(
      [...pagina.querySelectorAll('button')].find((b) => b.textContent?.includes('Limpar')),
    );
    expect(mapas(pagina)).toHaveLength(1);
    expect(pagina.querySelector('path.escolhido')).toBeNull();
  });

  it('volta ao seletor quando o país sai da URL', async () => {
    const pagina = await abrir('/mapa-pais?pais=BR');
    await TestBed.inject(Router).navigateByUrl('/mapa-pais');
    await harness.fixture.whenStable();
    expect(mapas(pagina)).toHaveLength(0);
  });
});
