// Escopo por empresa das consultorias.
//
// A tabela consultorias_online não tem company_id: a empresa de uma consultoria é a
// empresa de quem a criou (created_by → users.company_id). Antes, gestor e master viam
// e editavam consultorias de TODAS as empresas, e o .ics não filtrava nada.
//
// Regra (a mesma que o resto do app usa para escopo por empresa):
//   - admin do sistema: sem filtro;
//   - gestor / master: consultorias criadas por usuários das empresas do seu escopo
//     (gestor: a própria empresa; master: o portfólio), mais as próprias;
//   - demais perfis: só as próprias.
import type { DataClient } from '$lib/server/data';
import type { UserScope } from '$lib/server/v1';
import { isUuid } from '$lib/server/v1';
import { chunkArray } from '$lib/utils/array';

/** Lote pequeno para ficar abaixo do limite de parâmetros por consulta do D1. */
export const CONSULTORIA_IN_BATCH = 80;

/**
 * IDs dos autores cujas consultorias o usuário pode ver/editar.
 * `null` = sem restrição (admin do sistema).
 */
export async function resolveConsultoriaAutorIds(
  client: DataClient,
  scope: UserScope,
  userId: string
): Promise<string[] | null> {
  if (scope.isAdmin) return null;

  const autores = new Set<string>([userId]);
  if (!scope.isGestor && !scope.isMaster) return Array.from(autores);

  const empresas = Array.from(new Set((scope.companyIds || []).filter(isUuid)));
  for (const lote of chunkArray(empresas, CONSULTORIA_IN_BATCH)) {
    const { data, error } = await client.from('users').select('id').in('company_id', lote);
    if (error) throw error;
    for (const row of (data || []) as Array<{ id?: string | null }>) {
      if (row?.id) autores.add(String(row.id));
    }
  }
  return Array.from(autores);
}

export function podeAcessarConsultoria(
  autorIds: string[] | null,
  createdBy: string | null | undefined
) {
  if (autorIds === null) return true;
  return Boolean(createdBy) && autorIds.includes(String(createdBy));
}
