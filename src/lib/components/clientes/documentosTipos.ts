import type { SituacaoDocumento, TipoDocumento } from '$lib/clientes/documentos';

export type DocumentoCliente = {
  id: string;
  cliente_id: string;
  acompanhante_id: string | null;
  tipo: TipoDocumento;
  numero: string | null;
  data_emissao: string | null;
  data_validade: string | null;
  arquivo_nome: string | null;
  arquivo_mime: string | null;
  arquivo_bytes: number | null;
  tem_arquivo: boolean;
  pessoa_nome: string;
  situacao: SituacaoDocumento;
  created_at: string;
  updated_at: string;
};

export function urlArquivoDocumento(clienteId: string, documentoId: string, baixar = false) {
  return `/api/v1/clientes/${encodeURIComponent(clienteId)}/documentos/${encodeURIComponent(documentoId)}/arquivo${baixar ? '?download=1' : ''}`;
}
