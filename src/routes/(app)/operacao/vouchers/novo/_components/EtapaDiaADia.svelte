<script lang="ts">
  // Etapa "Dia a Dia" do voucher novo (extraída do +page.svelte).
  import { AddItemMenuButton, Button, FieldInput, FieldTextarea } from '$lib/components/ui';
  import { Calendar, Trash2, MoveUp, MoveDown, ChevronDown, ChevronUp } from '$lib/icons';
  import { slide } from 'svelte/transition';
  import { formatDateBR } from './formatters';
  import CidadeDestinoAutocomplete from '$lib/components/CidadeDestinoAutocomplete.svelte';
  import DestinoOperacional from '$lib/components/DestinoOperacional.svelte';
  import type { WizardForm } from './types';

  export let form: WizardForm;
  export let activeDayIndexes: number[];
  export let addDay: (posicao: 'inicio' | 'fim') => void;
  export let moveDay: (index: number, direction: -1 | 1) => void;
  export let removeDay: (index: number) => void;
  export let toggleDayAccordion: (index: number) => void;
</script>

<div class="mb-6 flex items-center gap-3">
  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
    <Calendar size={24} />
  </div>
  <div>
    <h2 class="text-xl font-bold text-slate-900">Dia a Dia do Circuito</h2>
    <p class="text-slate-500">Itinerário detalhado da viagem</p>
  </div>
</div>

<div class="space-y-6">
  <!-- Lista de Dias -->
  <div>
    <div class="mb-4 flex items-center justify-between">
      <h3 class="font-semibold text-slate-900">Dias do Circuito ({form.dias.length})</h3>
      <AddItemMenuButton
        label="Adicionar Dia"
        total={form.dias.length}
        variant="primary"
        iconSize={14}
        onAdd={addDay}
      />
    </div>

    {#if form.dias.length === 0}
      <div
        class="rounded-xl border-2 border-dashed border-slate-300 py-12 text-center text-slate-400"
      >
        <Calendar size={48} class="mx-auto mb-3 opacity-50" />
        <p class="font-medium">Nenhum dia adicionado</p>
        <p class="mt-1 text-sm">Importe ou adicione os dias do circuito</p>
      </div>
    {:else}
      <div class="space-y-3">
        {#each form.dias as dia, i}
          <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div class="vtur-item-linha items-stretch justify-between bg-slate-50 transition-colors">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class_name="flex flex-1 justify-start! gap-4 rounded-none! border-0! bg-transparent! px-4! py-4! text-left! shadow-none! hover:bg-slate-100!"
                on:click={() => toggleDayAccordion(i)}
              >
                <div
                  class="bg-clientes-500 flex h-10 w-10 items-center justify-center rounded-full font-bold text-white"
                >
                  {dia.dia_numero}
                </div>
                <div>
                  <p class="font-medium text-slate-900">
                    {dia.titulo || `Dia ${dia.dia_numero}`}
                  </p>
                  {#if dia.data_referencia}
                    <p class="text-sm text-slate-500">
                      {formatDateBR(dia.data_referencia)} • {dia.cidade || 'Sem cidade'}
                    </p>
                  {/if}
                </div>
                <svelte:component
                  this={activeDayIndexes.includes(i) ? ChevronUp : ChevronDown}
                  size={20}
                  class="ml-auto text-slate-400"
                />
              </Button>
              <div class="vtur-item-acoes px-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  ariaLabel={`Mover dia ${i + 1} para cima`}
                  on:click={() => moveDay(i, -1)}
                  disabled={i === 0}
                  class_name="min-w-0 rounded-lg! p-1.5! text-slate-400! hover:bg-slate-200! hover:text-slate-600!"
                >
                  <MoveUp size={18} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  ariaLabel={`Mover dia ${i + 1} para baixo`}
                  on:click={() => moveDay(i, 1)}
                  disabled={i === form.dias.length - 1}
                  class_name="min-w-0 rounded-lg! p-1.5! text-slate-400! hover:bg-slate-200! hover:text-slate-600!"
                >
                  <MoveDown size={18} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  ariaLabel={`Remover dia ${i + 1}`}
                  on:click={() => removeDay(i)}
                  class_name="min-w-0 rounded-lg! p-1.5! text-red-400! hover:bg-red-50! hover:text-red-600!"
                >
                  <Trash2 size={18} />
                </Button>
              </div>
            </div>

            {#if activeDayIndexes.includes(i)}
              <div class="space-y-4 border-t border-slate-100 p-4" transition:slide>
                <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FieldInput
                    id={`voucher-dia-titulo-${i}`}
                    label="Título do Dia"
                    type="text"
                    bind:value={dia.titulo}
                    placeholder="Ex: Lisboa - Chegada"
                  />
                  <DestinoOperacional
                    fieldId={`voucher-dia-cidade-${i}`}
                    label="Cidade"
                    bind:value={dia.cidade}
                    bind:destinoId={dia.destino_geografico_id}
                  >
                    <CidadeDestinoAutocomplete
                      id={`voucher-dia-cidade-${i}`}
                      label="Cidade"
                      bind:value={dia.cidade}
                      placeholder="Nome da cidade"
                      endpoint="/api/v1/viagens/cidades-busca"
                    />
                  </DestinoOperacional>
                </div>
                <FieldTextarea
                  id={`voucher-dia-descricao-${i}`}
                  label="Descrição das Atividades"
                  bind:value={dia.descricao}
                  rows={5}
                  placeholder="Descreva as atividades do dia..."
                />
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
