import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { UiButton, UiCheckBox, UiIcon } from '@masterkeymaterial/ui';
import { DadosSalvos } from '../../compartilhado/banco';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { Salvos } from '../../compartilhado/salvos';
import {
  avaliarValidade,
  conferirAssinatura,
  explicarCampos,
  lerToken,
  Situacao,
  tipoDeChave,
  Tom,
} from './jwt.logica';

const ICONES: Readonly<Record<Tom, string>> = {
  sucesso: 'check-circle',
  alerta: 'exclamation-triangle',
  erro: 'x-circle',
  neutro: 'info-circle',
};

@Component({
  selector: 'app-jwt',
  imports: [NgTemplateOutlet, PaginaFerramenta, Salvos, UiButton, UiCheckBox, UiIcon],
  templateUrl: './jwt.html',
  styleUrl: './jwt.css',
})
export class Jwt {
  protected readonly token = signal('');
  protected readonly chave = signal('');
  protected readonly segredoEmBase64 = signal(false);
  /** Título da parte copiada há pouco. */
  protected readonly copiado = signal('');
  protected readonly avisoDeCopia = signal('');

  /** O que o botão Salvar guarda: só os campos de entrada. */
  protected readonly dados = computed<DadosSalvos | null>(() =>
    this.token() || this.chave()
      ? { token: this.token(), chave: this.chave(), segredoEmBase64: this.segredoEmBase64() }
      : null,
  );

  private readonly campoToken = viewChild.required<ElementRef<HTMLTextAreaElement>>('campoToken');
  private readonly agora = signal(Date.now());
  private readonly leitura = computed(() => lerToken(this.token()));

  protected readonly erro = computed(() => {
    const leitura = this.leitura();
    return leitura.tipo === 'erro' ? leitura.mensagem : '';
  });

  protected readonly tipoDeChave = computed(() => {
    const leitura = this.leitura();
    return leitura.tipo === 'jws' ? tipoDeChave(leitura.cabecalho.dados) : 'nenhuma';
  });

  protected readonly rotuloDaChave = computed(
    () =>
      ({ segredo: 'Segredo', publica: 'Chave pública', nenhuma: 'Segredo ou chave pública' })[
        this.tipoDeChave()
      ],
  );

  protected readonly validade = computed<Situacao | null>(() => {
    const leitura = this.leitura();
    if (leitura.tipo === 'jwe') {
      return {
        tom: 'alerta',
        mensagem: 'Token criptografado (JWE): só o cabeçalho pode ser lido aqui.',
      };
    }
    return leitura.tipo === 'jws' ? avaliarValidade(leitura.conteudo.dados, this.agora()) : null;
  });

  protected readonly campos = computed(() => {
    const leitura = this.leitura();
    return leitura.tipo === 'jws' ? explicarCampos(leitura.conteudo.dados) : [];
  });

  protected readonly partes = computed(() => {
    const leitura = this.leitura();
    switch (leitura.tipo) {
      case 'jws':
        return [
          { titulo: 'Conteúdo', json: leitura.conteudo.json },
          { titulo: 'Cabeçalho', json: leitura.cabecalho.json },
        ];
      case 'jwe':
        return [{ titulo: 'Cabeçalho', json: leitura.cabecalho.json }];
      default:
        return [];
    }
  });

  private readonly conferencia = resource({
    params: () => {
      const leitura = this.leitura();
      return leitura.tipo === 'jws'
        ? { leitura, chave: this.chave(), emBase64: this.segredoEmBase64() }
        : undefined;
    },
    loader: ({ params: { leitura, chave, emBase64 } }) =>
      conferirAssinatura(leitura.token, leitura.cabecalho.dados, chave, emBase64),
  });
  protected readonly assinatura = this.conferencia.value;

  constructor() {
    afterNextRender(() => this.campoToken().nativeElement.focus());
    // O token pode expirar com a página aberta.
    const relogio = setInterval(() => this.agora.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(relogio));
  }

  protected icone(tom: Tom): string {
    return ICONES[tom];
  }

  protected limpar(): void {
    this.carregar({});
  }

  /** Substitui todos os campos. Um campo ausente nos dados salvos volta ao valor inicial. */
  protected carregar({ token, chave, segredoEmBase64 }: DadosSalvos): void {
    this.token.set(String(token ?? ''));
    this.chave.set(String(chave ?? ''));
    this.segredoEmBase64.set(segredoEmBase64 === true);
    this.copiado.set('');
    this.avisoDeCopia.set('');
    this.campoToken().nativeElement.focus();
  }

  protected async copiar(titulo: string, json: string): Promise<void> {
    this.avisoDeCopia.set('');
    try {
      await navigator.clipboard.writeText(json);
      this.copiado.set(titulo);
      this.avisoDeCopia.set(`${titulo} copiado.`);
      setTimeout(() => this.copiado.set(''), 2000);
    } catch {
      this.avisoDeCopia.set('Não foi possível copiar. Selecione o texto e copie pelo teclado.');
    }
  }
}
