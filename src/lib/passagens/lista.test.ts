import { describe, expect, it } from 'vitest';
import { nomePassageiroLegivel, situacaoVoo } from './lista';

describe('nomePassageiroLegivel', () => {
  it('tira a caixa alta e mantém partículas em minúsculas', () => {
    expect(nomePassageiroLegivel('SILVA/MARIA DA LUZ MRS')).toBe('Silva/Maria da Luz Mrs');
    expect(nomePassageiroLegivel('JOÃO DE SOUZA')).toBe('João de Souza');
    expect(nomePassageiroLegivel('')).toBe('');
  });
});

describe('situacaoVoo', () => {
  const hoje = '2026-12-17';
  it('classifica pela data', () => {
    expect(situacaoVoo('2026-12-13', hoje)).toBe('realizado');
    expect(situacaoVoo('2026-12-17', hoje)).toBe('checkin');
    expect(situacaoVoo('2026-12-19T10:00', hoje)).toBe('checkin');
    expect(situacaoVoo('2026-12-20', hoje)).toBe('proximo');
    expect(situacaoVoo('', hoje)).toBe('sem-data');
  });
  it('vira o ano corretamente', () => {
    expect(situacaoVoo('2027-01-01', '2026-12-30')).toBe('checkin');
  });
});
