<script lang="ts">
  // Etapa "Hotéis" do voucher novo (extraída do +page.svelte).
  import {
    AddItemMenuButton,
    Button,
    FieldInput,
    FieldSelect,
    FieldTextarea
  } from '$lib/components/ui';
  import { Hotel, Trash2, MoveUp, MoveDown, ChevronDown, ChevronUp } from '$lib/icons';
  import { slide } from 'svelte/transition';
  import CidadeDestinoAutocomplete from '$lib/components/CidadeDestinoAutocomplete.svelte';
  import DestinoOperacional from '$lib/components/DestinoOperacional.svelte';
  import type { WizardForm } from './types';

  export let form: WizardForm;
  export let activeHotelIndexes: number[];
  export let hotelStatusOptions: Array<{ value: string; label: string }>;
  export let addHotel: (posicao: 'inicio' | 'fim') => void;
  export let moveHotel: (index: number, direction: -1 | 1) => void;
  export let removeHotel: (index: number) => void;
  export let toggleHotelAccordion: (index: number) => void;
  export let updateHotelDates: (
    index: number,
    field: 'data_inicio' | 'data_fim',
    value: string
  ) => void;
</script>

<div class="mb-6 flex items-center gap-3">
  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
    <Hotel size={24} />
  </div>
  <div>
    <h2 class="text-xl font-bold text-slate-900">Hotéis Confirmados</h2>
    <p class="text-slate-500">Acomodações durante a viagem</p>
  </div>
</div>

<div class="space-y-6">
  <!-- Lista de Hotéis -->
  <div>
    <div class="mb-4 flex items-center justify-between">
      <h3 class="font-semibold text-slate-900">Hotéis ({form.hoteis.length})</h3>
      <AddItemMenuButton
        label="Adicionar Hotel"
        total={form.hoteis.length}
        variant="primary"
        iconSize={14}
        onAdd={addHotel}
      />
    </div>

    {#if form.hoteis.length === 0}
      <div
        class="rounded-xl border-2 border-dashed border-slate-300 py-12 text-center text-slate-400"
      >
        <Hotel size={48} class="mx-auto mb-3 opacity-50" />
        <p class="font-medium">Nenhum hotel adicionado</p>
        <p class="mt-1 text-sm">Importe ou adicione os hotéis</p>
      </div>
    {:else}
      <div class="space-y-3">
        {#each form.hoteis as hotel, i}
          <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div class="vtur-item-linha items-stretch justify-between bg-slate-50 transition-colors">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class_name="flex flex-1 justify-start! gap-4 rounded-none! border-0! bg-transparent! px-4! py-4! text-left! shadow-none! hover:bg-slate-100!"
                on:click={() => toggleHotelAccordion(i)}
              >
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-white"
                >
                  <Hotel size={20} />
                </div>
                <div>
                  <p class="font-medium text-slate-900">
                    {hotel.hotel || `Hotel ${i + 1}`}
                  </p>
                  <p class="text-sm text-slate-500">
                    {hotel.cidade || 'Sem cidade'} • {hotel.noites || 0} noites
                  </p>
                </div>
                <svelte:component
                  this={activeHotelIndexes.includes(i) ? ChevronUp : ChevronDown}
                  size={20}
                  class="ml-auto text-slate-400"
                />
              </Button>
              <div class="vtur-item-acoes px-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  ariaLabel={`Mover hotel ${i + 1} para cima`}
                  on:click={() => moveHotel(i, -1)}
                  disabled={i === 0}
                  class_name="min-w-0 rounded-lg! p-1.5! text-slate-400! hover:bg-slate-200! hover:text-slate-600!"
                >
                  <MoveUp size={18} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  ariaLabel={`Mover hotel ${i + 1} para baixo`}
                  on:click={() => moveHotel(i, 1)}
                  disabled={i === form.hoteis.length - 1}
                  class_name="min-w-0 rounded-lg! p-1.5! text-slate-400! hover:bg-slate-200! hover:text-slate-600!"
                >
                  <MoveDown size={18} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  ariaLabel={`Remover hotel ${i + 1}`}
                  on:click={() => removeHotel(i)}
                  class_name="min-w-0 rounded-lg! p-1.5! text-red-400! hover:bg-red-50! hover:text-red-600!"
                >
                  <Trash2 size={18} />
                </Button>
              </div>
            </div>

            {#if activeHotelIndexes.includes(i)}
              <div class="space-y-4 border-t border-slate-100 p-4" transition:slide>
                <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <DestinoOperacional
                    fieldId={`voucher-hotel-cidade-${i}`}
                    label="Cidade"
                    required={true}
                    bind:value={hotel.cidade}
                    bind:destinoId={hotel.destino_geografico_id}
                  >
                    <CidadeDestinoAutocomplete
                      id={`voucher-hotel-cidade-${i}`}
                      label="Cidade"
                      required={true}
                      bind:value={hotel.cidade}
                      placeholder="Nome da cidade"
                      endpoint="/api/v1/viagens/cidades-busca"
                    />
                  </DestinoOperacional>
                  <FieldInput
                    id={`voucher-hotel-nome-${i}`}
                    label="Hotel"
                    required={true}
                    bind:value={hotel.hotel}
                    placeholder="Nome do hotel"
                  />
                </div>

                <FieldInput
                  id={`voucher-hotel-endereco-${i}`}
                  label="Endereço"
                  type="text"
                  value={hotel.endereco || ''}
                  on:input={(e) => (hotel.endereco = (e.currentTarget as HTMLInputElement).value)}
                  placeholder="Endereço completo"
                />

                <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <FieldInput
                    id={`voucher-hotel-checkin-${i}`}
                    label="Check-in"
                    type="date"
                    value={hotel.data_inicio || ''}
                    on:input={(e) =>
                      updateHotelDates(
                        i,
                        'data_inicio',
                        (e.currentTarget as HTMLInputElement).value
                      )}
                  />
                  <FieldInput
                    id={`voucher-hotel-checkout-${i}`}
                    label="Check-out"
                    type="date"
                    value={hotel.data_fim || ''}
                    min={hotel.data_inicio || null}
                    on:input={(e) =>
                      updateHotelDates(i, 'data_fim', (e.currentTarget as HTMLInputElement).value)}
                  />
                  <FieldInput
                    id={`voucher-hotel-noites-${i}`}
                    label="Noites"
                    type="number"
                    value={hotel.noites != null ? String(hotel.noites) : ''}
                    readonly={true}
                  />
                </div>

                <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FieldInput
                    id={`voucher-hotel-telefone-${i}`}
                    label="Telefone"
                    type="text"
                    value={hotel.telefone || ''}
                    on:input={(e) => (hotel.telefone = (e.currentTarget as HTMLInputElement).value)}
                    placeholder="Telefone do hotel"
                  />
                  <FieldInput
                    id={`voucher-hotel-contato-${i}`}
                    label="Contato"
                    type="text"
                    value={hotel.contato || ''}
                    on:input={(e) => (hotel.contato = (e.currentTarget as HTMLInputElement).value)}
                    placeholder="Nome do contato"
                  />
                </div>

                <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FieldSelect
                    id={`voucher-hotel-status-${i}`}
                    label="Status"
                    value={hotel.status || ''}
                    on:change={(e) => (hotel.status = (e.currentTarget as HTMLSelectElement).value)}
                    options={[{ value: '', label: 'Selecione uma opção' }, ...hotelStatusOptions]}
                  />
                </div>

                <FieldTextarea
                  id={`voucher-hotel-observacao-${i}`}
                  label="Observação"
                  value={hotel.observacao || ''}
                  on:input={(e) =>
                    (hotel.observacao = (e.currentTarget as HTMLTextAreaElement).value)}
                  rows={2}
                  placeholder="Observações sobre o hotel..."
                />
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
