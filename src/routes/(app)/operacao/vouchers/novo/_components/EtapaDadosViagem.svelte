<script lang="ts">
  // Etapa "Dados da Viagem" do voucher novo (extraída do +page.svelte).
  import { Button, FieldInput, FieldSelect, FieldTextarea } from '$lib/components/ui';
  import { Plus, MapPin, Users, Trash2 } from '$lib/icons';
  import ImportacaoVoucher from './ImportacaoVoucher.svelte';
  import type { WizardForm } from './types';

  export let form: WizardForm;
  export let circuitPasteText: string;
  export let hotelPasteText: string;
  export let travelPasteText: string;
  export let validationErrors: Record<string, string>;
  export let acomodacaoSelectOptions: Array<{ value: string; label: string }>;
  export let passengerTypeOptions: Array<{ value: string; label: string }>;
  export let importAccordion: string[];
  export let importedFileName: string;
  export let importingCircuit: boolean;
  export let importingFile: boolean;
  export let importingHotels: boolean;
  export let importingTravel: boolean;
  export let addPassenger: () => void;
  export let removePassenger: (index: number) => void;
  export let updatePassenger: (index: number, field: string, value: string) => void;
  export let syncDaysWithStartDate: () => void;
  export let toggleImportAccordion: (key: string) => void;
  export let importFromFile: (file: File) => Promise<void>;
  export let importHotelsFromPasteUnified: () => Promise<void>;
  export let importItineraryFromPaste: () => Promise<void>;
  export let importTravelFromPaste: () => Promise<void>;
</script>

<div class="mb-6 flex items-center gap-3">
  <div
    class="bg-clientes-100 text-clientes-600 flex h-12 w-12 items-center justify-center rounded-xl"
  >
    <MapPin size={24} />
  </div>
  <div>
    <h2 class="text-xl font-bold text-slate-900">Dados da Viagem</h2>
    <p class="text-slate-500">Informações básicas do voucher</p>
  </div>
</div>

<div class="space-y-6">
  <ImportacaoVoucher
    bind:travelPasteText
    bind:circuitPasteText
    bind:hotelPasteText
    {importingTravel}
    {importingCircuit}
    {importingHotels}
    {importingFile}
    {importedFileName}
    {importAccordion}
    {importTravelFromPaste}
    {importItineraryFromPaste}
    {importHotelsFromPasteUnified}
    {importFromFile}
    {toggleImportAccordion}
  />

  <!-- Informações Principais -->
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <FieldInput
      id="voucher-nome"
      label="Nome do Voucher"
      bind:value={form.nome}
      required={true}
      error={validationErrors.nome}
      placeholder="Ex: Circuito Europa 2024 - Lisboa, Madrid e Paris"
      class_name="md:col-span-2"
    />

    <FieldInput
      id="voucher-codigo-sistema"
      label="Código interno"
      bind:value={form.codigo_sistema}
      placeholder="Código interno"
    />

    <FieldInput
      id="voucher-codigo-fornecedor"
      label="Código Fornecedor"
      bind:value={form.codigo_fornecedor}
      placeholder="Código do fornecedor"
    />

    <FieldInput
      id="voucher-reserva-online"
      label="Reserva Online"
      bind:value={form.reserva_online}
      placeholder="Número da reserva"
    />

    <FieldInput
      id="voucher-localizador-agencia"
      label="Localizador Agência"
      value={form.extra_data.localizador_agencia || ''}
      placeholder="Localizador"
      on:input={(e) =>
        (form.extra_data = {
          ...form.extra_data,
          localizador_agencia: (e.currentTarget as HTMLInputElement).value
        })}
    />
  </div>

  <!-- Datas -->
  <div
    class="grid grid-cols-1 gap-4 rounded-xl border border-blue-100 bg-blue-50 p-5 md:grid-cols-2"
  >
    <FieldInput
      id="voucher-data-inicio"
      label="Data Início"
      type="date"
      bind:value={form.data_inicio}
      required={true}
      error={validationErrors.data_inicio}
      on:change={syncDaysWithStartDate}
    />

    <FieldInput
      id="voucher-data-fim"
      label="Data Fim"
      type="date"
      bind:value={form.data_fim}
      min={form.data_inicio || null}
    />
  </div>

  <!-- Acomodação e Operador -->
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <FieldSelect
      id="voucher-tipo-acomodacao"
      label="Tipo de Acomodação"
      bind:value={form.tipo_acomodacao}
      options={acomodacaoSelectOptions}
      placeholder="Selecione uma opção"
    />

    <FieldInput
      id="voucher-operador"
      label="Operador Responsável"
      bind:value={form.operador}
      placeholder="Nome do operador"
    />
  </div>

  <!-- Passageiros -->
  <div class="rounded-xl border border-slate-200 bg-slate-50 p-5">
    <div class="mb-4 flex items-center justify-between">
      <h3 class="flex items-center gap-2 font-semibold text-slate-900">
        <Users size={18} class="text-clientes-500" />
        Passageiros
      </h3>
      <Button variant="secondary" size="sm" on:click={addPassenger}>
        <Plus size={14} class="mr-1" />
        Adicionar
      </Button>
    </div>

    {#if form.extra_data.passageiros_detalhes?.length}
      <div class="space-y-3">
        {#each form.extra_data.passageiros_detalhes as passenger, i}
          <div class="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
            <div class="mb-3 flex items-center justify-between">
              <span class="text-sm font-medium text-slate-700">Passageiro {i + 1}</span>
              <Button
                ariaLabel="Remover"
                variant="ghost"
                size="sm"
                color="red"
                on:click={() => removePassenger(i)}
              >
                <Trash2 size={16} />
              </Button>
            </div>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
              <FieldInput
                id={`voucher-passageiro-nome-${i}`}
                label="Nome Completo"
                value={passenger.nome}
                placeholder="Nome do passageiro"
                class_name="md:col-span-2"
                on:input={(e) =>
                  updatePassenger(i, 'nome', (e.currentTarget as HTMLInputElement).value)}
              />
              <FieldInput
                id={`voucher-passageiro-passaporte-${i}`}
                label="Passaporte"
                value={passenger.passaporte || ''}
                placeholder="Número"
                on:input={(e) =>
                  updatePassenger(i, 'passaporte', (e.currentTarget as HTMLInputElement).value)}
              />
              <FieldInput
                id={`voucher-passageiro-data-${i}`}
                label="Data Nasc."
                type="date"
                value={passenger.data_nascimento || ''}
                on:input={(e) =>
                  updatePassenger(
                    i,
                    'data_nascimento',
                    (e.currentTarget as HTMLInputElement).value
                  )}
              />
              <FieldInput
                id={`voucher-passageiro-nacionalidade-${i}`}
                label="Nacionalidade"
                value={passenger.nacionalidade || ''}
                placeholder="Ex: Brasileira"
                on:input={(e) =>
                  updatePassenger(i, 'nacionalidade', (e.currentTarget as HTMLInputElement).value)}
              />
              <FieldSelect
                id={`voucher-passageiro-tipo-${i}`}
                label="Tipo"
                value={passenger.tipo || ''}
                options={passengerTypeOptions}
                placeholder="Selecione uma opção"
                on:change={(e) =>
                  updatePassenger(i, 'tipo', (e.currentTarget as HTMLSelectElement).value)}
              />
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <div
        class="rounded-lg border-2 border-dashed border-slate-300 py-8 text-center text-slate-400"
      >
        <Users size={32} class="mx-auto mb-2 opacity-50" />
        <p class="text-sm">Nenhum passageiro adicionado</p>
        <Button variant="ghost" size="sm" class_name="mt-2" on:click={addPassenger}>
          <Plus size={14} class="mr-1" />
          Adicionar Passageiro
        </Button>
      </div>
    {/if}
  </div>

  <!-- Resumo -->
  <FieldTextarea
    id="voucher-resumo"
    label="Resumo da Viagem"
    bind:value={form.resumo}
    rows={4}
    placeholder="Descreva o resumo da viagem..."
  />
</div>
