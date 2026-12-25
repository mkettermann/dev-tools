import { Component, computed, input, output, resource } from '@angular/core';
import { UiButton, UiSkeleton } from '@masterkeymaterial/ui';
import { consultarApi } from '../../compartilhado/api-masterkey';
import { Ficha } from '../../compartilhado/ficha';
import { Mapa } from '../../compartilhado/mapa';
import { caminhoDoPais, descreverPais, Pais, ROTULOS_DO_PAIS } from '../../compartilhado/pais';
import { nomeDoPais } from '../../compartilhado/paises';
import { abrirContornos } from './contornos';
import { criarLink, lerMapa, listar, localizar } from './mapa-pais.logica';
import { MAPAS_DE_PAISES } from './mapas';
import { Ruas } from './ruas';

/**
 * País com menos de 500 km²: o contorno dele, sem divisões, e as ruas do país inteiro logo abaixo.
 */
@Component({
  selector: 'app-pais-pequeno',
  imports: [Ficha, Mapa, Ruas, UiButton, UiSkeleton],
  templateUrl: './pais-pequeno.html',
  styleUrl: './mapa-pais.css',
})
export class PaisPequeno {
  /** Tem de estar em `PAISES_PEQUENOS`. */
  readonly pais = input.required<string>();
  /** Pede para mover a tela até o título com este `id`. */
  readonly ir = output<string>();

  protected readonly nome = computed(() => nomeDoPais(this.pais()));
  protected readonly link = computed(() => criarLink({ nivel: 'pais', codigo: this.pais() }));
  protected readonly mapa = computed(() => lerMapa(MAPAS_DE_PAISES[this.pais()]));

  protected readonly rotulos = ROTULOS_DO_PAIS;
  protected readonly consulta = resource({
    params: () => this.pais(),
    loader: ({ params, abortSignal }) =>
      consultarApi<Pais>(caminhoDoPais(params), MASTERKEY_CHAVE, abortSignal),
  });
  protected readonly valores = computed(() => {
    const dados = this.consulta.hasValue() ? this.consulta.value() : null;
    return dados ? descreverPais(dados) : null;
  });

  protected readonly contornos = resource({
    params: () => this.pais().toLowerCase(),
    loader: ({ params, abortSignal }) => abrirContornos(params, abortSignal),
  });
  protected readonly areas = computed(() =>
    this.contornos.hasValue() ? localizar(listar(this.mapa()), this.contornos.value()) : null,
  );
}
