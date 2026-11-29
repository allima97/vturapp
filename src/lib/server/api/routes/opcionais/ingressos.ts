// GET /api/v1/opcionais/ingressos?cidade=…&cidade_id=… — sugestões de ingressos
// da cidade (catálogo aprendido dos roteiros e orçamentos da empresa).
import { json, type RequestEvent } from '@sveltejs/kit';
import { destinoIdValido } from '$lib/destinoIdentidade';
import { listarIngressos } from '$lib/server/catalogoIngressos';
import { NO_STORE_HEADERS } from '$lib/server/httpCache';
import {
  ensureModuloAccess,
  getAdminClient,
  logServerError,
  requireAuthenticatedUser,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';

export async function handleOpcionaisIngressosGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);
    ensureModuloAccess(scope, ['Orcamentos'], 1, 'Sem acesso ao catálogo de ingressos.');
    const db = event.platform?.env?.DB;
    if (!db) return json({ items: [] }, { headers: NO_STORE_HEADERS });
    const cidade = String(event.url.searchParams.get('cidade') || '').trim();
    const cidadeId = event.url.searchParams.get('cidade_id');
    if (cidade.length > 200 || (cidadeId !== null && !destinoIdValido(cidadeId)))
      return json({ error: 'Cidade inválida.' }, { status: 400, headers: NO_STORE_HEADERS });
    const items = await listarIngressos(db, scope.companyId, cidade, cidadeId).catch((err) => {
      logServerError('[ingressos] falha ao listar o catálogo', err);
      return [];
    });
    return json({ items }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar sugestões de ingressos.');
  }
}
