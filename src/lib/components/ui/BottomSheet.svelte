<script lang="ts">
  import type { Component } from 'svelte';

  export let open = false;
  export let title = '';
  export let maxHeight = 0.85;
  export let snapPoints: number[] = [0.5, 0.85];
  export let startingSnapPoint = 1;
  export let position: 'bottom' | 'top' | 'left' | 'right' = 'bottom';
  /** Modal centralizado: sem a barrinha de arrastar. */
  export let showHandle = false;
  /** O X no cabeçalho saiu do padrão; o rodapé tem "Cancelar". Mantido para casos especiais. */
  export let showClose = false;
  /** Rodapé padrão: "Cancelar" (secundário) e a ação principal, como nos modais. */
  export let showCancel = true;
  export let cancelText = 'Cancelar';
  /** Texto da ação principal (ex.: "Aplicar filtros"). Vazio = sem botão principal. */
  export let applyText = '';
  /** Chamado ao clicar na ação principal; o sheet fecha em seguida. */
  export let onapply: (() => void) | undefined = undefined;
  export let class_name = '';
  export let onclose: (() => void) | undefined = undefined;

  let Impl: Component | null = null;
  let loadingImpl = false;

  async function ensureBottomSheetLoaded() {
    if (Impl || loadingImpl || typeof window === 'undefined') return;
    loadingImpl = true;
    try {
      Impl = (await import('./BottomSheetImpl.svelte')).default;
    } finally {
      loadingImpl = false;
    }
  }

  $: if (open) {
    void ensureBottomSheetLoaded();
  }
</script>

{#if Impl}
  <svelte:component
    this={Impl}
    bind:open
    {title}
    {maxHeight}
    {snapPoints}
    {startingSnapPoint}
    {position}
    {showHandle}
    {showClose}
    {showCancel}
    {cancelText}
    {applyText}
    {onapply}
    {class_name}
    {onclose}
  >
    <slot />
  </svelte:component>
{/if}
