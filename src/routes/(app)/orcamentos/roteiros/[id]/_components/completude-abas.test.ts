import { describe, expect, it } from 'vitest';
import { calcularCompletudeAbas } from './completude-abas';
import { newInvestimento, newPagamento } from './tipos';
import type { RotDia, RotHotel } from './tipos';

const dia = (over: Partial<RotDia> = {}): RotDia => ({
  ordem: 0,
  cidade: 'Roma',
  percurso: '',
  data: '',
  descricao: '',
  ...over
});

const hotel = (over: Partial<RotHotel> = {}): RotHotel =>
  ({
    ordem: 0,
    cidade: 'Roma',
    hotel: 'Hotel X',
    endereco: '',
    data_inicio: '2027-01-10',
    data_fim: '2027-01-12',
    noites: 2,
    qtd_apto: 1,
    apto: '',
    categoria: '',
    ...over
  }) as RotHotel;

const base = {
  dias: [dia()],
  hoteis: [] as RotHotel[],
  investimentos: [{ ...newInvestimento(0), valor_por_pessoa: 1000 }],
  pagamentos: [{ ...newPagamento(0), forma_pagamento: 'Pix' }],
  contagens: { itinerario: 1, hoteis: 0, trem: 0, passeios: 2, investimento: 1, pagamento: 1 }
};

describe('calcularCompletudeAbas', () => {
  it('marca tudo ok num roteiro completo e deixa abas vazias sem indicador', () => {
    const r = calcularCompletudeAbas(base);
    expect(r.itinerario.status).toBe('ok');
    expect(r.investimento.status).toBe('ok');
    expect(r.pagamento.status).toBe('ok');
    expect(r.passeios.status).toBe('ok');
    expect(r.trem.status).toBeNull();
    expect(r.hoteis.status).toBeNull();
  });

  it('acusa investimento sem valor e pagamento vazio', () => {
    const r = calcularCompletudeAbas({
      ...base,
      investimentos: [{ ...newInvestimento(0), tipo: 'Por pessoa' }],
      pagamentos: []
    });
    expect(r.investimento).toEqual({ status: 'pendente', motivo: 'Falta informar o valor' });
    expect(r.pagamento.status).toBe('pendente');
  });

  it('acusa itinerário vazio ou com dia sem cidade', () => {
    expect(calcularCompletudeAbas({ ...base, dias: [] }).itinerario.status).toBe('pendente');
    const r = calcularCompletudeAbas({
      ...base,
      dias: [dia(), dia({ cidade: '', descricao: 'x' })]
    });
    expect(r.itinerario.motivo).toBe('Há dia sem cidade ou título');
  });

  it('acusa hotel começado sem nome ou sem datas', () => {
    expect(calcularCompletudeAbas({ ...base, hoteis: [hotel()] }).hoteis.status).toBe('ok');
    expect(calcularCompletudeAbas({ ...base, hoteis: [hotel({ hotel: '' })] }).hoteis.motivo).toBe(
      'Há hotel sem nome'
    );
    expect(
      calcularCompletudeAbas({ ...base, hoteis: [hotel({ data_fim: '' })] }).hoteis.status
    ).toBe('pendente');
  });
});
