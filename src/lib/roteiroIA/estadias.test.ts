import { describe, expect, it } from 'vitest';
import {
  descricaoPadrao,
  estadiasValidas,
  extrairEstadiasDoTexto,
  linhasPlano,
  planoDeDias
} from './estadias';

// Texto real de um consultor (com o ano da 1ª estadia digitado pela metade).
const TEXTO =
  'Refaça obedecendo itinerário : Em Lisboa, período de 10 fev a 17 fev 202, no hotel Vip Executive Suites Do Marquês, em Obidos, período de 17 fev a 18 fev 2027, no hotel The Literary Man - Óbidos Hotel, em Fatima, período de 18 fev a 20 fev 2027, no hotel Grace Smart Design Hotel, em Coimbra, período de 20 fev a 21 fev 2027, no hotel Hotel Vila Galé Coimbra, em Guimaraes, período de 21 fev a 22 fev 2027, no hotel Eurostars Santa Luzia, em Porto, período de 22 fev a 27 fev 2027, no hotel Hotel Cristal Porto,';

describe('extrairEstadiasDoTexto', () => {
  it('lê as 6 estadias do texto do consultor, deduzindo o ano incompleto', () => {
    expect(extrairEstadiasDoTexto(TEXTO, '2027-02-09')).toEqual([
      { cidade: 'Lisboa', data_inicio: '2027-02-10', data_fim: '2027-02-17' },
      { cidade: 'Obidos', data_inicio: '2027-02-17', data_fim: '2027-02-18' },
      { cidade: 'Fatima', data_inicio: '2027-02-18', data_fim: '2027-02-20' },
      { cidade: 'Coimbra', data_inicio: '2027-02-20', data_fim: '2027-02-21' },
      { cidade: 'Guimaraes', data_inicio: '2027-02-21', data_fim: '2027-02-22' },
      { cidade: 'Porto', data_inicio: '2027-02-22', data_fim: '2027-02-27' }
    ]);
  });

  it('aceita dd/mm, "de 10 a 17 de março" e virada de ano', () => {
    expect(
      extrairEstadiasDoTexto(
        'em Roma de 28/12 a 02/01; em Paris, período de 2 a 5 de janeiro',
        '2026-12-27'
      )
    ).toEqual([
      { cidade: 'Roma', data_inicio: '2026-12-28', data_fim: '2027-01-02' },
      { cidade: 'Paris', data_inicio: '2027-01-02', data_fim: '2027-01-05' }
    ]);
  });

  it('ignora texto sem período', () => {
    expect(extrairEstadiasDoTexto('2 noites em Lima, ritmo tranquilo', '2027-02-09')).toEqual([]);
  });
});

describe('planoDeDias', () => {
  const estadias = extrairEstadiasDoTexto(TEXTO, '2027-02-09');

  it('um dia por data, com saída, chegada, trocas e retorno, sem pular nenhum', () => {
    const plano = planoDeDias({
      origem: 'São Paulo',
      estadias,
      data_inicio: '2027-02-09',
      data_fim: '2027-02-27'
    })!;
    expect(plano).toHaveLength(19);
    expect(plano.map((p) => p.dia)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
    expect(plano[0]).toMatchObject({
      cidade: 'Lisboa',
      percurso: 'São Paulo → Lisboa',
      tipo: 'saida'
    });
    expect(plano[1]).toMatchObject({ cidade: 'Lisboa', percurso: '', tipo: 'chegada' });
    expect(plano.slice(2, 8).every((p) => p.cidade === 'Lisboa' && p.tipo === 'estadia')).toBe(
      true
    );
    expect(plano[8]).toMatchObject({
      cidade: 'Obidos',
      percurso: 'Lisboa → Obidos',
      tipo: 'troca'
    });
    expect(plano[9]).toMatchObject({
      cidade: 'Fatima',
      percurso: 'Obidos → Fatima',
      tipo: 'troca'
    });
    expect(plano[10]).toMatchObject({ cidade: 'Fatima', tipo: 'estadia' });
    expect(plano[11]).toMatchObject({ cidade: 'Coimbra', tipo: 'troca' });
    expect(plano[12]).toMatchObject({ cidade: 'Guimaraes', tipo: 'troca' });
    expect(plano[13]).toMatchObject({
      cidade: 'Porto',
      percurso: 'Guimaraes → Porto',
      tipo: 'troca'
    });
    expect(plano.slice(14, 18).every((p) => p.cidade === 'Porto' && p.tipo === 'estadia')).toBe(
      true
    );
    expect(plano[18]).toMatchObject({
      cidade: 'Porto',
      percurso: 'Porto → São Paulo',
      tipo: 'retorno'
    });
    expect(linhasPlano(plano).split('\n')).toHaveLength(19);
  });

  it('chegada no dia 1 quando a viagem começa no check-in', () => {
    const plano = planoDeDias({
      origem: 'São Paulo',
      estadias,
      data_inicio: '2027-02-10',
      data_fim: '2027-02-27'
    })!;
    expect(plano[0]).toMatchObject({
      cidade: 'Lisboa',
      percurso: 'São Paulo → Lisboa',
      tipo: 'chegada'
    });
    expect(plano).toHaveLength(18);
  });

  it('sem estadias no período → null', () => {
    expect(
      planoDeDias({ origem: 'SP', estadias: [], data_inicio: '2027-02-10', data_fim: '2027-02-12' })
    ).toBeNull();
  });

  it('texto padrão para dia de troca', () => {
    expect(
      descricaoPadrao(
        { dia: 9, cidade: 'Obidos', percurso: 'Lisboa → Obidos', tipo: 'troca' },
        'SP'
      )
    ).toBe('Café da manhã. Check-out e deslocamento de Lisboa para Obidos. Check-in no hotel.');
  });
});

describe('estadiasValidas', () => {
  it('descarta itens sem cidade ou com datas invertidas', () => {
    expect(
      estadiasValidas([
        { cidade: 'Porto', data_inicio: '2027-02-22', data_fim: '2027-02-27' },
        { cidade: '', data_inicio: '2027-02-22', data_fim: '2027-02-27' },
        { cidade: 'X', data_inicio: '2027-02-27', data_fim: '2027-02-22' }
      ])
    ).toEqual([{ cidade: 'Porto', data_inicio: '2027-02-22', data_fim: '2027-02-27' }]);
  });
});
