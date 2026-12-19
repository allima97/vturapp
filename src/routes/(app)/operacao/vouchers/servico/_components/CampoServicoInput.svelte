<script lang="ts">
  // Um campo da configuração de vouchers de serviço, desenhado com os campos de formulário do sistema.
  import FieldInput from '$lib/components/ui/form/FieldInput.svelte';
  import FieldDatalistInput from '$lib/components/ui/form/FieldDatalistInput.svelte';
  import FieldTextarea from '$lib/components/ui/form/FieldTextarea.svelte';
  import CidadeDestinoAutocomplete from '$lib/components/CidadeDestinoAutocomplete.svelte';
  import Checkbox from '$lib/components/ui/Checkbox.svelte';
  import { listaOpcoes, type CampoServico } from '$lib/vouchers/servicos';

  export let campo: CampoServico;
  export let id: string;
  export let value = '';
  export let maiusculas = false;

  $: classe = campo.cheia ? 'sm:col-span-2 lg:col-span-3' : '';

  $: marcadas = listaOpcoes(value);

  function alternar(opcao: string, marcar: boolean) {
    const atuais = listaOpcoes(value).filter((v) => v !== opcao);
    // Mantém a ordem da lista de sugestões.
    const novas = marcar ? [...atuais, opcao] : atuais;
    value = (campo.sugestoes || [])
      .filter((s) => novas.includes(s))
      .concat(novas.filter((v) => !(campo.sugestoes || []).includes(v)))
      .join(', ');
  }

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
  {#if campo.tipo === 'opcoes'}
    <fieldset {id}>
      <legend class="mb-2 text-sm font-medium text-slate-700">{campo.rotulo}</legend>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {#each campo.sugestoes || [] as opcao, i (opcao)}
          <label class="flex items-center gap-2 text-sm text-slate-700" for={`${id}-${i}`}>
            <Checkbox
              id={`${id}-${i}`}
              checked={marcadas.includes(opcao)}
              color="operacao"
              on:change={(event) =>
                alternar(opcao, (event.currentTarget as HTMLInputElement).checked)}
            />
            <span>{opcao}</span>
          </label>
        {/each}
      </div>
    </fieldset>
  {:else if campo.tipo === 'cidade'}
    <CidadeDestinoAutocomplete
      {id}
      label={campo.rotulo}
      bind:value
      placeholder={campo.placeholder || 'Digite e selecione a cidade'}
      class_name="w-full"
      exigirSelecao
      required={campo.obrigatorio}
    />
  {:else if campo.tipo === 'textarea'}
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
