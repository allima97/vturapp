// Migrado para Hono de src/routes/api/v1/admin/crm/+server.ts — corpo IDÊNTICO ao original
// (só nome/assinatura do handler e caminhos de import mudaram). Ver src/lib/server/api/app.ts.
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
import { readJsonBodyLimited, rejectCrossOriginRequest } from '$lib/server/requestGuards';
import { resolveThemeAssetMeta } from '$lib/cards/themeAssetMeta';
import { MASTER_LAYOUT_KEY } from '$lib/cards/officialLibrary';

const MAX_ADMIN_CRM_BODY_BYTES = 256 * 1024;

type AdminCrmBody = {
  entity?: unknown;
  action?: unknown;
  id?: unknown;
  data?: unknown;
};

function readAdminCrmBody(value: unknown): AdminCrmBody {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const body = value as Record<string, unknown>;
  return {
    entity: body.entity,
    action: body.action,
    id: body.id,
    data: body.data
  };
}

function readAdminCrmPayload(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

const ROTULO_COLUNA: Record<string, string> = {
  nome: 'nome',
  asset_url: 'URL da arte',
  categoria: 'categoria',
  categoria_id: 'categoria',
  scope: 'escopo',
  user_id: 'usuário',
  titulo: 'título',
  corpo: 'mensagem',
  icone: 'ícone'
};

// Traduz recusas do banco (D1/SQLite) em mensagens que o admin entende, sem expor SQL.
// Sem isso tudo vira 500 "Erro ao salvar CRM Admin." e a causa só aparece no log.
export function respostaRecusaBanco(error: unknown, acao: 'salvar' | 'excluir'): Response | null {
  const mensagem = String((error as { message?: unknown } | null)?.message || '');
  const coluna = /constraint failed: \w+\.(\w+)/i.exec(mensagem)?.[1] || '';
  const rotulo = ROTULO_COLUNA[coluna] || coluna;
  let texto = '';
  let status = 400;
  if (/NOT NULL constraint failed/i.test(mensagem)) {
    texto = `Preencha o campo obrigatório: ${rotulo}.`;
  } else if (/FOREIGN KEY constraint failed/i.test(mensagem)) {
    status = 409;
    texto =
      acao === 'excluir'
        ? 'Não é possível excluir: o item está em uso (por exemplo, um template usa este tema ou categoria).'
        : 'Não foi possível salvar: a categoria, a empresa ou o usuário informado não existe mais. Recarregue a página e tente de novo.';
  } else if (/UNIQUE constraint failed/i.test(mensagem)) {
    status = 409;
    texto = `Já existe um item com esse ${rotulo || 'valor'}.`;
  } else if (/CHECK constraint failed/i.test(mensagem)) {
    texto = 'Algum valor informado não é aceito. Revise os campos e tente de novo.';
  } else {
    return null;
  }
  return json({ error: texto }, { status, headers: NO_STORE_HEADERS });
}

function medidaValida(valor: unknown): number | null {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 && n <= 20000 ? n : null;
}

// Tema de arte: as colunas width_px/height_px são NOT NULL (default 0) e, num tema novo,
// user_id, categoria e os estilos também são obrigatórios. O formulário do Admin não manda
// esses campos (ou manda medidas nulas quando a arte vem por URL), então o servidor completa.
export async function prepararTema(
  client: ReturnType<typeof getAdminClient>,
  dados: Record<string, unknown>,
  modo: 'insert' | 'update',
  userId: string
): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = { ...dados };
  for (const campo of ['width_px', 'height_px'] as const) {
    if (campo in out) {
      const medida = medidaValida(out[campo]);
      if (medida === null) delete out[campo];
      else out[campo] = medida;
    }
  }
  if (modo === 'update') return out;

  if (!out.user_id) out.user_id = userId;
  if (!String(out.categoria || '').trim()) {
    let categoria = '';
    const categoriaId = String(out.categoria_id || '').trim();
    if (categoriaId) {
      const { data } = await client
        .from('crm_template_categories')
        .select('nome')
        .eq('id', categoriaId)
        .maybeSingle();
      categoria = String((data as { nome?: string } | null)?.nome || '').trim();
    }
    out.categoria = categoria || 'geral';
  }
  for (const estilo of ['title_style', 'body_style', 'signature_style'] as const) {
    if (!out[estilo] || typeof out[estilo] !== 'object') out[estilo] = {};
  }
  if (!String(out.scope || '').trim()) out.scope = 'system';
  return out;
}

// Template novo: user_id, estilos e layout_key são NOT NULL e o formulário do Admin não os envia.
export function prepararTemplate(
  dados: Record<string, unknown>,
  modo: 'insert' | 'update',
  userId: string
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...dados };
  if (modo === 'update') return out;
  if (!out.user_id) out.user_id = userId;
  for (const estilo of ['title_style', 'body_style', 'signature_style'] as const) {
    if (!out[estilo] || typeof out[estilo] !== 'object') out[estilo] = {};
  }
  if (!String(out.layout_key || '').trim()) out.layout_key = MASTER_LAYOUT_KEY;
  if (!String(out.scope || '').trim()) out.scope = 'user';
  return out;
}

export async function handleAdminCrmGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    if (!scope.isAdmin) {
      ensureModuloAccess(
        scope,
        ['admin', 'parametros_avisos', 'avisos', 'parametros'],
        1,
        'Sem acesso ao CRM Admin.'
      );
    }

    // Categorias
    const { data: categorias } = await client
      .from('crm_template_categories')
      .select('id, nome, icone, sort_order, ativo')
      .order('sort_order')
      .limit(100);

    // Temas
    const { data: temas } = await client
      .from('user_message_template_themes')
      .select(
        'id, nome, categoria_id, asset_url, storage_path, scope, greeting_text, mensagem_max_linhas, mensagem_max_palavras, assinatura_max_linhas, assinatura_max_palavras, ativo, width_px, height_px'
      )
      .order('nome')
      .limit(200);

    // Templates de mensagem
    const { data: templates } = await client
      .from('user_message_templates')
      .select('id, nome, categoria, titulo, corpo, scope, ativo')
      .order('nome')
      .limit(200);

    return json(
      {
        categorias: categorias || [],
        temas: (temas || []).map((tema: any) => ({
          ...tema,
          asset_url: resolveThemeAssetMeta(tema).asset_url
        })),
        templates: templates || []
      },
      { headers: DYNAMIC_READ_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar CRM Admin.');
  }
}

export async function handleAdminCrmPost(event: RequestEvent) {
  try {
    const originError = rejectCrossOriginRequest(event.request);
    if (originError) return originError;
    const bodyResult = await readJsonBodyLimited(event.request, MAX_ADMIN_CRM_BODY_BYTES);
    if (!bodyResult.ok) return bodyResult.response;

    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    if (!scope.isAdmin) {
      ensureModuloAccess(
        scope,
        ['admin', 'parametros_avisos', 'avisos', 'parametros'],
        3,
        'Sem permissão para editar CRM Admin.'
      );
    }

    const body = readAdminCrmBody(bodyResult.data);
    const { data: payload } = body;
    const entity = String(body.entity || '').trim();
    const action = String(body.action || '').trim();
    const id = String(body.id || '').trim();
    const payloadObject = readAdminCrmPayload(payload);

    const tableMap: Record<string, string> = {
      categoria: 'crm_template_categories',
      tema: 'user_message_template_themes',
      template: 'user_message_templates'
    };

    const table = tableMap[entity];
    if (!table)
      return json({ error: 'Entidade inválida.' }, { status: 400, headers: NO_STORE_HEADERS });

    if (action === 'delete') {
      if (!isUuid(id))
        return json({ error: 'ID inválido.' }, { status: 400, headers: NO_STORE_HEADERS });
      const { error: deleteError } = await client.from(table).delete().eq('id', id);
      if (deleteError) {
        console.error('[admin/crm] exclusão recusada', { entity, message: deleteError.message });
        const recusa = respostaRecusaBanco(deleteError, 'excluir');
        if (recusa) return recusa;
        throw deleteError;
      }
      return json({ ok: true }, { headers: NO_STORE_HEADERS });
    }

    if (action === 'upsert') {
      const atualizar = Boolean(id && isUuid(id));
      const dados =
        entity === 'tema'
          ? await prepararTema(client, payloadObject, atualizar ? 'update' : 'insert', user.id)
          : entity === 'template'
            ? prepararTemplate(payloadObject, atualizar ? 'update' : 'insert', user.id)
            : payloadObject;
      if (atualizar) {
        const { error: updateError } = await client.from(table).update(dados).eq('id', id);
        if (updateError) {
          console.error('[admin/crm] atualização recusada', {
            entity,
            message: updateError.message
          });
          const recusa = respostaRecusaBanco(updateError, 'salvar');
          if (recusa) return recusa;
          throw updateError;
        }
      } else {
        const { error: insertError } = await client.from(table).insert(dados);
        if (insertError) {
          console.error('[admin/crm] inclusão recusada', { entity, message: insertError.message });
          const recusa = respostaRecusaBanco(insertError, 'salvar');
          if (recusa) return recusa;
          throw insertError;
        }
      }
      return json({ ok: true }, { headers: NO_STORE_HEADERS });
    }

    return json({ error: 'Ação inválida.' }, { status: 400, headers: NO_STORE_HEADERS });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao salvar CRM Admin.');
  }
}
