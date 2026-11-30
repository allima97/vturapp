// Funções puras da importação e da tabela de conciliação, tiradas do +page.svelte
// (que passava de 3.400 linhas). Sem estado: o que dependia da tela (vendedores,
// resultados da busca de vendas) entra como parâmetro.
import { buildConciliacaoMetrics } from '$lib/conciliacao/business';
import { extractRexturFromText } from '$lib/conciliacao/facialRexturExtractor';
import { todayISODateLocal } from '$lib/date';
import type { ConciliacaoLinhaInput } from '../../../../api/v1/conciliacao/_types';
import { resolveMetaDifLabel } from './formatters';
import type { ConciliacaoItem, ImportLookupMatch, ImportPreviewRow, VendedorOption } from './types';

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function normalizeRexturLocalizador(value?: string | null) {
  return String(value || '')
    .trim()
    .replace(/^REXTUR[\s-]*/i, '')
    .toUpperCase();
}

export function parseRexturConciliacaoImportText(text: string, fallbackDate?: string | null) {
  const raw = String(text || '').trim();
  if (!raw) return { linhas: [] as ConciliacaoLinhaInput[], ignored: 0 };

  const result = extractRexturFromText(raw);
  const movimentoData = fallbackDate || todayISODateLocal();
  const linhas = result.contratos.map((contrato) => {
    const localizador = normalizeRexturLocalizador(
      contrato.reserva_numero || contrato.contrato_numero
    );
    const passageiro = String(
      contrato.contratante?.nome || contrato.passageiros?.[0]?.nome || ''
    ).trim();
    const destino = String(contrato.destino || contrato.produto_principal || '').trim();
    const valorTotal = Number(contrato.total_pago ?? contrato.total_bruto ?? 0);
    const valorTaxas = Math.max(0, Number(contrato.taxas_embarque || 0));
    const valorRav = Math.max(0, Number(contrato.taxa_du || 0));

    return {
      documento: 'REXTUR',
      numero_reserva: localizador || null,
      movimento_data: movimentoData,
      status: 'BAIXA',
      descricao: ['BAIXA REXTUR', localizador ? `LOC ${localizador}` : '', passageiro, destino]
        .filter(Boolean)
        .join(' - '),
      valor_lancamentos: Number.isFinite(valorTotal) ? valorTotal : 0,
      valor_taxas: valorTaxas || null,
      valor_descontos: null,
      valor_abatimentos: null,
      valor_nao_comissionavel: valorRav || null,
      valor_comissao_loja: valorRav || null,
      percentual_comissao_loja: null,
      origem: 'rextur',
      raw: { localizador, origem: 'rextur' }
    } satisfies ConciliacaoLinhaInput;
  });

  return { linhas, ignored: 0 };
}

export function rotuloVendedorImportacao(
  rankingVendedorId: string | null,
  status: string | null | undefined,
  vendedores: VendedorOption[]
) {
  if (rankingVendedorId) {
    const found = vendedores.find((vendedor) => vendedor.id === rankingVendedorId);
    return found?.nome_completo || 'Vendedor atribuído';
  }

  const statusUpper = String(status || '').toUpperCase();
  if (statusUpper === 'ESTORNO' || statusUpper === 'OPFAX') return 'Ignorado';
  return 'Pendente';
}

export function montarLinhasPreviaImportacao(
  rows: ConciliacaoLinhaInput[],
  fallbackDate: string | null,
  lookupMatches: Record<string, ImportLookupMatch | null>,
  rotuloVendedor: (rankingVendedorId: string | null, status?: string | null) => string
): ImportPreviewRow[] {
  return rows.map((row) => {
    const hydratedRow = row as ConciliacaoLinhaInput & {
      venda_id?: string | null;
      venda_recibo_id?: string | null;
    };
    const metrics = buildConciliacaoMetrics({
      descricao: row.descricao,
      valorLancamentos: row.valor_lancamentos,
      valorTaxas: row.valor_taxas,
      valorDescontos: row.valor_descontos,
      valorAbatimentos: row.valor_abatimentos,
      valorNaoComissionavel: row.valor_nao_comissionavel,
      valorSaldo: row.valor_saldo,
      valorOpfax: row.valor_opfax,
      valorCalculadaLoja: row.valor_calculada_loja,
      valorVisaoMaster: row.valor_visao_master,
      valorComissaoLoja: row.valor_comissao_loja,
      percentualComissaoLoja: row.percentual_comissao_loja
    });

    const documento = String(row.documento || '').trim();
    const lookup = documento ? lookupMatches[documento] : null;
    const rankingVendedorId =
      String(row.ranking_vendedor_id || lookup?.vendedor_id || '').trim() || null;
    const vendaId = String(hydratedRow.venda_id || lookup?.venda_id || '').trim() || null;
    const vendaReciboId =
      String(hydratedRow.venda_recibo_id || lookup?.venda_recibo_id || '').trim() || null;
    const temDiferenca = Boolean(lookup?.diff_total != null || lookup?.diff_taxas != null);

    return {
      documento,
      numero_reserva: String(row.numero_reserva || '').trim() || null,
      movimento_data: fallbackDate || row.movimento_data || null,
      status: row.status || null,
      descricao: row.descricao || null,
      vendedor_ranking: rotuloVendedor(rankingVendedorId, row.status),
      meta_dif: resolveMetaDifLabel(
        metrics.percentualComissaoLoja,
        row.ranking_produto_id ? 'Sim' : 'Não'
      ),
      valor_lancamentos: row.valor_lancamentos ?? null,
      valor_taxas: row.valor_taxas ?? null,
      valor_descontos: row.valor_descontos ?? null,
      valor_abatimentos: row.valor_abatimentos ?? null,
      valor_nao_comissionavel: row.valor_nao_comissionavel ?? null,
      valor_venda_real: metrics.valorVendaReal,
      valor_comissao_loja: metrics.valorComissaoLoja,
      valor_saldo: row.valor_saldo ?? null,
      percentual_comissao_loja: metrics.percentualComissaoLoja,
      faixa_comissao: metrics.faixaComissao,
      ranking_vendedor_id: rankingVendedorId,
      ranking_produto_id: String(row.ranking_produto_id || '').trim() || null,
      venda_id: vendaId,
      venda_recibo_id: vendaReciboId,
      sistema_valor_total: lookup?.sistema_valor_total ?? null,
      sistema_valor_taxas: lookup?.sistema_valor_taxas ?? null,
      tem_diferenca: temDiferenca,
      diff_total: lookup?.diff_total ?? null,
      diff_taxas: lookup?.diff_taxas ?? null,
      origem: String(row.origem || '').trim() || null
    };
  });
}

export function parsePtBrNumberInput(value: string) {
  const raw = String(value || '').trim();
  if (!raw) return 0;
  const cleaned = raw
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parsePtBrNullable(value: string) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  return parsePtBrNumberInput(raw);
}

export function buildSituacaoCell(row: ConciliacaoItem) {
  const chips = [];
  chips.push(
    row.conciliado
      ? '<span class="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Conciliado</span>'
      : '<span class="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700">Pendente</span>'
  );
  if (row.ranking_vendedor?.nome_completo) {
    chips.push(
      `<span class="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">${escapeHtml(row.ranking_vendedor.nome_completo)}</span>`
    );
  } else if (!row.venda_id) {
    chips.push(
      '<span class="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Sem ranking</span>'
    );
  }
  if (row.is_baixa_rac) {
    chips.push(
      '<span class="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">Baixa RAC</span>'
    );
  }
  return `<div class="flex flex-wrap gap-1">${chips.join('')}</div>`;
}
