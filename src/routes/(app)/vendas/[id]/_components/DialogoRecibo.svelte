<script lang="ts">
  import { Pencil, Save } from '$lib/icons';
  // Diálogo "Detalhes do recibo" (extraído do +page.svelte). O formulário e o
  // salvamento continuam na tela; aqui os campos editam reciboForm por bind:.
  import Button from '$lib/components/ui/Button.svelte';
  import Dialog from '$lib/components/ui/Dialog.svelte';
  import { FieldInput, FieldSelect } from '$lib/components/ui';
  import CidadeGeograficaAutocomplete from '$lib/components/vendas/CidadeGeograficaAutocomplete.svelte';
  import { vendasGeograficasAtivas } from '$lib/config/destinosGeograficos';
  import type { criarEstadoCidadeGeografica } from '$lib/features/vendas/cidadeGeograficaEstado';

  type Opcao = { value: string; label: string };
  type CidadeBase = { id: string; label?: string | null; nome?: string | null };
  type ReciboForm = {
    numero_recibo: string;
    produto_id: string;
    destino_cidade_id: string;
    numero_reserva: string;
    data_inicio: string;
    data_fim: string;
    valor_total: string;
    tipo_pacote: string;
  };

  export let showEditReciboDialog: boolean;
  export let reciboForm: ReciboForm;
  export let cidadesBase: CidadeBase[];
  export let isEditingReciboDetails: boolean;
  export let canEdit: boolean;
  export let savingRecibo: boolean;
  export let estadoCidadeRecibo: ReturnType<typeof criarEstadoCidadeGeografica>;
  export let cidadeSelectOptions: Opcao[];
  export let produtoSelectOptions: Opcao[];
  export let tipoPacoteOptions: Opcao[];
  export let saveRecibo: () => void | Promise<void>;
  export let cancelEditRecibo: () => void;
</script>

<Dialog
  bind:open={showEditReciboDialog}
  title="Detalhes do recibo"
  description={canEdit
    ? 'Revise os dados do recibo. Para alterar, clique em Editar.'
    : 'Visualizacao dos dados do recibo.'}
  color="vendas"
  size="lg"
  showConfirm={false}
  loading={savingRecibo}
  onCancel={cancelEditRecibo}
  onclose={cancelEditRecibo}
>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <FieldInput
      id="recibo-numero"
      label="Recibo"
      bind:value={reciboForm.numero_recibo}
      required
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
    <FieldSelect
      id="recibo-produto"
      label="Produto"
      bind:value={reciboForm.produto_id}
      options={produtoSelectOptions}
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
    {#if vendasGeograficasAtivas}
      <CidadeGeograficaAutocomplete
        id="recibo-cidade"
        label="Cidade"
        bind:value={reciboForm.destino_cidade_id}
        cities={cidadesBase}
        estado={estadoCidadeRecibo}
        disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
        on:loaded={(event) => {
          for (const cidade of event.detail) {
            cidadesBase = [...cidadesBase.filter((item) => item.id !== cidade.id), cidade];
          }
        }}
      />
    {:else}
      <FieldSelect
        id="recibo-cidade"
        label="Cidade"
        bind:value={reciboForm.destino_cidade_id}
        options={cidadeSelectOptions}
        disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
      />
    {/if}
    <FieldInput
      id="recibo-reserva"
      label="Reserva"
      bind:value={reciboForm.numero_reserva}
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
    <FieldInput
      id="recibo-data-inicio"
      label="Período inicial"
      type="date"
      bind:value={reciboForm.data_inicio}
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
    <FieldInput
      id="recibo-data-fim"
      label="Período final"
      type="date"
      bind:value={reciboForm.data_fim}
      min={reciboForm.data_inicio || null}
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
    <FieldInput
      money
      id="recibo-valor"
      label="Valor"
      type="number"
      step="0.01"
      bind:value={reciboForm.valor_total}
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
    <FieldSelect
      id="recibo-tipo-pacote"
      label="Tipo de Pacote"
      bind:value={reciboForm.tipo_pacote}
      options={tipoPacoteOptions}
      disabled={!canEdit || !isEditingReciboDetails || savingRecibo}
    />
  </div>
  <svelte:fragment slot="actions">
    {#if canEdit}
      {#if isEditingReciboDetails}
        <Button
          variant="primary"
          color="vendas"
          on:click={saveRecibo}
          loading={savingRecibo}
          disabled={savingRecibo}
        >
          <Save size={16} class="mr-2" />
          Salvar
        </Button>
      {:else}
        <Button variant="primary" color="vendas" on:click={() => (isEditingReciboDetails = true)}>
          <Pencil size={16} class="mr-2" />
          Editar
        </Button>
      {/if}
    {/if}
  </svelte:fragment>
</Dialog>
