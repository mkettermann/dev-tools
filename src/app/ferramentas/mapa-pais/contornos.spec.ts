import { lerContornos } from './contornos';
import { localizar } from './mapa-pais.logica';
import { enquadrar } from './ruas.logica';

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

  it('enquadra a maior parte de cada área, sem a ilha distante', () => {
    const cidade = {
      codigo: 'A',
      nome: 'A',
      aneis: [
        [[-20, -29] as [number, number], [-20.01, -29.01] as [number, number]],
        [[-20, -40] as [number, number], [-20.5, -40.5] as [number, number]],
      ],
    };
    const vizinha = { codigo: 'B', nome: 'B', aneis: [[[-21, -41] as [number, number]]] };
    expect(enquadrar([cidade])).toEqual([
      [-20.5, -40.5],
      [-20, -40],
    ]);
    expect(enquadrar([cidade, vizinha])).toEqual([
      [-21, -41],
      [-20, -40],
    ]);
    expect(enquadrar([{ ...cidade, aneis: [] }])).toBeNull();
  });
});
