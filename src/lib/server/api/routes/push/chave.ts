// GET /api/v1/push/chave — chave pública VAPID para o navegador assinar as
// notificações (pushManager.subscribe). Sem as chaves configuradas, devolve
// `disponivel: false` e a tela esconde a opção.
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { NO_STORE_HEADERS } from '$lib/server/httpCache';
import { requireAuthenticatedUser, toErrorResponse } from '$lib/server/v1';

export const handlePushChaveGet = async (event: RequestEvent) => {
  try {
    await requireAuthenticatedUser(event);
    const publicKey = String(env.VAPID_PUBLIC_KEY || '').trim();
    const configurado = Boolean(publicKey && String(env.VAPID_PRIVATE_KEY || '').trim());
    return json(
      { disponivel: configurado, publicKey: configurado ? publicKey : null },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar a configuração de notificações.');
  }
};
