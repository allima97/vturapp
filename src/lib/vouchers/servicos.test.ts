import { describe, expect, it } from 'vitest';
import {
  CONFIG_SERVICOS,
  TIPOS_SERVICO,
  camposPendentes,
  normalizarServico,
  noitesEntre,
  payloadServico,
  rotuloVoucher,
  servicoVazio,
  tipoDoVoucher,
  valorExibicao,
  colunasGrade
} from './servicos';

describe('vouchers de serviço', () => {
  it('identifica o tipo pelo provider e mantém circuitos com a operadora', () => {
    expect(tipoDoVoucher('hotel')).toBe('hotel');
    expect(tipoDoVoucher('europamundo')).toBe('circuito');
    expect(tipoDoVoucher(null)).toBe('circuito');
    expect(rotuloVoucher('seguro')).toBe('Seguro Viagem');
    expect(rotuloVoucher('special_tours')).toBe('Special Tours');
  });

  it('cada tipo tem campos com chaves únicas e um item com título', () => {
    for (const tipo of TIPOS_SERVICO) {
      const config = CONFIG_SERVICOS[tipo];
      for (const campos of [config.campos, config.item.campos, config.passageiros.campos]) {
        const chaves = campos.map((c) => c.chave);
        expect(new Set(chaves).size).toBe(chaves.length);
      }
      const vazio = servicoVazio(tipo);
      expect(vazio.itens).toHaveLength(1);
      expect(typeof config.item.titulo(vazio.itens[0], 0, vazio.itens)).toBe('string');
    }
  });

  it('normaliza dados desconhecidos sem aceitar campos fora da configuração', () => {
    const dados = normalizarServico('ingresso', {
      campos: { localizador: ' ABC ', invasor: 'x' },
      itens: [{ atracao: 'Coliseu', data: '2027-01-10', script: '<b>' }],
      passageiros: 'não é lista'
    });
    expect(dados.campos.localizador).toBe('ABC');
    expect('invasor' in dados.campos).toBe(false);
    expect(dados.itens[0]).not.toHaveProperty('script');
    expect(dados.passageiros).toEqual([]);
  });

  it('aponta os obrigatórios em branco e o período invertido', () => {
    const dados = servicoVazio('hotel');
    dados.campos.check_in = '2027-02-10';
    dados.campos.check_out = '2027-02-08';
    const faltas = camposPendentes('hotel', dados);
    expect(faltas).toContain('Nome do hotel');
    expect(faltas).toContain('Nº de confirmação do hotel');
    expect(faltas).toContain('ao menos um hóspede');
    expect(faltas).toContain('período com a data final antes da inicial');
  });

  it('monta o corpo da API com nome, período, passageiros e sem itens vazios', () => {
    const dados = servicoVazio('trem');
    dados.campos.localizador = 'PNR123';
    dados.campos.operadora = 'Trenitalia';
    dados.itens = [
      {
        ...dados.itens[0],
        estacao_origem: 'Roma Termini',
        cidade_origem: 'Roma',
        estacao_destino: 'Firenze SMN',
        cidade_destino: 'Florença',
        partida: '2027-03-05T09:15',
        chegada: '2027-03-05T10:51'
      },
      { ...dados.itens[0] }
    ];
    dados.passageiros = [
      { nome: 'MARIA SILVA', documento: '' },
      { nome: ' ', documento: '' }
    ];
    const body = payloadServico('trem', dados, { viagem_id: 'v1' });
    expect(body).toMatchObject({
      provider: 'trem',
      nome: 'Trem Roma → Florença',
      codigo_fornecedor: 'PNR123',
      operador: 'Trenitalia',
      passageiros: 'MARIA SILVA',
      data_inicio: '2027-03-05',
      data_fim: '2027-03-05',
      viagem_id: 'v1',
      dias: [],
      hoteis: []
    });
    const servico = (body.extra_data as { servico: { itens: unknown[]; passageiros: unknown[] } })
      .servico;
    expect(servico.itens).toHaveLength(1);
    expect(servico.passageiros).toHaveLength(1);
  });

  it('calcula noites e formata datas para leitura', () => {
    expect(noitesEntre('2027-01-10', '2027-01-13')).toBe(3);
    expect(noitesEntre('2027-01-10', '2027-01-10')).toBeNull();
    expect(valorExibicao({ chave: 'd', rotulo: 'D', tipo: 'date' }, '2027-01-10')).toBe(
      '10/01/2027'
    );
    expect(
      valorExibicao({ chave: 'p', rotulo: 'P', tipo: 'datetime-local' }, '2027-01-10T09:05')
    ).toBe('10/01/2027 • 09:05');
  });

  it('destaca check-in e check-out do hotel com o número de noites', () => {
    const dados = servicoVazio('hotel');
    dados.campos.check_in = '2027-01-10';
    dados.campos.check_out = '2027-01-12';
    const destaque = CONFIG_SERVICOS.hotel.destaque?.(dados);
    expect(destaque?.centro).toBe('2 NOITES');
    expect(destaque?.origem.quando).toBe('A partir das 14:00');
  });
});

describe('grade do comprovante', () => {
  it('distribui os campos por igual', () => {
    expect([1, 3, 5, 6, 7, 8, 9].map(colunasGrade)).toEqual([1, 3, 5, 3, 4, 4, 3]);
  });
});
