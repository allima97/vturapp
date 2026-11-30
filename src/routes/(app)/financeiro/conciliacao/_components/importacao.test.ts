import { describe, expect, it } from 'vitest';
import {
  buildSituacaoCell,
  montarLinhasPreviaImportacao,
  normalizeRexturLocalizador,
  parsePtBrNullable,
  parsePtBrNumberInput,
  rotuloVendedorImportacao
} from './importacao';
import type { ConciliacaoItem } from './types';

describe('importação da conciliação', () => {
  it('converte números no formato brasileiro', () => {
    expect(parsePtBrNumberInput('R$ 1.234,56')).toBe(1234.56);
    expect(parsePtBrNumberInput('12,5')).toBe(12.5);
    expect(parsePtBrNumberInput('abc')).toBe(0);
    expect(parsePtBrNumberInput('')).toBe(0);
    expect(parsePtBrNullable('')).toBeNull();
    expect(parsePtBrNullable('0,00')).toBe(0);
  });

  it('normaliza o localizador Rextur', () => {
    expect(normalizeRexturLocalizador('  rextur - ab12cd ')).toBe('AB12CD');
    expect(normalizeRexturLocalizador(null)).toBe('');
  });

  it('rótulo do vendedor: nome, atribuído sem nome, ignorado e pendente', () => {
    const vendedores = [{ id: 'v1', nome_completo: 'Ana Souza' }];
    expect(rotuloVendedorImportacao('v1', 'BAIXA', vendedores)).toBe('Ana Souza');
    expect(rotuloVendedorImportacao('v9', 'BAIXA', vendedores)).toBe('Vendedor atribuído');
    expect(rotuloVendedorImportacao(null, 'estorno', vendedores)).toBe('Ignorado');
    expect(rotuloVendedorImportacao(null, 'BAIXA', vendedores)).toBe('Pendente');
  });

  it('prévia usa o vendedor e a venda encontrados na busca', () => {
    const [linha] = montarLinhasPreviaImportacao(
      [{ documento: ' 123 ', status: 'BAIXA', descricao: 'BAIXA X', valor_lancamentos: 100 }],
      '2027-01-10',
      { '123': { vendedor_id: 'v1', venda_id: 'vd1', diff_total: 5 } as never },
      (id) => (id ? `vend:${id}` : 'Pendente')
    );
    expect(linha).toMatchObject({
      documento: '123',
      movimento_data: '2027-01-10',
      ranking_vendedor_id: 'v1',
      venda_id: 'vd1',
      vendedor_ranking: 'vend:v1',
      tem_diferenca: true,
      diff_total: 5
    });
  });

  it('célula de situação escapa o nome do vendedor', () => {
    const html = buildSituacaoCell({
      conciliado: true,
      ranking_vendedor: { nome_completo: '<img onerror=x>' },
      is_baixa_rac: true
    } as unknown as ConciliacaoItem);
    expect(html).toContain('Conciliado');
    expect(html).toContain('&lt;img onerror=x&gt;');
    expect(html).not.toContain('<img');
    expect(html).toContain('Baixa RAC');
  });
});
