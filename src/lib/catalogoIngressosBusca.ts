import { chaveCidadeCatalogo, type CidadeCatalogo } from './catalogoOpcionaisBusca';
import { apiFetch } from './services/api';

/** Ingresso sugerido para a cidade (catálogo aprendido dos roteiros e orçamentos). */
export type IngressoSugerido = { nome: string; categoria: string; fornecedor: string };

/** Sugestões de ingressos da cidade, mais usadas primeiro. */
export async function consultarIngressosCidade(
  cidade: CidadeCatalogo
): Promise<IngressoSugerido[]> {
  if (!chaveCidadeCatalogo(cidade)) return [];
  const data = await apiFetch<{ items: IngressoSugerido[] }>('/api/v1/opcionais/ingressos', {
    query: cidade.cidade_id ? { cidade_id: cidade.cidade_id } : { cidade: cidade.cidade },
    noCache: true
  });
  return Array.isArray(data.items) ? data.items : [];
}
