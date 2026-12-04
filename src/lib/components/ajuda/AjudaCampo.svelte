<script lang="ts">
  /**
   * Ícone "?" ao lado do rótulo de um campo, com a explicação curta.
   * Abre ao passar o mouse, ao focar com o teclado ou ao tocar (celular).
   * Use pela prop `ajuda` de FieldInput, FieldSelect e FieldTextarea.
   */
  import { HelpCircle } from '$lib/icons';

  let { texto, rotulo = '' }: { texto: string; rotulo?: string } = $props();

  let aberto = $state(false);
  let fixo = $state(false);
  const id = `ajuda-campo-${Math.random().toString(36).slice(2, 9)}`;

  function alternar() {
    fixo = !fixo;
    aberto = fixo;
  }
  function fechar() {
    fixo = false;
    aberto = false;
  }
</script>

<span class="relative inline-flex">
  <button
    type="button"
    class="vtur-button inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:text-blue-600 focus:text-blue-600 focus:ring-2 focus:ring-blue-200 focus:outline-hidden"
    aria-label={rotulo ? `Ajuda: ${rotulo}` : 'Ajuda deste campo'}
    aria-expanded={aberto}
    aria-describedby={aberto ? id : undefined}
    onclick={alternar}
    onmouseenter={() => (aberto = true)}
    onmouseleave={() => (aberto = fixo)}
    onfocus={() => (aberto = true)}
    onblur={fechar}
    onkeydown={(e) => e.key === 'Escape' && fechar()}
  >
    <HelpCircle size={16} />
  </button>
  {#if aberto}
    <span
      {id}
      role="tooltip"
      class="absolute top-full left-0 z-50 mt-1 w-64 max-w-[80vw] rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed font-normal text-white shadow-lg"
    >
      {texto}
    </span>
  {/if}
</span>
