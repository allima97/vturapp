<script lang="ts">
  /**
   * Barra de ações de formulários em etapas, fixa no rodapé.
   * Cancelar · Voltar · Avançar (ou Salvar na última etapa).
   * Desktop: só ícones, com o texto no tooltip; mobile: ícone + texto em largura total.
   */
  import Button from './Button.svelte';
  import { iconesComTooltip } from '$lib/actions/iconesComTooltip';
  import { ArrowLeft, ArrowRight, Save, X } from '$lib/icons';

  export let current = 0;
  export let total = 1;
  export let saving = false;
  export let submitLabel = 'Salvar';
  export let cancelLabel = 'Cancelar';
  export let onCancel: () => void;
  export let onBack: () => void;
  export let onNext: () => void;
  $: ultima = current >= total - 1;
</script>

<!-- Uma linha só também no mobile (vtur-actions-inline), para a barra fixa não cobrir a tela. -->
<div
  class="vtur-etapas-acoes vtur-actions-inline sticky bottom-0 z-20 mt-6 flex flex-row items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur sm:px-4 sm:py-3"
  use:iconesComTooltip
>
  <Button type="button" variant="ghost" on:click={onCancel}>
    <X size={16} class="mr-2" />
    {cancelLabel}
  </Button>
  <div class="flex flex-row items-center gap-2 sm:gap-3">
    <span class="hidden text-sm text-slate-500 sm:inline">Etapa {current + 1} de {total}</span>
    {#if current > 0}
      <Button type="button" variant="secondary" on:click={onBack}>
        <ArrowLeft size={16} class="mr-2" />
        Voltar
      </Button>
    {/if}
    {#if ultima}
      <Button type="submit" variant="primary" color="vendas" loading={saving}>
        <Save size={16} class="mr-2" />
        {submitLabel}
      </Button>
    {:else}
      <Button type="button" variant="primary" color="vendas" on:click={onNext}>
        <ArrowRight size={16} class="mr-2" />
        Avançar
      </Button>
    {/if}
  </div>
</div>
