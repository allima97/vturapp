import { describe, expect, it } from 'vitest';
import {
  aplicarEstadiasNosHoteis,
  compararComHoteis,
  itensDoRoteiro,
  linhasDosHoteis
} from './estadias-hoteis';
import { newHotel, newPasseio, newTransporte, type RotHotel } from './tipos';

const hotel = (
  cidade: string,
  nome: string,
  ci: string,
  co: string,
  extra: Partial<RotHotel> = {}
) => ({
  ...newHotel(0),
  cidade,
  hotel: nome,
  data_inicio: ci,
  data_fim: co,
  ...extra
});
let n = 0;
const id = () => `x${++n}`;

describe('estadias ⇄ aba Hotéis', () => {
  const hoteis = [
    hotel('Lisboa, Portugal', 'Vip Marquês', '2027-02-10', '2027-02-17', {
      valor_final: 1000,
      apto: 'Duplo'
    }),
    hotel('Fátima', 'Grace', '2027-02-18', '2027-02-19'),
    hotel('Porto', 'Cristal', '2027-02-22', '2027-02-27'),
    hotel('Sintra', 'Pestana', '2027-02-08', '2027-02-10')
  ];
  const linhas = [
    { id: id(), cidade: 'Lisboa', hotel: '', data_inicio: '2027-02-10', data_fim: '2027-02-17' },
    {
      id: id(),
      cidade: 'Fátima',
      hotel: 'Grace',
      data_inicio: '2027-02-18',
      data_fim: '2027-02-20'
    },
    {
      id: id(),
      cidade: 'Coimbra',
      hotel: 'Vila Galé',
      data_inicio: '2027-02-20',
      data_fim: '2027-02-21'
    },
    { id: id(), cidade: 'Porto', hotel: '', data_inicio: '2027-02-22', data_fim: '2027-02-27' }
  ];

  it('compara: igual, atualiza, novo e extras', () => {
    const c = compararComHoteis(linhas, hoteis);
    expect(c.linhas.map((l) => [l.linha.cidade, l.acao, l.indice])).toEqual([
      ['Lisboa', 'igual', 0],
      ['Fátima', 'atualiza', 1],
      ['Coimbra', 'novo', null],
      ['Porto', 'igual', 2]
    ]);
    expect(c.extras).toEqual([3]);
  });

  it('aplica sem perder valores, cria o novo e só remove o extra escolhido', () => {
    const c = compararComHoteis(linhas, hoteis);
    const manter = aplicarEstadiasNosHoteis(hoteis, c, new Set(), newHotel);
    expect(manter.map((h) => [h.cidade, h.hotel, h.data_inicio, h.data_fim, h.ordem])).toEqual([
      ['Sintra', 'Pestana', '2027-02-08', '2027-02-10', 0],
      ['Lisboa, Portugal', 'Vip Marquês', '2027-02-10', '2027-02-17', 1],
      ['Fátima', 'Grace', '2027-02-18', '2027-02-20', 2],
      ['Coimbra', 'Vila Galé', '2027-02-20', '2027-02-21', 3],
      ['Porto', 'Cristal', '2027-02-22', '2027-02-27', 4]
    ]);
    expect(manter[1].valor_final).toBe(1000);
    expect(manter[2].noites).toBe(2);
    const sem = aplicarEstadiasNosHoteis(hoteis, c, new Set([3]), newHotel);
    expect(sem.map((h) => h.cidade)).not.toContain('Sintra');
  });

  it('importa os hotéis como linhas (cidade curta, ordem de check-in)', () => {
    expect(linhasDosHoteis(hoteis, id).map((l) => l.cidade)).toEqual([
      'Sintra',
      'Lisboa',
      'Fátima',
      'Porto'
    ]);
  });
});

describe('itensDoRoteiro', () => {
  it('voos, carro, ingresso, seguro e transfer viram itens sem horário nem valor', () => {
    const t = {
      ...newTransporte(0),
      tipo: 'Aéreo',
      trecho: 'GRU → LIS',
      data_voo: '2027-02-09',
      data_fim: '2027-02-10',
      hora_saida: '22:10',
      valor_total: 5000
    };
    const carro = {
      ...newPasseio(0, 'Aluguel de Carro'),
      cidade: 'Lisboa',
      data_inicio: '2027-02-17',
      data_fim: '2027-02-22',
      detalhes: { incluidos: [], segmentos: [], cidade_devolucao: 'Porto' }
    };
    const ingresso = {
      ...newPasseio(1, 'Ingresso'),
      passeio: 'Oceanário',
      cidade: 'Lisboa',
      data_inicio: '2027-02-13'
    };
    const seguro = {
      ...newPasseio(2, 'Seguro Viagem'),
      passeio: 'Seguro Europa',
      data_inicio: '2027-02-09',
      data_fim: '2027-02-27'
    };
    const vazio = { ...newPasseio(3, 'Passeio') };
    const itens = itensDoRoteiro([t], [carro, ingresso, seguro, vazio]);
    expect(itens.map((i) => [i.grupo, i.item])).toEqual([
      [
        'deslocamentos',
        { tipo: 'aereo', nome: 'GRU → LIS', data: '2027-02-09', data_fim: '2027-02-10' }
      ],
      [
        'deslocamentos',
        {
          tipo: 'carro',
          nome: 'Aluguel de carro',
          data: '2027-02-17',
          data_fim: '2027-02-22',
          cidade: 'Lisboa',
          destino: 'Porto'
        }
      ],
      [
        'programacao',
        { tipo: 'ingresso', nome: 'Oceanário', data: '2027-02-13', cidade: 'Lisboa' }
      ],
      ['inclui', { tipo: 'seguro', nome: 'Seguro Europa' }]
    ]);
  });
});
