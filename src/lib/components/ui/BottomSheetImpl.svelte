<script lang="ts">
  import { BottomSheet } from 'svelte-bottom-sheet';
  import { X } from '$lib/icons';
  import Button from './Button.svelte';

  interface Props {
    open?: boolean;
    title?: string;
    maxHeight?: number;
    snapPoints?: number[];
    startingSnapPoint?: number;
    position?: 'bottom' | 'top' | 'left' | 'right';
    showHandle?: boolean;
    showClose?: boolean;
    showCancel?: boolean;
    cancelText?: string;
    applyText?: string;
    onapply?: () => void;
    class_name?: string;
    onclose?: () => void;
    children?: import('svelte').Snippet;
  }

  let {
    open = $bindable(false),
    title = '',
    maxHeight = 0.85,
    snapPoints = [0.5, 0.85],
    startingSnapPoint = 1,
    position = 'bottom',
    showHandle = false,
    showClose = false,
    showCancel = true,
    cancelText = 'Cancelar',
    applyText = '',
    onapply,
    class_name = '',
    onclose,
    children
  }: Props = $props();

  function handleClose() {
    open = false;
    onclose?.();
  }

  function handleApply() {
    onapply?.();
    handleClose();
  }
</script>

<BottomSheet
  bind:isSheetOpen={open}
  settings={{ maxHeight, snapPoints, startingSnapPoint, position }}
  onclose={handleClose}
>
  <BottomSheet.Overlay class="vtur-bottom-sheet__overlay">
    <BottomSheet.Sheet class="vtur-bottom-sheet__sheet {class_name}">
      {#if showHandle}
        <BottomSheet.Handle class="vtur-bottom-sheet__handle">
          <div class="vtur-bottom-sheet__handle-bar"></div>
        </BottomSheet.Handle>
      {/if}

      {#if title || showClose}
        <div class="vtur-bottom-sheet__header">
          {#if title}
            <h3 class="vtur-bottom-sheet__title">{title}</h3>
          {/if}
          {#if showClose}
            <Button
              variant="ghost"
              size="xs"
              class_name="vtur-bottom-sheet__close"
              ariaLabel="Fechar"
              on:click={handleClose}
            >
              <X size={18} />
            </Button>
          {/if}
        </div>
      {/if}

      <BottomSheet.Content class="vtur-bottom-sheet__content">
        {@render children?.()}
      </BottomSheet.Content>

      {#if showCancel || applyText}
        <div class="vtur-bottom-sheet__footer">
          {#if showCancel}
            <Button variant="secondary" class_name="w-full justify-center" on:click={handleClose}>
              {cancelText}
            </Button>
          {/if}
          {#if applyText}
            <Button variant="primary" class_name="w-full justify-center" on:click={handleApply}>
              {applyText}
            </Button>
          {/if}
        </div>
      {/if}
    </BottomSheet.Sheet>
  </BottomSheet.Overlay>
</BottomSheet>

<style>
  /* Mesma camada dos modais (vtur-dialog: 3000), acima da barra inferior (996). */
  :global(.vtur-bottom-sheet__overlay) {
    background-color: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(2px);
    z-index: 3000 !important;
  }

  :global(.vtur-bottom-sheet__sheet) {
    z-index: 3001 !important;
    /* Modal centralizado (não preso ao rodapé). Centraliza com inset + margin:auto,
       sem transform, porque a animação de entrada da biblioteca usa transform. */
    top: 0 !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    margin: auto !important;
    width: min(calc(100vw - 2rem), 30rem) !important;
    /* A biblioteca fixa height: 100%: o painel ficava alto e os botões longe dos
       campos. Aqui ele tem a altura do conteúdo, até o max-height da biblioteca. */
    height: fit-content !important;
    background-color: #ffffff;
    border-radius: 1.25rem !important;
    box-shadow: 0 12px 40px rgba(15, 23, 42, 0.25);
    display: flex;
    flex-direction: column;
    max-height: 85vh;
  }

  :global(.vtur-bottom-sheet__handle) {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.75rem 1rem 0.25rem;
    flex-shrink: 0;
  }

  :global(.vtur-bottom-sheet__handle-bar) {
    width: 2.5rem;
    height: 0.25rem;
    background-color: #cbd5e1;
    border-radius: 9999px;
  }

  :global(.vtur-bottom-sheet__header) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1rem 1rem 0.25rem;
    flex-shrink: 0;
  }

  :global(.vtur-bottom-sheet__title) {
    font-size: 1.125rem;
    font-weight: 600;
    color: #0f172a;
    margin: 0;
    flex: 1;
    min-width: 0;
  }

  :global(.vtur-bottom-sheet__close) {
    flex-shrink: 0;
    padding: 0.375rem;
    color: #64748b;
  }

  :global(.vtur-bottom-sheet__close:hover) {
    color: #0f172a;
  }

  /* Contêiner intermediário da biblioteca: encolhe quando o filtro é longo,
     para o conteúdo rolar e o rodapé continuar visível. */
  :global(.vtur-bottom-sheet__sheet > .scroll-clip) {
    flex: 0 1 auto !important;
    min-height: 0 !important;
    display: flex !important;
    flex-direction: column !important;
  }

  /* A biblioteca deixa o conteúdo em inline-block (encolhe até o campo mais largo):
     cada filtro ficava com uma largura. Aqui ele ocupa a largura toda do sheet. */
  :global(.vtur-bottom-sheet__sheet .vtur-bottom-sheet__content) {
    display: block;
    width: 100%;
    box-sizing: border-box;
  }

  :global(.vtur-bottom-sheet__footer) {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem 1rem 1rem;
    border-top: 1px solid #e2e8f0;
    background: #ffffff;
    flex-shrink: 0;
  }

  :global(.vtur-bottom-sheet__content) {
    flex: 0 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0.75rem 1rem 1.5rem;
    -webkit-overflow-scrolling: touch;
  }

  /* Inputs dentro do bottom sheet precisam de fonte legível em mobile.
     16px evita zoom automático no iOS Safari e melhora acessibilidade. */
  :global(.vtur-bottom-sheet__content .vtur-input),
  :global(.vtur-bottom-sheet__content input),
  :global(.vtur-bottom-sheet__content select),
  :global(.vtur-bottom-sheet__content textarea) {
    font-size: 16px !important;
  }

  :global(.vtur-bottom-sheet__content label) {
    font-size: 0.9375rem !important;
  }
</style>
