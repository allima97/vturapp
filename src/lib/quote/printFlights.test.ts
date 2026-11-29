import { describe, expect, it } from 'vitest';
import {
  compararEmbarque,
  renderPreviewFlights,
  sortFlightsByDeparture,
  type PrintFlight
} from './printFlights';

function voo(parcial: Partial<PrintFlight>): PrintFlight {
  return {
    trecho: '',
    cia_aerea: '',
    descricao: '',
    data_inicio: '',
    data_fim: '',
    data_voo: '',
    classe_reserva: '',
    hora_saida: '',
    aeroporto_saida: '',
    duracao_voo: '',
    hora_chegada: '',
    aeroporto_chegada: '',
    tarifa_nome: '',
    ...parcial
  };
}

describe('sortFlightsByDeparture', () => {
  it('ordena por data e hora de embarque, mantendo sem data no fim', () => {
    const lista = [
      voo({ descricao: 'ida', data_voo: '2027-01-21', hora_saida: '22:50' }),
      voo({ descricao: 'jnb-cpt', data_voo: '2027-01-22', hora_saida: '16:20' }),
      voo({ descricao: 'volta', data_voo: '2027-01-29', hora_saida: '15:35' }),
      voo({ descricao: 'cpt-jnb', data_voo: '2027-01-26', hora_saida: '06:05' }),
      voo({ descricao: 'sem-data' }),
      voo({ descricao: 'cedo', data_voo: '22/01/2027', hora_saida: '9:00' })
    ];
    expect(sortFlightsByDeparture(lista).map((v) => v.descricao)).toEqual([
      'ida',
      'cedo',
      'jnb-cpt',
      'cpt-jnb',
      'volta',
      'sem-data'
    ]);
  });

  it('não altera a lista original', () => {
    const lista = [voo({ data_voo: '2027-02-01' }), voo({ data_voo: '2027-01-01' })];
    sortFlightsByDeparture(lista);
    expect(lista[0].data_voo).toBe('2027-02-01');
  });
});

describe('renderPreviewFlights — escape de HTML (XSS)', () => {
  const payload = '<img src=x onerror="alert(1)">';

  it('não deixa HTML de nenhum campo passar cru', () => {
    const html = renderPreviewFlights(
      [
        voo({
          trecho: `${payload} → ${payload}`,
          cia_aerea: payload,
          descricao: payload,
          classe_reserva: payload,
          tarifa_nome: payload,
          hora_saida: payload,
          hora_chegada: payload,
          aeroporto_saida: payload,
          aeroporto_chegada: payload,
          data_voo: '2027-01-21'
        })
      ],
      (v) => String(v || '')
    );
    expect(html).not.toContain('<img');
    expect(html).not.toMatch(/onerror="/);
    expect(html).toContain('&lt;img');
  });
});

describe('compararEmbarque', () => {
  it('ordena por data, depois por hora, e deixa sem data no fim', () => {
    expect(compararEmbarque({ data: '2027-01-22', hora: '16:20' }, { data: '2027-01-22', hora: '09:00' })).toBe(1);
    expect(compararEmbarque({ data: '2027-01-21' }, { data: '2027-01-22' })).toBe(-1);
    expect(compararEmbarque({ data: '' }, { data: '2027-01-22' })).toBe(1);
    expect(compararEmbarque({ data: '2027-01-22' }, { data: '2027-01-22' })).toBe(0);
  });
});
