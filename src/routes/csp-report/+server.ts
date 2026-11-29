// Recebe os relatórios de violação da CSP em Report-Only (svelte.config.js → kit.csp).
// Não bloqueia nada: só registra no log do Worker (Workers Logs) um resumo de cada
// violação, para saber o que quebraria antes de tirar 'unsafe-inline' da CSP real.
import type { RequestHandler } from './$types';
import { checkRateLimit, getClientIp } from '$lib/server/api/middleware/rate-limit';

const MAX_BYTES = 16 * 1024;

function texto(v: unknown, limite = 300) {
  return String(v ?? '').slice(0, limite);
}

export const POST: RequestHandler = async ({ request }) => {
  const ip = getClientIp(request);
  if (!checkRateLimit(`csp-report:${ip}`, 60_000, 30).allowed) {
    return new Response(null, { status: 204 });
  }
  try {
    const bruto = await request.text();
    if (bruto.length > MAX_BYTES) return new Response(null, { status: 204 });
    const dados = JSON.parse(bruto) as unknown;
    // report-uri envia { "csp-report": {...} }; a Reporting API envia uma lista.
    const relatos = Array.isArray(dados)
      ? dados.map((r) => (r as { body?: unknown })?.body)
      : [(dados as Record<string, unknown>)?.['csp-report']];
    for (const r of relatos.slice(0, 10)) {
      const x = (r || {}) as Record<string, unknown>;
      console.warn('CSP_VIOLATION', {
        diretiva: texto(x['violated-directive'] ?? x['effectiveDirective'], 80),
        bloqueado: texto(x['blocked-uri'] ?? x['blockedURL']),
        pagina: texto(x['document-uri'] ?? x['documentURL']),
        origem: texto(x['source-file'] ?? x['sourceFile']),
        linha: x['line-number'] ?? x['lineNumber'] ?? null,
        trecho: texto(x['script-sample'] ?? x['sample'], 80)
      });
    }
  } catch {
    // relatório malformado: ignorar
  }
  return new Response(null, { status: 204 });
};
