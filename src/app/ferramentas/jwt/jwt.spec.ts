import { TestBed } from '@angular/core/testing';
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
  return { fixture, elemento, digitar };
}

describe('Jwt', () => {
  it('começa com o foco no token e sem resultado', async () => {
    const { elemento } = await criar();
    expect(document.activeElement?.id).toBe('jwt-token');
    expect(elemento.querySelector('pre')).toBeNull();
  });

  it('mostra conteúdo, validade e assinatura, e limpa tudo sem guardar nada', async () => {
    const { fixture, elemento, digitar } = await criar();
    await digitar('jwt-token', TOKEN);
    expect(elemento.querySelector('pre')?.textContent).toContain('"iss": "joe"');
    expect(elemento.textContent).toContain('Expirado desde');
    expect(elemento.textContent).toContain('Assinatura não conferida');

    await digitar('jwt-chave', SEGREDO);
    expect(elemento.textContent).toContain('A assinatura não confere');
    elemento.querySelector<HTMLElement>('[role=checkbox]')!.click();
    await fixture.whenStable();
    expect(elemento.textContent).toContain('A assinatura confere');

    elemento.querySelector<HTMLElement>('ui-button button')!.click();
    await fixture.whenStable();
    const campos = [...elemento.querySelectorAll('textarea')];
    expect(campos.map(({ value }) => value)).toEqual(['', '']);
    expect(elemento.querySelector('pre')).toBeNull();
    expect(document.activeElement?.id).toBe('jwt-token');
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });

  it('mostra o erro junto do campo', async () => {
    const { elemento, digitar } = await criar();
    await digitar('jwt-token', 'abc');
    expect(elemento.querySelector('#jwt-token')?.getAttribute('aria-invalid')).toBe('true');
    expect(elemento.querySelector('#jwt-erro')?.textContent).toContain('três partes');
  });
});
