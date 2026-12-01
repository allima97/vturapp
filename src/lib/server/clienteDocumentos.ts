// Documentos de clientes/acompanhantes: limpeza de arquivos no R2 ao excluir ou anonimizar.
import type { DataClient } from '$lib/server/data';
import { logServerError } from '$lib/server/v1';

export const CLIENTE_DOCUMENTOS_BUCKET = 'clientes-documentos';

/**
 * Apaga os documentos (linhas e arquivos) de um cliente — incluindo os dos acompanhantes —
 * ou de um acompanhante. Chamar ANTES de excluir o cliente/acompanhante: o ON DELETE CASCADE
 * remove as linhas, mas não os arquivos do R2.
 */
export async function removerDocumentosCliente(
  client: DataClient,
  alvo: { clienteId: string } | { acompanhanteId: string }
) {
  const coluna = 'clienteId' in alvo ? 'cliente_id' : 'acompanhante_id';
  const valor = 'clienteId' in alvo ? alvo.clienteId : alvo.acompanhanteId;
  if (!valor) return;

  const { data, error } = await client
    .from('cliente_documentos')
    .select('id, arquivo_path')
    .eq(coluna, valor);
  if (error) throw error;

  const caminhos = ((data || []) as Array<{ arquivo_path?: string | null }>)
    .map((row) => String(row.arquivo_path || '').trim())
    .filter(Boolean);
  if (caminhos.length > 0) {
    const { error: removeError } = await client.storage
      .from(CLIENTE_DOCUMENTOS_BUCKET)
      .remove(caminhos);
    if (removeError) logServerError('[clienteDocumentos] falha ao remover arquivos', removeError);
  }

  const { error: deleteError } = await client.from('cliente_documentos').delete().eq(coluna, valor);
  if (deleteError) throw deleteError;
}
