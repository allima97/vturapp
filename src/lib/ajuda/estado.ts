import { writable } from 'svelte/store';
import { apiGet } from '$lib/services/api';

/** Seção do manual como a ajuda recebe da API (GET /api/v1/documentacao?ajuda=1). */
export type SecaoAjuda = {
  id: string;
  module_key: string;
  role_scope: string;
  route_pattern: string | null;
  title: string;
  summary: string | null;
  content_markdown: string;
  tone: string;
  sort_order: number;
};

/** Painel de ajuda aberto (botão ? do topo, tecla F1). */
export const ajudaAberta = writable(false);
/** Tour guiado em andamento (id do tour) ou null. */
export const tourAtivo = writable<string | null>(null);

let cache: Promise<SecaoAjuda[]> | null = null;

/** Carrega o manual uma vez por sessão; em erro, tenta de novo na próxima abertura. */
export function carregarSecoesAjuda(): Promise<SecaoAjuda[]> {
  cache ??= apiGet<{ sections?: SecaoAjuda[] }>('/api/v1/documentacao', { ajuda: '1' })
    .then((r) => r.sections || [])
    .catch((err) => {
      cache = null;
      throw err;
    });
  return cache;
}

/** Para testes e após editar a documentação. */
export function limparCacheAjuda() {
  cache = null;
}
