import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { Banco } from '../../compartilhado/banco';
import { CaminhoUrl } from './caminho-url';

async function criar() {
  const fixture = TestBed.createComponent(CaminhoUrl);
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

  it('começa com o foco na URL e mostra o comando do terminal escolhido', async () => {
    const { campo, digitar, clicar, comando } = await criar();
    expect(document.activeElement).toBe(campo('caminho-url'));
    expect(comando()).toBeUndefined();
    await digitar('caminho-url', 'example.com');
    expect(comando()).toContain('curl.exe');
    await clicar('Linux ou macOS');
    expect(comando()).toContain('/dev/null');
  });

  it('mostra os erros junto de cada campo', async () => {
    const { campo, digitar } = await criar();
    await digitar('caminho-url', 'ftp://example.com');
    expect(campo('caminho-url').getAttribute('aria-invalid')).toBe('true');
    await digitar('caminho-saida', 'bom dia');
    expect(campo('caminho-saida').getAttribute('aria-invalid')).toBe('true');
  });

  it('analisa a saída colada, sem rede, e limpa os campos', async () => {
    const rede = vi.spyOn(globalThis, 'fetch');
    const { elemento, campo, digitar, clicar } = await criar();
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
