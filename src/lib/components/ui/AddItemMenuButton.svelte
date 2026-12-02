<script module lang="ts">
  let sequenciaMenu = 0;
</script>

<script lang="ts">
  import Button from './Button.svelte';
  import { ChevronDown, Plus } from '$lib/icons';

  let {
    label,
    total,
    onAdd,
    inicioLabel = 'No início',
    fimLabel = 'No final',
    variant = 'secondary',
    size = 'sm',
    iconSize = 13,
    disabled = false,
    menuAcima = false
  }: {
    label: string;
    /** Quantidade atual de itens. Vazio: o clique adiciona direto, sem menu. */
    total: number;
    onAdd: (posicao: 'inicio' | 'fim') => void;
    inicioLabel?: string;
    fimLabel?: string;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'unstyled' | 'selected';
    size?: 'xs' | 'sm' | 'md' | 'lg';
    iconSize?: number;
    disabled?: boolean;
    /** Abre o menu para cima (botões no fim de listas longas). */
    menuAcima?: boolean;
  } = $props();

  const menuId = `menu-adicionar-item-${++sequenciaMenu}`;

  let aberto = $state(false);
  let menuEl: HTMLDivElement | undefined = $state();

  function escolher(posicao: 'inicio' | 'fim') {
    onAdd(posicao);
    aberto = false;
  }

  function clicar() {
    // Sem itens ainda, não há início/fim para escolher.
    if (total === 0) escolher('fim');
    else aberto = !aberto;
  }

  function fecharAoClicarFora(event: MouseEvent) {
    if (aberto && !menuEl?.contains(event.target as Node)) {
      aberto = false;
    }
  }
</script>

<svelte:window
  onclick={fecharAoClicarFora}
  onkeydown={(event) => {
    if (event.key === 'Escape') aberto = false;
  }}
/>

<div class="relative" bind:this={menuEl}>
  <Button
    type="button"
    {variant}
    {size}
    {disabled}
    ariaHaspopup={total > 0 ? 'menu' : null}
    ariaExpanded={total > 0 ? aberto : null}
    ariaControls={total > 0 ? menuId : null}
    on:click={clicar}
  >
    <Plus size={iconSize} class="mr-1" />
    {label}
    {#if total > 0}
      <ChevronDown size={iconSize} class="ml-1" />
    {/if}
  </Button>
  {#if aberto}
    <div
      id={menuId}
      role="menu"
      class="absolute left-0 z-20 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg {menuAcima
        ? 'bottom-full mb-1'
        : 'mt-1'}"
    >
      <button
        type="button"
        role="menuitem"
        class="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
        onclick={() => escolher('inicio')}
      >
        {inicioLabel}
      </button>
      <button
        type="button"
        role="menuitem"
        class="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
        onclick={() => escolher('fim')}
      >
        {fimLabel}
      </button>
    </div>
  {/if}
</div>
