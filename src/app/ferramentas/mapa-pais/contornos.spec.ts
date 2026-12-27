import { lerContornos } from './contornos';
import { localizar } from './mapa-pais.logica';

describe('contornos do Mapa do país', () => {
  it('lê o formato do Encoded Polyline, com a escala do arquivo', () => {
    // Exemplo da documentação do formato, repetido como segundo anel.
    const anel = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
    const contornos = lerContornos(`100000\nA ${anel} ${anel}\r\nB ${anel}\n`);
    const esperado = [
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ];
    expect([...contornos]).toEqual([
      ['A', [esperado, esperado]],
      ['B', [esperado]],
    ]);
  });

  it('junta o nome e o contorno, também quando ele falta', () => {
    const contornos = lerContornos('100000\nA _p~iF~ps|U\n');
    const opcoes = [
      { k: 'A', v: 'Área A' },
      { k: 'B', v: 'Área B' },
    ];
    expect(localizar(opcoes, contornos)).toEqual([
      { codigo: 'A', nome: 'Área A', aneis: [[[38.5, -120.2]]] },
      { codigo: 'B', nome: 'Área B', aneis: [] },
    ]);
  });
});
