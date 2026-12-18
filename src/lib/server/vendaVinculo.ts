// Vínculo opcional de vouchers e passagens com a venda (e o recibo) que os originou.
import { isUuid } from '$lib/server/v1';

type D1Like = {
  prepare: (sql: string) => {
    bind: (...values: unknown[]) => { first: <T = Record<string, unknown>>() => Promise<T | null> };
  };
};

export type VinculoVenda =
  | { ok: true; venda_id: string | null; venda_recibo_id: string | null }
  | { ok: false; error: string; status: number };

/**
 * Confere se a venda (e o recibo, quando informado) existe e é da mesma empresa do voucher.
 * Sem venda informada, o voucher segue sem vínculo.
 */
export async function validarVinculoVenda(
  db: D1Like | undefined,
  companyId: string | null,
  vendaIdBruto: unknown,
  reciboIdBruto: unknown
): Promise<VinculoVenda> {
  const vendaId = typeof vendaIdBruto === 'string' ? vendaIdBruto.trim() : '';
  const reciboId = typeof reciboIdBruto === 'string' ? reciboIdBruto.trim() : '';
  if (!vendaId) return { ok: true, venda_id: null, venda_recibo_id: null };
  if (!isUuid(vendaId) || (reciboId && !isUuid(reciboId)))
    return { ok: false, error: 'Venda inválida.', status: 400 };
  if (!companyId) return { ok: false, error: 'Venda fora do escopo.', status: 403 };
  if (!db) throw new Error('Banco D1 indisponível nesta requisição.');
  const venda = await db
    .prepare('SELECT company_id FROM legado_vendas WHERE id = ?')
    .bind(vendaId)
    .first<{ company_id: string | null }>();
  if (!venda || venda.company_id !== companyId)
    return { ok: false, error: 'Venda não encontrada ou fora do escopo.', status: 403 };
  if (reciboId) {
    const recibo = await db
      .prepare('SELECT id FROM legado_vendas_recibos WHERE id = ? AND venda_id = ?')
      .bind(reciboId, vendaId)
      .first<{ id: string }>();
    if (!recibo) return { ok: false, error: 'Recibo não pertence à venda.', status: 400 };
  }
  return { ok: true, venda_id: vendaId, venda_recibo_id: reciboId || null };
}
