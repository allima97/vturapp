import { describe, expect, it } from 'vitest';
import { HOTEL_APTO_OPTIONS, opcoesApto } from './tipos';

describe('opções de apto (tipo)', () => {
  it('traz os tipos usados pela agência', () => {
    expect(HOTEL_APTO_OPTIONS).toEqual([
      'Individual',
      'Duplo',
      'Triplo',
      'Quádruplo',
      'Quíntuplo',
      'Sêxtuplo',
      '01 Quarto c/ 01 Banheiro',
      '02 Quartos c/ 01 Banheiro',
      '02 Quartos c/ 02 Banheiros'
    ]);
    expect(opcoesApto('Duplo')).toHaveLength(9);
    expect(opcoesApto('')).toHaveLength(9);
  });

  it('valor antigo fora da lista continua selecionável', () => {
    const opcoes = opcoesApto('Duplo Superior');
    expect(opcoes).toHaveLength(10);
    expect(opcoes[9]).toEqual({ value: 'Duplo Superior', label: 'Duplo Superior' });
  });
});
