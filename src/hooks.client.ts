import type { HandleClientError } from '@sveltejs/kit';

// Envia erros do navegador para /api/v1/client-error (rota pública, mesma origem,
// com rate limit de 30/min por IP). Antes a rota existia, mas nada a chamava:
// erros de tela só apareciam se o usuário avisasse.

const ENDPOINT = '/api/v1/client-error';
const MAX_POR_SESSAO = 20;
let enviados = 0;
const vistos = new Set<string>();

function texto(valor: unknown, limite = 1000) {
  return String(valor ?? '').slice(0, limite);
}

export function reportClientError(erro: unknown, source: string) {
  try {
    if (typeof window === 'undefined' || enviados >= MAX_POR_SESSAO) return;
    const err = erro instanceof Error ? erro : new Error(texto(erro));
    const chave = `${source}|${err.message}`;
    if (vistos.has(chave)) return; // o mesmo erro em loop não vira 30 requisições
    vistos.add(chave);
    enviados += 1;

    void fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      keepalive: true,
      body: JSON.stringify({
        message: texto(err.message),
        stack: texto(err.stack, 2000),
        page: texto(location.pathname),
        source,
        ts: new Date().toISOString(),
        ua: texto(navigator.userAgent, 300)
      })
    }).catch(() => {});
  } catch {
    // relatar erro nunca pode gerar outro erro
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    reportClientError(event.reason, 'unhandledrejection');
  });
  window.addEventListener('error', (event) => {
    // erros de recurso (img/script) não têm .error; ignorar para não poluir
    if (event.error) reportClientError(event.error, 'window.error');
  });
}

export const handleError: HandleClientError = ({ error, status, message }) => {
  if (status !== 404) reportClientError(error, 'sveltekit');
  return { message };
};
