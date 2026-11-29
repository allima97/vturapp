<script lang="ts">
  // Erro dentro da área logada: mantém o menu e o layout de (app), em vez de
  // trocar a tela inteira pela página de erro da raiz.
  import { page } from '$app/stores';
  import Button from '$lib/components/ui/Button.svelte';
  import { AlertTriangle, ArrowLeft, Home, RefreshCw } from '$lib/icons';

  $: status = $page.status;
  $: titulo =
    status === 404
      ? 'Página não encontrada'
      : status === 403
        ? 'Você não tem acesso a esta página'
        : 'Não foi possível carregar esta página';
  $: detalhe = status >= 500 ? 'Tente novamente em instantes.' : $page.error?.message || '';
</script>

<svelte:head>
  <title>{titulo} | VTUR</title>
</svelte:head>

<div class="flex min-h-[60vh] items-center justify-center p-4">
  <div class="w-full max-w-md text-center">
    <div
      class="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600"
    >
      <AlertTriangle size={32} />
    </div>
    <p class="mb-1 text-sm font-semibold text-slate-400">Erro {status}</p>
    <h1 class="mb-2 text-xl font-bold text-slate-900">{titulo}</h1>
    {#if detalhe}
      <p class="mb-6 text-slate-500">{detalhe}</p>
    {/if}
    <div class="flex flex-col justify-center gap-3 sm:flex-row">
      <Button variant="secondary" on:click={() => history.back()}>
        <ArrowLeft size={18} class="mr-2" />
        Voltar
      </Button>
      {#if status >= 500}
        <Button variant="secondary" on:click={() => location.reload()}>
          <RefreshCw size={18} class="mr-2" />
          Tentar de novo
        </Button>
      {/if}
      <Button href="/" color="clientes">
        <Home size={18} class="mr-2" />
        Ir para o início
      </Button>
    </div>
  </div>
</div>
