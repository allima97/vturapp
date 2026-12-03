import { describe, expect, it } from 'vitest';
import { diaDaData, inclusoesDosItens, itensValidos, linhasItens } from './itens';

describe('itensValidos', () => {
  it('aceita tipos conhecidos, descarta o resto e datas inválidas', () => {
    expect(
      itensValidos([
        {
          tipo: 'aereo',
          nome: 'GRU → LIS',
          data: '2027-02-09',
          data_fim: '2027-02-10',
          hora: '22:10'
        },
        { tipo: 'foguete', nome: 'Lua' },
        { tipo: 'ingresso', nome: '' },
        { tipo: 'seguro', nome: '' },
        { tipo: 'ingresso', nome: 'Oceanário', data: '2027-13-40' }
      ])
    ).toEqual([
      { tipo: 'aereo', nome: 'GRU → LIS', data: '2027-02-09', data_fim: '2027-02-10' },
      { tipo: 'seguro', nome: '' },
      { tipo: 'ingresso', nome: 'Oceanário' }
    ]);
  });
});

describe('linhasItens', () => {
  const itens = itensValidos([
    { tipo: 'ingresso', nome: 'Livraria Lello', data: '2027-02-24', cidade: 'Porto' },
    { tipo: 'aereo', nome: 'GRU → LIS', data: '2027-02-09', data_fim: '2027-02-10' },
    {
      tipo: 'carro',
      nome: 'Carro',
      data: '2027-02-17',
      data_fim: '2027-02-22',
      cidade: 'Lisboa',
      destino: 'Porto'
    },
    { tipo: 'seguro', nome: '' },
    { tipo: 'ingresso', nome: 'Fora do período', data: '2027-03-30' }
  ]);

  it('converte datas em dias, em ordem, e deixa de fora o que cai fora do período', () => {
    expect(linhasItens(itens, '2027-02-09', 19)).toEqual([
      'Dia 1: voo GRU → LIS',
      'Dia 2: chegada do voo GRU → LIS',
      'Dia 9: retirada do carro alugado em Lisboa',
      'Dia 9: do dia 9 ao dia 14 os deslocamentos entre cidades são de carro',
      'Dia 14: devolução do carro em Porto',
      'Dia 16: ingresso incluído: Livraria Lello em Porto',
      'Seguro viagem incluído'
    ]);
  });

  it('diaDaData e inclusões garantidas', () => {
    expect(diaDaData('2027-02-09', '2027-02-09', 19)).toBe(1);
    expect(diaDaData('2027-02-28', '2027-02-09', 19)).toBeNull();
    expect(inclusoesDosItens(itens)).toEqual([
      'Passagem aérea',
      'Aluguel de carro',
      'Passeios e ingressos mencionados no roteiro',
      'Seguro viagem'
    ]);
  });
});
