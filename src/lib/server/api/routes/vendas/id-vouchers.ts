/**
 * GET /api/v1/vendas/[id]/vouchers
 *
 * Vouchers e passagens ligados à venda, com o recibo (serviço) de cada um.
 * A tela da venda usa para mostrar o que já foi emitido e o botão "Emitir voucher".
 */
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import {
  ensureModuloAccess,
  getAdminClient,
  isUuid,
  requireAuthenticatedUser,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';
import { DYNAMIC_READ_HEADERS, NO_STORE_HEADERS } from '$lib/server/httpCache';
import { hrefVoucherEmitido, type VoucherDaVenda } from '$lib/vouchers/venda';
import { tipoDoVoucher } from '$lib/vouchers/servicos';

export async function handleVendasIdVouchersGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);
    if (!scope.isAdmin && !scope.isMaster && !scope.isGestor) {
      ensureModuloAccess(scope, ['vendas_consulta', 'vendas'], 1, 'Sem acesso a Vendas.');
    }
    const id = String(event.params.id || '').trim();
    if (!isUuid(id))
      return json({ error: 'ID inválido.' }, { status: 400, headers: NO_STORE_HEADERS });
    const db = event.platform?.env?.DB;
    if (!db) throw new Error('Banco D1 indisponível nesta requisição.');

    const venda = await db
      .prepare('SELECT company_id FROM legado_vendas WHERE id = ?')
      .bind(id)
      .first<{ company_id: string | null }>();
    const companyId = venda?.company_id || '';
    const escopo = new Set((scope.companyIds || []).filter(Boolean));
    if (scope.companyId) escopo.add(scope.companyId);
    if (!venda || !companyId || (!scope.isAdmin && !escopo.has(companyId)))
      return json({ items: [] }, { headers: DYNAMIC_READ_HEADERS });

    const [vouchers, passagens] = await Promise.all([
      db
        .prepare(
          'SELECT id, provider, nome, venda_recibo_id FROM legado_vouchers WHERE venda_id = ? AND company_id = ? ORDER BY created_at'
        )
        .bind(id, companyId)
        .all<{ id: string; provider: string; nome: string; venda_recibo_id: string | null }>(),
      db
        .prepare(
          'SELECT id, localizador, venda_recibo_id FROM passagens WHERE venda_id = ? AND company_id = ? ORDER BY created_at'
        )
        .bind(id, companyId)
        .all<{ id: string; localizador: string; venda_recibo_id: string | null }>()
    ]);

    const items: VoucherDaVenda[] = [
      ...(vouchers.results || []).map((v) => {
        const tipo = tipoDoVoucher(v.provider);
        return {
          id: v.id,
          tipo,
          nome: v.nome,
          venda_recibo_id: v.venda_recibo_id,
          href: hrefVoucherEmitido(tipo, v.id)
        };
      }),
      ...(passagens.results || []).map((p) => ({
        id: p.id,
        tipo: 'passagem' as const,
        nome: `Passagem ${p.localizador}`,
        venda_recibo_id: p.venda_recibo_id,
        href: hrefVoucherEmitido('passagem', p.id)
      }))
    ];
    return json({ items }, { headers: DYNAMIC_READ_HEADERS });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar vouchers da venda.');
  }
}
