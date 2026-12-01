import { describe, expect, it } from 'vitest';
import { descreverSituacao, situacaoDocumento, validadeEfetiva } from './documentos';

describe('situacaoDocumento', () => {
  it('passaporte: avisa a partir de 3 meses antes da validade', () => {
    const doc = { tipo: 'passaporte', data_validade: '2027-06-15' };
    expect(situacaoDocumento(doc, '2027-03-14').status).toBe('valido');
    expect(situacaoDocumento(doc, '2027-03-15').status).toBe('a_vencer');
    expect(situacaoDocumento(doc, '2027-06-15')).toMatchObject({ status: 'a_vencer', dias: 0 });
    expect(situacaoDocumento(doc, '2027-06-16')).toMatchObject({ status: 'vencido', dias: -1 });
  });

  it('RG: vence 10 anos após a emissão e avisa 1 mês antes', () => {
    const doc = { tipo: 'rg', data_emissao: '2017-05-20', data_validade: '2099-01-01' };
    expect(validadeEfetiva(doc)).toBe('2027-05-20');
    expect(situacaoDocumento(doc, '2027-04-19').status).toBe('valido');
    expect(situacaoDocumento(doc, '2027-04-20').status).toBe('a_vencer');
    expect(situacaoDocumento(doc, '2027-05-21').status).toBe('vencido');
  });

  it('RG sem data de emissão não gera aviso', () => {
    expect(situacaoDocumento({ tipo: 'rg', data_emissao: null }).status).toBe('sem_data');
  });

  it('CNH e CIN: avisam 1 mês antes da validade', () => {
    for (const tipo of ['cnh', 'cin']) {
      const doc = { tipo, data_validade: '2027-08-31' };
      expect(situacaoDocumento(doc, '2027-07-30').status).toBe('valido');
      expect(situacaoDocumento(doc, '2027-07-31').status).toBe('a_vencer');
    }
  });

  it('descreve a situação em português', () => {
    expect(
      descreverSituacao(
        { tipo: 'passaporte', data_validade: '2027-06-15' },
        situacaoDocumento({ tipo: 'passaporte', data_validade: '2027-06-15' }, '2027-05-16')
      )
    ).toBe('Passaporte vence em 15/06/2027 (em 30 dias)');
    const rg = { tipo: 'rg', data_emissao: '2016-01-10' };
    expect(descreverSituacao(rg, situacaoDocumento(rg, '2026-01-12'))).toBe(
      'RG completou 10 anos de emissão em 10/01/2026 (há 2 dias)'
    );
  });
});
