// Migrado para Hono de src/routes/api/v1/roteiros/list/+server.ts — corpo IDÊNTICO ao original
// (só nome/assinatura do handler e caminhos de import mudaram). Ver src/lib/server/api/app.ts.
import { json, type RequestEvent } from '@sveltejs/kit';
import {
  getAdminClient,
  requireAuthenticatedUser,
  resolveUserScope,
  ensureModuloAccess,
  toErrorResponse
} from '$lib/server/v1';
import { DYNAMIC_READ_HEADERS } from '$lib/server/httpCache';
import { revisaoRoteiroAtiva } from '$lib/config/destinosGeograficos';

function applyRoteiroScope<
  T extends { eq: (column: string, value: string | null | undefined) => T }
>(
  query: T,
  scope: {
    isAdmin?: boolean;
    isGestor?: boolean;
    isMaster?: boolean;
    userId?: string | null;
    companyId?: string | null;
  }
) {
  if (!scope.isAdmin && !scope.isGestor && !scope.isMaster) {
    return query.eq('created_by', scope.userId);
  }

  if (scope.companyId && !scope.isAdmin && !scope.isMaster) {
    return query.eq('company_id', scope.companyId);
  }

  return query;
}

type OrcamentoDoRoteiro = { status: string; cliente: string | null };

/** Status do orçamento mais recente gerado a partir de cada roteiro (uma consulta só). */
async function buscarStatusOrcamentos(
  client: ReturnType<typeof getAdminClient>,
  ids: string[]
): Promise<Map<string, OrcamentoDoRoteiro>> {
  const mapa = new Map<string, OrcamentoDoRoteiro>();
  if (!ids.length) return mapa;
  const { data, error } = await client
    .from('quote')
    .select('roteiro_id, status_negociacao, client_name, updated_at')
    .in('roteiro_id', ids)
    .order('updated_at', { ascending: false })
    .limit(1000);
  // Status é informativo: se a consulta falhar, a lista sai sem ele em vez de quebrar.
  if (error || !data) return mapa;
  for (const row of data as Array<{
    roteiro_id: string | null;
    status_negociacao: string | null;
    client_name: string | null;
  }>) {
    if (!row.roteiro_id || mapa.has(row.roteiro_id)) continue;
    mapa.set(row.roteiro_id, {
      status: String(row.status_negociacao || 'novo')
        .trim()
        .toLowerCase(),
      cliente: row.client_name || null
    });
  }
  return mapa;
}

export async function handleRoteirosListGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    ensureModuloAccess(scope, ['Orcamentos'], 1, 'Sem acesso a Roteiros.');

    const { data, error } = await applyRoteiroScope(
      client
        .from('roteiro_personalizado')
        .select(
          `id, nome, duracao, inicio_cidade, fim_cidade, cliente_nome, created_at, updated_at${revisaoRoteiroAtiva ? ', revisao' : ''}`
        )
        .order('updated_at', { ascending: false })
        .limit(200),
      scope
    );

    if (error) throw error;

    const roteiros = (data || []) as Array<Record<string, unknown> & { id: string }>;
    const statusPorRoteiro = await buscarStatusOrcamentos(
      client,
      roteiros.map((r) => r.id)
    );

    return json(
      {
        roteiros: roteiros.map((r) => {
          const orcamento = statusPorRoteiro.get(r.id);
          return {
            ...r,
            // Sem orçamento gerado = rascunho; com orçamento, segue a negociação mais recente.
            status: orcamento?.status || 'rascunho',
            cliente_nome: r.cliente_nome || orcamento?.cliente || null
          };
        })
      },
      { headers: DYNAMIC_READ_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar roteiros.');
  }
}
