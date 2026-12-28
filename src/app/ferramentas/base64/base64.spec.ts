import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { Banco } from '../../compartilhado/banco';
import { Base64 } from './base64';

async function criar() {
  const fixture = TestBed.createComponent(Base64);
  const elemento = fixture.nativeElement as HTMLElement;
  document.body.append(elemento);
  await fixture.whenStable();
  const campo = elemento.querySelector<HTMLTextAreaElement>('#base64-texto')!;
  const digitar = async (texto: string) => {
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const botao = (texto: string) =>
    [...elemento.querySelectorAll('button')].find((item) => item.textContent?.trim() === texto)!;
  const clicar = async (alvo: HTMLElement) => {
    alvo.click();
    await fixture.whenStable();
  };
  const resultado = () => elemento.querySelector('ui-codigo code')?.textContent;
  return { fixture, elemento, campo, digitar, botao, clicar, resultado };
}

describe('Base64', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    document.body.replaceChildren();
  });

  it('começa com o foco no texto e sem resultado', async () => {
    const { campo, resultado } = await criar();
    expect(document.activeElement).toBe(campo);
    expect(resultado()).toBeUndefined();
  });

  it('codifica ao digitar, também na variante para URL', async () => {
    const { elemento, digitar, clicar, resultado } = await criar();
    await digitar('~~?~~>é');
    expect(resultado()).toBe('fn4/fn4+w6k=');
    await clicar(elemento.querySelector<HTMLElement>('input[type=checkbox]')!);
    expect(resultado()).toBe('fn4_fn4-w6k');
  });

  it('decodifica, mostra o erro junto do campo e limpa sem sair do modo', async () => {
    const { elemento, campo, digitar, botao, clicar, resultado } = await criar();
    await clicar(botao('Decodificar'));
    expect(elemento.querySelector('input[type=checkbox]')).toBeNull();
    await digitar('T2zDoSA8Yj4=');
    expect(resultado()).toBe('Olá <b>');

    await digitar('T2zDoSA8Yj4!');
    expect(resultado()).toBeUndefined();
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(elemento.querySelector('ui-campo')?.textContent).toContain('“!”');

    await clicar(botao('Limpar'));
    expect(campo.value).toBe('');
    expect(document.activeElement).toBe(campo);
    expect(botao('Decodificar').getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(await TestBed.inject(Banco).listar('base64')).toEqual([]);
  });

  it('carrega os campos salvos', async () => {
    await TestBed.inject(Banco).salvar('base64', 'exemplo', {
      modo: 'decodificar',
      texto: 'Zm9v',
      paraUrl: false,
    });
    const { fixture, botao, resultado } = await criar();
    const ate = (condicao: () => unknown) =>
      vi.waitFor(async () => {
        await fixture.whenStable();
        expect(condicao()).toBeTruthy();
      });
    await ate(() => !botao('Carregar').disabled);
    botao('Carregar').click();
    await ate(() => document.querySelector('.item'));
    document.querySelector<HTMLElement>('.item')!.click();
    await ate(() => resultado() === 'foo');
  });
});
