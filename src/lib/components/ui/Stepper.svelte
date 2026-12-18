<script lang="ts">
  /**
   * Indicador de etapas de formulários longos (ex.: Nova Venda).
   * Número em círculo, linha ligando as etapas e ✓ nas concluídas; a atual fica destacada.
   * Clicar numa etapa chama `onSelect` (a tela decide se pode avançar).
   */
  export let steps: string[] = [];
  export let current = 0;
  export let onSelect: ((index: number) => void) | undefined = undefined;
  export let ariaLabel = 'Etapas do formulário';
</script>

<nav aria-label={ariaLabel} class="vtur-stepper mb-6">
  <ol class="flex items-start">
    {#each steps as step, index}
      {@const concluida = index < current}
      {@const atual = index === current}
      <li class="relative flex flex-1 flex-col items-center">
        {#if index > 0}
          <span
            aria-hidden="true"
            class="absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2 {index <= current
              ? 'bg-vendas-500'
              : 'bg-slate-200'}"
          ></span>
        {/if}
        <button
          type="button"
          class="vtur-stepper__item relative z-10 flex flex-col items-center gap-1.5 bg-transparent px-2 text-center"
          aria-current={atual ? 'step' : undefined}
          on:click={() => onSelect?.(index)}
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors {concluida
              ? 'border-vendas-500 bg-vendas-500 text-white'
              : atual
                ? 'border-vendas-500 text-vendas-700 ring-vendas-100 bg-white ring-4'
                : 'border-slate-300 bg-white text-slate-500'}"
          >
            {#if concluida}
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg
              >
              <span class="sr-only">Etapa {index + 1} concluída:</span>
            {:else}
              {index + 1}
            {/if}
          </span>
          <span
            class="text-xs font-medium sm:text-sm {atual
              ? 'text-slate-900'
              : concluida
                ? 'text-slate-700'
                : 'text-slate-500'}">{step}</span
          >
        </button>
      </li>
    {/each}
  </ol>
</nav>
