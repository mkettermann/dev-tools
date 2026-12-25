import {
  Component,
  computed,
  ElementRef,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { UiButton, UiButtonToggle, UiSelect } from '@masterkeymaterial/ui';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { devolverFoco } from '../../compartilhado/foco';
import { Mapa } from '../../compartilhado/mapa';
import { PaginaFerramenta } from '../../compartilhado/pagina-ferramenta';
import { PAISES_COM_MAPA } from '../../compartilhado/paises';
import { Globo } from './globo';
import {
  agruparPorContinente,
  caminhoDoPais,
  descrever,
  lerMapa,
  Pais,
  posicionar,
  ROTULOS,
} from './mapa-mundi.logica';
import mapa from './mapa-mundi.svg' with { loader: 'text' };

const LUGARES = lerMapa(mapa);

@Component({
  selector: 'app-mapa-mundi',
  imports: [Ficha, Globo, Mapa, PaginaFerramenta, UiButton, UiButtonToggle, UiSelect],
  templateUrl: './mapa-mundi.html',
  styleUrl: './mapa-mundi.css',
})
export class MapaMundi {
  protected readonly formatos = [
    { chave: 'esfera', label: 'Esfera' },
    { chave: 'plano', label: 'Plano' },
  ];
  protected readonly formato = signal<string | number | null>('esfera');
  protected readonly rotulos = ROTULOS;
  protected readonly lugares = LUGARES;
  protected readonly continentes = agruparPorContinente(LUGARES);
  protected readonly opcoes = LUGARES.map(({ codigo, nome }) => ({ k: codigo, v: nome }));
  protected readonly vazio = {
    icone: 'globe-americas',
    titulo: 'Nenhum país escolhido',
    descricao: 'Clique em um país no mapa ou escolha na lista.',
  };

  protected readonly codigo = signal<string | undefined>(undefined);
  protected readonly escolhida = computed(() =>
    LUGARES.find(({ codigo }) => codigo === this.codigo()),
  );
  protected readonly temMapa = computed(() => PAISES_COM_MAPA.includes(this.codigo() ?? ''));

  protected readonly consulta = resource({
    params: () => this.codigo(),
    loader: ({ params, abortSignal }) =>
      consultarApi<Pais>(caminhoDoPais(params), MASTERKEY_CHAVE, abortSignal),
  });
  private readonly dados = computed(() =>
    this.consulta.hasValue() ? this.consulta.value() : undefined,
  );
  protected readonly nome = computed(() => this.escolhida()?.nome ?? '');
  protected readonly valores = computed(() => {
    const dados = this.dados();
    return dados ? descrever(dados) : null;
  });

  /** Só para o lugar sem desenho. */
  protected readonly coordenadas = computed(() => {
    const { latitude, longitude } = this.dados() ?? {};
    return latitude != null && longitude != null && !this.escolhida()?.desenho
      ? { latitude, longitude }
      : undefined;
  });
  /** No mapa plano, só para o lugar sem desenho. `null` quando ele fica fora da área do mapa. */
  protected readonly posicao = computed(() => {
    const dados = this.dados();
    return dados && !this.escolhida()?.desenho ? posicionar(dados) : undefined;
  });

  private readonly router = inject(Router);
  private readonly seletor = viewChild.required('seletor', { read: ElementRef });

  protected escolher(valor: unknown): void {
    this.codigo.set(typeof valor === 'string' && valor ? valor : undefined);
  }

  protected limpar(evento: MouseEvent): void {
    this.codigo.set(undefined);
    devolverFoco(evento, this.seletor());
  }

  protected irParaPais(): void {
    if (this.temMapa()) {
      this.router.navigate(['/mapa-pais'], { queryParams: { pais: this.codigo() } });
    }
  }
}
