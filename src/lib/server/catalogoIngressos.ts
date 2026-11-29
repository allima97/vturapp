// Catálogo de ingressos por cidade (tabela catalogo_ingressos, por empresa).
// Aprende sozinho: ao salvar um roteiro (aba Ingressos) ou um orçamento (item
// do tipo Ingresso), cada ingresso com nome e cidade entra no catálogo — ou
// tem o uso contado, se já existir — e vira sugestão nas próximas inclusões.
import { chaveCidadeOpcional, chaveIdentidadeCidade } from '$lib/catalogoOpcionais';
import { destinoIdValido } from '$lib/destinoIdentidade';
import { chaveNomeOpcional } from '$lib/importarOpcionais';
import { logServerError } from '$lib/server/v1';

export type IngressoCatalogo = { nome: string; categoria: string; fornecedor: string };
/** Valores vindos do payload do roteiro/orçamento; validados em aprenderIngressos. */
export type IngressoParaAprender = {
  cidade?: unknown;
  cidade_id?: unknown;
  nome?: unknown;
  categoria?: unknown;
  fornecedor?: unknown;
};

const MAX_POR_GRAVACAO = 100;
const texto = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const idCidade = (v: unknown) =>
  typeof v === 'string' && destinoIdValido(v) ? v.toLowerCase() : null;

export const identidadeIngresso = (cidade: string, cidadeId?: string | null) =>
  chaveIdentidadeCidade(cidade, idCidade(cidadeId));

/** Sugestões da cidade, mais usadas primeiro. */
export async function listarIngressos(
  db: D1Database,
  companyId: string | null | undefined,
  cidade: string,
  cidadeId?: string | null
): Promise<IngressoCatalogo[]> {
  if (!idCidade(cidadeId) && !chaveCidadeOpcional(cidade)) return [];
  const r = await db
    .prepare(
      `SELECT nome, categoria, fornecedor FROM catalogo_ingressos
       WHERE company_chave = ?1 AND identidade = ?2
       ORDER BY usos DESC, nome LIMIT 100`
    )
    .bind(companyId || '', identidadeIngresso(cidade, cidadeId))
    .all<IngressoCatalogo>();
  return r.results || [];
}

/**
 * Grava/atualiza os ingressos no catálogo. Melhor esforço: uma falha aqui
 * nunca impede o salvamento do roteiro ou do orçamento.
 */
export async function aprenderIngressos(
  db: D1Database | undefined,
  companyId: string | null | undefined,
  userId: string | null | undefined,
  itens: IngressoParaAprender[]
) {
  if (!db || !itens.length) return;
  const vistos = new Set<string>();
  const comandos: D1PreparedStatement[] = [];
  for (const item of itens.slice(0, MAX_POR_GRAVACAO)) {
    const cidade = texto(item.cidade, 200);
    const nome = texto(item.nome, 300);
    const cidadeId = idCidade(item.cidade_id);
    if (!nome || (!cidade && !cidadeId)) continue;
    const identidade = identidadeIngresso(cidade, cidadeId);
    const nomeChave = chaveNomeOpcional(nome);
    if (vistos.has(`${identidade}|${nomeChave}`)) continue;
    vistos.add(`${identidade}|${nomeChave}`);
    const categoria = texto(item.categoria, 120);
    const fornecedor = texto(item.fornecedor, 200);
    comandos.push(
      db
        .prepare(
          `INSERT INTO catalogo_ingressos
             (id, company_chave, identidade, cidade, cidade_id, nome, nome_chave, categoria, fornecedor, created_by)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
           ON CONFLICT (company_chave, identidade, nome_chave) DO UPDATE SET
             usos = usos + 1,
             categoria = CASE WHEN excluded.categoria <> '' THEN excluded.categoria ELSE catalogo_ingressos.categoria END,
             fornecedor = CASE WHEN excluded.fornecedor <> '' THEN excluded.fornecedor ELSE catalogo_ingressos.fornecedor END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`
        )
        .bind(
          crypto.randomUUID(),
          companyId || '',
          identidade,
          cidade,
          cidadeId,
          nome,
          nomeChave,
          categoria,
          fornecedor,
          userId || null
        )
    );
  }
  if (!comandos.length) return;
  try {
    await db.batch(comandos);
  } catch (err) {
    // Tabela ainda não migrada ou usuário inexistente: segue sem catálogo.
    logServerError('[ingressos] falha ao atualizar o catálogo', err);
  }
}

/** Detalhes (JSON ou objeto) → categoria do ingresso. */
export function categoriaDosDetalhes(detalhes: unknown): string {
  let d = detalhes;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch {
      return '';
    }
  }
  return d && typeof d === 'object' ? texto((d as Record<string, unknown>).categoria, 120) : '';
}
