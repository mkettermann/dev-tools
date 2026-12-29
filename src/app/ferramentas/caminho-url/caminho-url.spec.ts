import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { Banco } from '../../compartilhado/banco';
import { CaminhoUrl } from './caminho-url';

const DA_API = {
  url: 'https://example.com/',
  consultadoEm: '2026-12-28T18:00:00.000Z',
  nomes: ['example.com'],
  ips: ['192.0.2.10'],
  nomeInexistente: false,
  respostas: [{ status: 200, cabecalhos: [['akamai-grn', '0.abc']], assinaturas: [] }],
  tempos: { dns: 6, tcp: 20, tls: 64, resposta: 413, total: 414, ip: '192.0.2.10' },
  certificado: null,
  erro: null,
};
const responder = (status: number, corpo: unknown) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(corpo), { status }));

async function criar() {
  const fixture = TestBed.createComponent(CaminhoUrl);
  Object.assign(fixture.componentInstance, { chave: 'mk_ficticia' });
  const elemento = fixture.nativeElement as HTMLElement;
  document.body.append(elemento);
  await fixture.whenStable();
  const campo = (id: string) => elemento.querySelector<HTMLInputElement>(`#${id}`)!;
  const digitar = async (id: string, texto: string) => {
    campo(id).value = texto;
    campo(id).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const clicar = async (texto: string) => {
    [...elemento.querySelectorAll('button')]
      .find((item) => item.textContent?.trim() === texto)!
      .click();
    await fixture.whenStable();
  };
  const comando = () => elemento.querySelector('ui-codigo code')?.textContent;
  return { fixture, elemento, campo, digitar, clicar, comando };
}

describe('CaminhoUrl', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    document.body.replaceChildren();
  });
  afterEach(() => vi.restoreAllMocks());

  it('consulta a API só pelo botão, sem a query, e descarta o resultado se a URL mudar', async () => {
    const rede = responder(200, { dados: DA_API });
    const { elemento, digitar, clicar } = await criar();
    await digitar('caminho-url', 'example.com/?token=segredo');
    expect(rede).not.toHaveBeenCalled();

    await clicar('Consultar');
    expect(rede).toHaveBeenCalledOnce();
    expect(String(rede.mock.calls[0][0])).toMatch(
      /\/diagnostico-url\?url=https%3A%2F%2Fexample\.com%2F$/,
    );
    expect(elemento.querySelector('ui-aviso')?.textContent).toContain('Status 200');
    expect(elemento.querySelector('ui-timeline')?.textContent).toContain('Akamai: confirmado');

    await clicar('Consultar');
    expect(rede).toHaveBeenCalledTimes(2);

    await digitar('caminho-url', 'example.com/outra');
    expect(elemento.querySelector('ui-timeline')).toBeNull();
    expect(rede).toHaveBeenCalledTimes(2);
  });

  it('indica o terminal quando a API recusa o endereço', async () => {
    responder(400, { dados: null, erros: ['API_QUERY_INVALID'] });
    const { elemento, digitar, clicar } = await criar();
    await digitar('caminho-url', 'http://192.168.0.1');
    await clicar('Consultar');
    expect(elemento.querySelector('ui-aviso')?.textContent).toContain('use o seu terminal');
  });

  it('começa com o foco na URL e mostra o comando do terminal escolhido', async () => {
    const { campo, digitar, clicar, comando } = await criar();
    expect(document.activeElement).toBe(campo('caminho-url'));
    await digitar('caminho-url', 'example.com');
    expect(comando()).toBeUndefined();
    await clicar('Meu terminal');
    expect(comando()).toContain('curl.exe');
    await clicar('Linux ou macOS');
    expect(comando()).toContain('/dev/null');
  });

  it('mostra os erros junto de cada campo', async () => {
    const { campo, digitar, clicar } = await criar();
    await digitar('caminho-url', 'ftp://example.com');
    expect(campo('caminho-url').getAttribute('aria-invalid')).toBe('true');
    await clicar('Meu terminal');
    await digitar('caminho-saida', 'bom dia');
    expect(campo('caminho-saida').getAttribute('aria-invalid')).toBe('true');
  });

  it('analisa a saída colada, sem rede, e limpa os campos', async () => {
    const rede = vi.spyOn(globalThis, 'fetch');
    const { elemento, campo, digitar, clicar } = await criar();
    await clicar('Meu terminal');
    await digitar('caminho-saida', 'HTTP/2 200\nakamai-grn: 0.abc\n');
    expect(elemento.querySelector('ui-aviso')?.textContent).toContain('Status 200');
    const caminho = elemento.querySelector('ui-timeline')?.textContent;
    expect(caminho).toContain('Akamai: confirmado');
    expect(caminho).toContain('Sensedia: sem evidência');

    await clicar('Limpar');
    expect(campo('caminho-saida').value).toBe('');
    expect(elemento.querySelector('ui-timeline')).toBeNull();
    expect(document.activeElement).toBe(campo('caminho-url'));
    expect(rede).not.toHaveBeenCalled();
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(await TestBed.inject(Banco).listar('caminho-url')).toEqual([]);
  });
});
