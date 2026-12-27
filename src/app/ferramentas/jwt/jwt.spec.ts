import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { confirmarModal } from '@masterkeymaterial/ui/testes';
import { Banco } from '../../compartilhado/banco';
import { Jwt } from './jwt';

// Exemplo público da RFC 7515, apêndice A.1. Expirou em 2011.
const TOKEN =
  'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const SEGREDO =
  'AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow';

async function criar() {
  const fixture = TestBed.createComponent(Jwt);
  const elemento = fixture.nativeElement as HTMLElement;
  document.body.append(elemento);
  await fixture.whenStable();
  const digitar = async (id: string, texto: string) => {
    const campo = elemento.querySelector<HTMLTextAreaElement>(`#${id}`)!;
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  /** Procura também nos modais, que ficam fora do componente. */
  const botao = (texto: string) =>
    [...document.querySelectorAll('button')]
      .filter((item) => item.textContent?.trim().startsWith(texto) || item.ariaLabel === texto)
      .at(-1)!;
  /** Espera o banco, que responde fora do ciclo do Angular. */
  const ate = (condicao: () => unknown) =>
    vi.waitFor(async () => {
      await fixture.whenStable();
      expect(condicao()).toBeTruthy();
    });
  const salvarComo = async (nome: string) => {
    botao('Salvar').click();
    await ate(() => document.querySelector('#salvos-nome'));
    const campo = document.querySelector<HTMLInputElement>('#salvos-nome')!;
    campo.value = nome;
    campo.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await ate(() => !document.querySelector('#salvos-nome'));
  };
  return { fixture, elemento, digitar, botao, ate, salvarComo };
}

describe('Jwt', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    document.body.replaceChildren();
  });

  it('começa com o foco no token e sem resultado', async () => {
    const { elemento } = await criar();
    expect(document.activeElement?.id).toBe('jwt-token');
    expect(elemento.querySelector('pre')).toBeNull();
  });

  it('mostra conteúdo, validade e assinatura, e limpa tudo sem salvar sozinho', async () => {
    const { fixture, elemento, digitar, botao } = await criar();
    await digitar('jwt-token', TOKEN);
    expect(elemento.querySelector('pre')?.textContent).toContain('"iss": "joe"');
    expect(elemento.textContent).toContain('Expirado desde');
    expect(elemento.textContent).toContain('Assinatura não conferida');

    await digitar('jwt-chave', SEGREDO);
    expect(elemento.textContent).toContain('A assinatura não confere');
    elemento.querySelector<HTMLElement>('input[type=checkbox]')!.click();
    await fixture.whenStable();
    expect(elemento.textContent).toContain('A assinatura confere');

    botao('Limpar').click();
    await fixture.whenStable();
    const campos = [...elemento.querySelectorAll('textarea')];
    expect(campos.map(({ value }) => value)).toEqual(['', '']);
    expect(elemento.querySelector('pre')).toBeNull();
    expect(document.activeElement?.id).toBe('jwt-token');
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(await TestBed.inject(Banco).listar('jwt')).toEqual([]);
  });

  it('salva só os campos de entrada e carrega por cima dos atuais', async () => {
    const { elemento, digitar, botao, ate, salvarComo } = await criar();
    expect(botao('Salvar').disabled && botao('Carregar').disabled).toBe(true);
    await digitar('jwt-token', TOKEN);
    await digitar('jwt-chave', SEGREDO);
    elemento.querySelector<HTMLElement>('input[type=checkbox]')!.click();
    await salvarComo('  exemplo ');
    const [item] = await TestBed.inject(Banco).listar('jwt');
    expect(item.nome).toBe('exemplo');
    expect(item.dados).toEqual({ token: TOKEN, chave: SEGREDO, segredoEmBase64: true });

    await digitar('jwt-token', 'outro');
    await digitar('jwt-chave', 'outra');
    botao('Carregar').click();
    await ate(() => document.querySelector('.item'));
    document.querySelector<HTMLElement>('.item')!.click();
    await ate(() => elemento.textContent?.includes('A assinatura confere'));
    expect(elemento.querySelector<HTMLTextAreaElement>('#jwt-token')!.value).toBe(TOKEN);
    expect(document.querySelector('.item')).toBeNull();
  });

  it('substitui o item de mesmo nome', async () => {
    const { digitar, salvarComo } = await criar();
    await digitar('jwt-token', 'a');
    await salvarComo('exemplo');
    await digitar('jwt-token', 'b');
    await salvarComo('exemplo');
    const itens = await TestBed.inject(Banco).listar('jwt');
    expect(itens.map(({ dados }) => dados['token'])).toEqual(['b']);
  });

  it('pede confirmação e exclui tudo desta ferramenta', async () => {
    const banco = TestBed.inject(Banco);
    await banco.salvar('jwt', 'exemplo', { token: TOKEN });
    await banco.salvar('outra', 'exemplo', { campo: 'x' });
    const { botao, ate } = await criar();
    await ate(() => !botao('Carregar').disabled);
    botao('Carregar').click();
    await ate(() => document.querySelector('.item'));
    botao('Excluir tudo o que está salvo nesta ferramenta').click();
    await ate(() => document.querySelector('[role=alertdialog]'));
    expect(await banco.listar('jwt')).toHaveLength(1);
    await confirmarModal('Excluir tudo');
    await ate(() => botao('Carregar').disabled);
    expect(await banco.listar('jwt')).toEqual([]);
    expect(await banco.listar('outra')).toHaveLength(1);
  });

  it('avisa quando o navegador não deixa salvar', async () => {
    vi.spyOn(TestBed.inject(Banco), 'salvar').mockRejectedValue(new Error('cheio'));
    const { digitar, botao, ate } = await criar();
    await digitar('jwt-token', TOKEN);
    botao('Salvar').click();
    await ate(() => document.querySelector('#salvos-nome'));
    botao('Salvar').click();
    await ate(() => document.body.textContent?.includes('Informe um nome.'));
    const campo = document.querySelector<HTMLInputElement>('#salvos-nome')!;
    campo.value = 'exemplo';
    campo.dispatchEvent(new Event('input'));
    botao('Salvar').click();
    await ate(() => document.body.textContent?.includes('Não foi possível salvar.'));
  });

  it('mostra o erro junto do campo', async () => {
    const { elemento, digitar } = await criar();
    await digitar('jwt-token', 'abc');
    expect(elemento.querySelector('#jwt-token')?.getAttribute('aria-invalid')).toBe('true');
    expect(elemento.querySelector('ui-campo')?.textContent).toContain('três partes');
  });
});
