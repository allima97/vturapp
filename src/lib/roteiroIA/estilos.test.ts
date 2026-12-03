import { describe, expect, it } from 'vitest';
import {
  diasLivresParaParques,
  distribuirParques,
  estiloValido,
  linhasParques,
  parquesValidos
} from './estilos';
import { planoDeDias } from './estadias';

describe('estilo e parques', () => {
  it('estilo inválido ou geral fica de fora do pedido', () => {
    expect(estiloValido('fly_drive')).toBe('fly_drive');
    expect(estiloValido('geral')).toBeUndefined();
    expect(estiloValido('safari')).toBeUndefined();
  });

  it('lista de parques limpa, sem repetidos', () => {
    expect(parquesValidos('Magic Kingdom, Epcot; magic kingdom\n SeaWorld ')).toEqual([
      'Magic Kingdom',
      'Epcot',
      'SeaWorld'
    ]);
  });

  it('dias livres = "dia na cidade" do plano (sem chegada, troca e retorno)', () => {
    const plano = planoDeDias({
      origem: 'São Paulo',
      estadias: [{ cidade: 'Orlando', data_inicio: '2027-07-10', data_fim: '2027-07-20' }],
      data_inicio: '2027-07-09',
      data_fim: '2027-07-20'
    });
    // 12 dias: embarque, chegada, 9 dias em Orlando, retorno.
    expect(diasLivresParaParques(plano, 12, 1)).toBe(9);
    expect(diasLivresParaParques(null, 12, 2)).toBe(9);
  });

  it('descanso entre todos quando cabe; senão, parte em dias seguidos', () => {
    expect(distribuirParques(4, 9)).toEqual({
      dias_livres: 9,
      cabem: 4,
      sobram: 0,
      descansos: 3,
      seguidos: 0,
      livres_extras: 2
    });
    expect(distribuirParques(6, 8)).toMatchObject({ cabem: 6, descansos: 2, seguidos: 3 });
    expect(distribuirParques(7, 5)).toMatchObject({
      cabem: 5,
      sobram: 2,
      descansos: 0,
      seguidos: 4
    });
  });

  it('texto da seção PARQUES', () => {
    expect(linhasParques(['Magic Kingdom', 'Epcot', 'SeaWorld', 'Busch Gardens'], 5)).toEqual([
      'Parques, na ordem de preferência: Magic Kingdom, Epcot, SeaWorld, Busch Gardens',
      'Dias livres para parques: 5',
      'Distribuição: 4 parque(s) em dias inteiros e 1 dia(s) de descanso entre eles; 2 vez(es) dois parques em dias seguidos (alterne um mais intenso com um mais leve).'
    ]);
    expect(linhasParques(['A', 'B', 'C'], 2)[3]).toBe(
      'Não cabem: C. Use os 2 primeiros e cite os demais como opcionais.'
    );
  });
});
