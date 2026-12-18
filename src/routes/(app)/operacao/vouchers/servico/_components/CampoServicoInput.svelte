<script lang="ts">
  // Um campo da configuração de vouchers de serviço, desenhado com os campos de formulário do sistema.
  import FieldInput from '$lib/components/ui/form/FieldInput.svelte';
  import FieldDatalistInput from '$lib/components/ui/form/FieldDatalistInput.svelte';
  import FieldTextarea from '$lib/components/ui/form/FieldTextarea.svelte';
  import type { CampoServico } from '$lib/vouchers/servicos';

  export let campo: CampoServico;
  export let id: string;
  export let value = '';
  export let maiusculas = false;

  $: classe = campo.cheia ? 'sm:col-span-2 lg:col-span-3' : '';

  function emMaiusculas(event: Event) {
    if (!maiusculas) return;
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const inicio = input.selectionStart;
    const fim = input.selectionEnd;
    input.value = input.value.toUpperCase();
    value = input.value;
    if (inicio !== null && fim !== null) input.setSelectionRange(inicio, fim);
  }
</script>

<div class={classe}>
  {#if campo.tipo === 'textarea'}
    <FieldTextarea
      {id}
      label={campo.rotulo}
      bind:value
      rows={3}
      placeholder={campo.placeholder || ''}
      helper={campo.ajuda || null}
      required={campo.obrigatorio}
    />
  {:else if campo.sugestoes?.length}
    <FieldDatalistInput
      {id}
      label={campo.rotulo}
      bind:value
      options={campo.sugestoes}
      placeholder={campo.placeholder || 'Selecione ou digite'}
      helper={campo.ajuda || null}
      required={campo.obrigatorio}
    />
  {:else}
    <FieldInput
      {id}
      label={campo.rotulo}
      type={campo.tipo || 'text'}
      bind:value
      placeholder={campo.placeholder || ''}
      helper={campo.ajuda || null}
      required={campo.obrigatorio}
      on:input={emMaiusculas}
    />
  {/if}
</div>
