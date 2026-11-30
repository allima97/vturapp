<script lang="ts">
  // Liga/desliga as notificações push (lembretes de consultoria) neste navegador.
  // O service worker fica em /sw-push.js; a assinatura vai para /api/v1/push/subscribe.
  import { onMount } from 'svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { toast } from '$lib/stores/ui';
  import { toUserMessage } from '$lib/utils/errors';
  import { apiGet, apiPost } from '$lib/services/api';

  type Estado = 'carregando' | 'sem-suporte' | 'indisponivel' | 'bloqueado' | 'ativo' | 'inativo';

  let estado = $state<Estado>('carregando');
  let ocupado = $state(false);
  let chavePublica: string | null = null;

  function paraUint8(base64url: string) {
    const base = base64url.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(base + '='.repeat((4 - (base.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  }

  async function registro() {
    return navigator.serviceWorker.register('/sw-push.js', { scope: '/' });
  }

  onMount(async () => {
    if (
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window)
    ) {
      estado = 'sem-suporte';
      return;
    }
    try {
      const cfg = await apiGet<{ disponivel: boolean; publicKey: string | null }>(
        '/api/v1/push/chave'
      );
      if (!cfg.disponivel || !cfg.publicKey) {
        estado = 'indisponivel';
        return;
      }
      chavePublica = cfg.publicKey;
      if (Notification.permission === 'denied') {
        estado = 'bloqueado';
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      estado = sub ? 'ativo' : 'inativo';
    } catch {
      estado = 'indisponivel';
    }
  });

  async function ativar() {
    if (!chavePublica) return;
    ocupado = true;
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== 'granted') {
        estado = permissao === 'denied' ? 'bloqueado' : 'inativo';
        return;
      }
      const reg = await registro();
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: paraUint8(chavePublica)
        }));
      await apiPost('/api/v1/push/subscribe', sub.toJSON() as Record<string, unknown>);
      estado = 'ativo';
      toast.success('Notificações ativadas neste navegador.');
    } catch (err) {
      toast.error(toUserMessage(err, 'Não foi possível ativar as notificações.'));
    } finally {
      ocupado = false;
    }
  }

  async function desativar() {
    ocupado = true;
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await apiPost('/api/v1/push/unsubscribe', { endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      estado = 'inativo';
      toast.success('Notificações desativadas neste navegador.');
    } catch (err) {
      toast.error(toUserMessage(err, 'Não foi possível desativar as notificações.'));
    } finally {
      ocupado = false;
    }
  }
</script>

<p class="mb-3 text-sm text-slate-500">
  Receba no celular ou no computador os lembretes das suas consultorias, no horário escolhido em
  cada uma. Vale só para este navegador; ative em cada aparelho que usar.
</p>

{#if estado === 'carregando'}
  <p class="text-sm text-slate-400">Verificando…</p>
{:else if estado === 'sem-suporte'}
  <p class="text-sm text-slate-500">
    Este navegador não aceita notificações. No iPhone, adicione o VTUR à tela de início para ativar.
  </p>
{:else if estado === 'indisponivel'}
  <p class="text-sm text-slate-500">As notificações ainda não estão configuradas no sistema.</p>
{:else if estado === 'bloqueado'}
  <p class="text-sm text-slate-500">
    As notificações estão bloqueadas para este site. Libere nas configurações do navegador e
    recarregue a página.
  </p>
{:else if estado === 'ativo'}
  <div class="flex flex-wrap items-center gap-3">
    <span class="text-sm font-medium text-green-700">Ativas neste navegador.</span>
    <Button variant="secondary" loading={ocupado} on:click={desativar}>Desativar</Button>
  </div>
{:else}
  <Button variant="primary" loading={ocupado} on:click={ativar}>Ativar notificações</Button>
{/if}
