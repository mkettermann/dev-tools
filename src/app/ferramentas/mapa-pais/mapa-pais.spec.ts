import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MapaPais } from './mapa-pais';

/** Nos testes, `MASTERKEY_CHAVE` é vazia: a consulta falha sem chamar a rede. */
describe('MapaPais', () => {
  let harness: RouterTestingHarness;
  /** Em ordem, os títulos para onde a tela foi. */
  let movidos: string[];

  beforeEach(() => {
    movidos = [];
    // O jsdom não rola a página.
    Element.prototype.scrollIntoView = function (this: Element) {
      movidos.push(`#${this.id} ${this.textContent!.trim().split(/\s{2,}|\n/)[0]}`);
    };
    const anel = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
    vi.stubGlobal('fetch', async (url: URL) => {
      const respostas: Readonly<Record<string, string>> = {
        '/contornos/br-pr.txt': `100000\n4106902 ${anel}\n`,
        '/contornos/br-df.txt': `100000\n5300108 ${anel}\n`,
        '/mapas/mc.txt': `100000\nMC\t\t\t\t${anel}\n`,
        '/mapas/ar.txt': [
          '100000',
          `B\tBuenos Aires\tProvíncia\t\t${anel}`,
          `V\tTerra do Fogo\tProvíncia\t1\t${anel}`,
        ].join('\n'),
      };
      return new Response(respostas[url.pathname] ?? '', {
        status: url.pathname in respostas ? 200 : 404,
      });
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  });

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

  const endereco = () => TestBed.inject(Router).url;
  const titulos = (pagina: HTMLElement) =>
    [...pagina.querySelectorAll('app-ficha h2')].map((h2) => h2.textContent);
  const mapas = (pagina: HTMLElement) => [...pagina.querySelectorAll('app-mapa')];

  it('sem país na URL, mostra só o seletor', async () => {
    const pagina = await abrir('/mapa-pais');
    expect(mapas(pagina)).toHaveLength(0);
    expect(pagina.querySelectorAll('ui-select')).toHaveLength(1);
    expect(pagina.querySelector('[role=alert]')).toBeNull();
  });

  it('com um código que não é de país, avisa e mostra o seletor', async () => {
    const pagina = await abrir('/mapa-pais?pais=XX');
    expect(mapas(pagina)).toHaveLength(0);
    expect(pagina.querySelector('[role=alert]')?.textContent).toContain(
      'Nenhum país tem este código',
    );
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
    expect(titulos(pagina)).toEqual(['Paraná', 'Curitiba']);

    // Limpar a cidade mantém o estado e devolve o foco à lista de cidades.
    const limparCidade = pagina.querySelector<HTMLButtonElement>('.nivel .controles button')!;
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
    expect(titulos(pagina)).toEqual(['Santa Catarina']);

    await clicar(
      [...pagina.querySelectorAll('button')].find((b) => b.textContent?.includes('Limpar')),
    );
    expect(mapas(pagina)).toHaveLength(1);
    expect(pagina.querySelector('path.escolhido')).toBeNull();
  });

  it('cada clique leva ao título do próximo nível, com o link na URL', async () => {
    const pagina = await abrir('/mapa-pais?pais=BR');
    await clicar(mapas(pagina)[0].querySelector('[data-code=PR]'));
    expect(endereco()).toBe('/mapa-pais?pais=BR#regiao-PR');
    // O estado já estava escolhido: o clique na região ainda leva adiante.
    await clicar(mapas(pagina)[1].querySelector('[data-code=PR]'));
    expect(endereco()).toBe('/mapa-pais?pais=BR#estado-PR');
    await clicar(mapas(pagina)[2].querySelector('[data-code="4106902"]'));
    expect(endereco()).toBe('/mapa-pais?pais=BR#cidade-PR-4106902');
    expect(pagina.querySelectorAll('app-ruas')).toHaveLength(1);
    // Repetir o clique volta a mover a tela, sem mudar o endereço.
    await clicar(mapas(pagina)[2].querySelector('[data-code="4106902"]'));
    expect(movidos).toEqual([
      '#regiao-PR Região Sul',
      '#estado-PR Paraná 399 cidades',
      '#cidade-PR-4106902 Curitiba',
      '#cidade-PR-4106902 Curitiba',
    ]);
    expect(document.activeElement?.id).toBe('cidade-PR-4106902');
  });

  it('abre direto pelo link da cidade e ignora o que não existe', async () => {
    const pagina = await abrir('/mapa-pais?pais=BR#cidade-PR-4106902');
    await vi.waitFor(() => expect(movidos).toEqual(['#cidade-PR-4106902 Curitiba']));
    expect(titulos(pagina)).toEqual(['Paraná', 'Curitiba']);

    // Cidade de outro estado, e estado que não existe.
    await TestBed.inject(Router).navigateByUrl('/mapa-pais?pais=BR#cidade-SC-4106902');
    await harness.fixture.whenStable();
    expect(titulos(pagina)).toEqual(['Santa Catarina']);
    await TestBed.inject(Router).navigateByUrl('/mapa-pais?pais=BR#estado-XX');
    await harness.fixture.whenStable();
    expect(mapas(pagina)).toHaveLength(1);
  });

  it('no Distrito Federal, pula o mapa de uma cidade só e mostra as ruas de Brasília', async () => {
    const pagina = await abrir('/mapa-pais?pais=BR#estado-DF');
    await vi.waitFor(() => expect(pagina.querySelectorAll('app-ruas')).toHaveLength(1));
    expect(mapas(pagina)).toHaveLength(2);
    expect(titulos(pagina)).toEqual(['Distrito Federal', 'Brasília']);
    expect(pagina.querySelectorAll('ui-select')).toHaveLength(2);

    // O link antigo da cidade leva ao mesmo título.
    await TestBed.inject(Router).navigateByUrl('/mapa-pais?pais=BR#cidade-DF-5300108');
    await harness.fixture.whenStable();
    expect(movidos).toEqual(['#estado-DF Distrito Federal', '#cidade-DF-5300108 Distrito Federal']);
    expect(titulos(pagina)).toEqual(['Distrito Federal', 'Brasília']);
  });

  it('mostra Mônaco sem divisões, e o clique em qualquer parte do mapa leva às ruas', async () => {
    const pagina = await abrir('/mapa-pais?pais=MC');
    expect(mapas(pagina)).toHaveLength(1);
    expect(mapas(pagina)[0].querySelectorAll('g path')).toHaveLength(1);
    expect(pagina.querySelectorAll('ui-select')).toHaveLength(1);
    expect(pagina.querySelectorAll('app-ruas')).toHaveLength(1);
    expect(titulos(pagina)).toEqual(['Mônaco']);

    await clicar(pagina.querySelector('[data-code=MC]'));
    expect(endereco()).toBe('/mapa-pais?pais=MC#pais-MC');
    await clicar(pagina.querySelector('app-mapa svg'));
    await clicar(
      [...pagina.querySelectorAll('button')].find((b) => b.textContent?.includes('Ver as ruas')),
    );
    expect(movidos).toEqual(Array(3).fill('#pais-MC Ruas de Mônaco'));
  });

  it('mostra as divisões de outro país, com o mesmo efeito no clique, na lista e no link', async () => {
    const pagina = await abrir('/mapa-pais?pais=ar');
    expect(mapas(pagina)).toHaveLength(1);
    expect(pagina.querySelectorAll('app-ruas')).toHaveLength(0);
    expect(pagina.textContent).toContain('2 divisões');
    expect(pagina.textContent).toContain(
      'Em quadros, fora do lugar e da escala reais: Terra do Fogo.',
    );

    await clicar(pagina.querySelector('[data-code=B]'));
    expect(endereco()).toBe('/mapa-pais?pais=ar#divisao-B');
    expect(titulos(pagina)).toEqual(['Buenos Aires', 'Argentina']);
    expect(pagina.querySelector('dl')?.textContent).toContain('AR-B');
    expect(movidos).toEqual(['#divisao-B Buenos Aires']);

    const limpar = [...pagina.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Limpar'),
    );
    await clicar(limpar);
    expect(endereco()).toBe('/mapa-pais?pais=ar');
    expect(titulos(pagina)).toEqual([]);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Divisão');
  });

  it('abre direto pelo link da divisão e ignora a que não existe', async () => {
    const pagina = await abrir('/mapa-pais?pais=AR#divisao-V');
    await vi.waitFor(() => expect(movidos).toEqual(['#divisao-V Terra do Fogo']));
    await TestBed.inject(Router).navigateByUrl('/mapa-pais?pais=AR#divisao-Z');
    await harness.fixture.whenStable();
    expect(mapas(pagina)).toHaveLength(1);
    expect(titulos(pagina)).toEqual([]);
  });

  it('avisa quando o mapa do país não abre', async () => {
    const pagina = await abrir('/mapa-pais?pais=PT');
    expect(pagina.querySelector('[role=alert]')?.textContent).toContain('não abriu');
  });

  it('volta ao seletor quando o país sai da URL', async () => {
    const pagina = await abrir('/mapa-pais?pais=BR');
    await TestBed.inject(Router).navigateByUrl('/mapa-pais');
    await harness.fixture.whenStable();
    expect(mapas(pagina)).toHaveLength(0);
  });
});
