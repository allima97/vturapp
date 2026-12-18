import { browser, dev } from '$app/environment';
import { auth } from '$lib/stores/auth';
import { permissoes } from '$lib/stores/permissoes';
import { createBrowserDataClient } from '$lib/db/browserData';
import { toUserMessage } from '$lib/utils/errors';
import type { LayoutLoad } from './$types';

let authListenerInitialized = false;

export const load: LayoutLoad = async ({ data }) => {
  if (browser) {
    // A sessão já vem do +layout.server.ts: preenche o usuário na hora, sem esperar
    // a ida à rede do getSession() abaixo (antes o cabeçalho ficava "Usuario / Sem email").
    if (data?.session) auth.setAuth(data.user ?? data.session.user ?? null, data.session);

    const dados = createBrowserDataClient();

    const {
      data: { session }
    } = await dados.auth.getSession();

    if (session?.user) {
      auth.setAuth(session.user, session);
      // Permissões são inicializadas pelo (app)/+layout.svelte após sessionSynced
      // mas garantimos que o auth store esteja pronto para o listener abaixo
    } else {
      auth.setLoading(false);
      permissoes.reset();
    }

    if (!authListenerInitialized) {
      authListenerInitialized = true;

      dados.auth.onAuthStateChange(async (event: string, session) => {
        if (
          (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') &&
          session
        ) {
          auth.setAuth(session.user, session);
          // Reinicializa permissões quando auth muda
          try {
            await permissoes.init(dados);
          } catch (err) {
            if (dev) {
              console.error('[layout.ts] Erro ao reinicializar permissoes', {
                message: toUserMessage(err, '')
              });
            }
          }
          return;
        }

        if (event === 'SIGNED_OUT') {
          auth.clear();
          permissoes.reset();
        }
      });
    }
  }

  // Repassa os dados do servidor (session/user). Retornar {} descartava a sessão,
  // e o +layout.svelte nunca recebia data.session.
  return { ...data };
};
