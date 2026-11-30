<script lang="ts">
  // Etapa "Extras" do voucher novo (extraída do +page.svelte).
  import { Button, FieldInput, FieldTextarea } from '$lib/components/ui';
  import { Plus, Info, Trash2, Plane, Phone, Smartphone, Whatsapp, AlertCircle } from '$lib/icons';
  import type { WizardForm } from './types';

  export let form: WizardForm;
  export let addApp: () => void;
  export let removeApp: (index: number) => void;
  export let updateApp: (index: number, field: string, value: string) => void;
</script>

<div class="mb-6 flex items-center gap-3">
  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
    <Info size={24} />
  </div>
  <div>
    <h2 class="text-xl font-bold text-slate-900">Informações Adicionais</h2>
    <p class="text-slate-500">Traslados, apps e contatos de emergência</p>
  </div>
</div>

<div class="space-y-6">
  <!-- Traslados -->
  <div class="rounded-xl border border-slate-200 bg-slate-50 p-5">
    <h3 class="mb-4 flex items-center gap-2 font-semibold text-slate-900">
      <Plane size={20} class="text-clientes-500" />
      Traslados
    </h3>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <!-- Chegada -->
      <div class="rounded-lg border border-green-200 bg-green-50 p-4">
        <h4 class="mb-3 flex items-center gap-2 font-medium text-green-900">
          <Plane size={16} class="rotate-45" />
          Traslado Chegada
        </h4>
        <div class="space-y-3">
          <FieldTextarea
            id="voucher-traslado-chegada-detalhes"
            label="Detalhes"
            value={form.extra_data.traslado_chegada?.detalhes || ''}
            on:input={(e) =>
              (form.extra_data = {
                ...form.extra_data,
                traslado_chegada: {
                  ...(form.extra_data.traslado_chegada || {}),
                  detalhes: (e.currentTarget as HTMLTextAreaElement).value
                }
              })}
            rows={3}
            placeholder="Detalhes do traslado de chegada..."
          />
          <FieldTextarea
            id="voucher-traslado-chegada-notas"
            label="Notas"
            value={form.extra_data.traslado_chegada?.notas || ''}
            on:input={(e) =>
              (form.extra_data = {
                ...form.extra_data,
                traslado_chegada: {
                  ...(form.extra_data.traslado_chegada || {}),
                  notas: (e.currentTarget as HTMLTextAreaElement).value
                }
              })}
            rows={2}
            placeholder="Notas importantes..."
          />
          <FieldInput
            id="voucher-traslado-chegada-telefone"
            label="Telefone Transferista"
            type="text"
            value={form.extra_data.traslado_chegada?.telefone_transferista || ''}
            on:input={(e) =>
              (form.extra_data = {
                ...form.extra_data,
                traslado_chegada: {
                  ...(form.extra_data.traslado_chegada || {}),
                  telefone_transferista: (e.currentTarget as HTMLInputElement).value
                }
              })}
            placeholder="+34 999 999 999"
          />
        </div>
      </div>

      <!-- Saída -->
      <div class="rounded-lg border border-orange-200 bg-orange-50 p-4">
        <h4 class="mb-3 flex items-center gap-2 font-medium text-orange-900">
          <Plane size={16} class="-rotate-45" />
          Traslado Saída
        </h4>
        <div class="space-y-3">
          <FieldTextarea
            id="voucher-traslado-saida-detalhes"
            label="Detalhes"
            value={form.extra_data.traslado_saida?.detalhes || ''}
            on:input={(e) =>
              (form.extra_data = {
                ...form.extra_data,
                traslado_saida: {
                  ...(form.extra_data.traslado_saida || {}),
                  detalhes: (e.currentTarget as HTMLTextAreaElement).value
                }
              })}
            rows={3}
            placeholder="Detalhes do traslado de saída..."
          />
          <FieldTextarea
            id="voucher-traslado-saida-notas"
            label="Notas"
            value={form.extra_data.traslado_saida?.notas || ''}
            on:input={(e) =>
              (form.extra_data = {
                ...form.extra_data,
                traslado_saida: {
                  ...(form.extra_data.traslado_saida || {}),
                  notas: (e.currentTarget as HTMLTextAreaElement).value
                }
              })}
            rows={2}
            placeholder="Notas importantes..."
          />
          <FieldInput
            id="voucher-traslado-saida-telefone"
            label="Telefone Transferista"
            type="text"
            value={form.extra_data.traslado_saida?.telefone_transferista || ''}
            on:input={(e) =>
              (form.extra_data = {
                ...form.extra_data,
                traslado_saida: {
                  ...(form.extra_data.traslado_saida || {}),
                  telefone_transferista: (e.currentTarget as HTMLInputElement).value
                }
              })}
            placeholder="+34 999 999 999"
          />
        </div>
      </div>
    </div>
  </div>

  <!-- Informações Importantes -->
  <div class="rounded-xl border border-amber-200 bg-amber-50 p-5">
    <h3 class="mb-3 flex items-center gap-2 font-semibold text-amber-900">
      <AlertCircle size={20} />
      Informações Importantes
    </h3>
    <FieldTextarea
      value={form.extra_data.informacoes_importantes || ''}
      on:input={(e) =>
        (form.extra_data = {
          ...form.extra_data,
          informacoes_importantes: (e.currentTarget as HTMLTextAreaElement).value
        })}
      rows={5}
      placeholder="Liste aqui as informações importantes para o passageiro..."
    />
  </div>

  <!-- Apps -->
  <div class="rounded-xl border border-blue-200 bg-blue-50 p-5">
    <div class="mb-4 flex items-center justify-between">
      <h3 class="flex items-center gap-2 font-semibold text-blue-900">
        <Smartphone size={20} />
        Apps Recomendados
      </h3>
      <Button variant="secondary" size="sm" on:click={addApp}>
        <Plus size={14} class="mr-1" />
        Adicionar App
      </Button>
    </div>

    {#if form.extra_data.apps_recomendados?.length}
      <div class="space-y-3">
        {#each form.extra_data.apps_recomendados as app, i}
          <div class="rounded-lg border border-blue-200 bg-white p-4 shadow-xs">
            <div class="mb-3 flex items-center justify-between">
              <span class="text-sm font-medium text-slate-700">App {i + 1}</span>
              <Button
                ariaLabel="Remover"
                variant="ghost"
                size="sm"
                color="red"
                on:click={() => removeApp(i)}
              >
                <Trash2 size={16} />
              </Button>
            </div>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              <FieldInput
                id={`voucher-app-nome-${i}`}
                label="Nome"
                type="text"
                value={app.nome}
                on:input={(e) => updateApp(i, 'nome', (e.currentTarget as HTMLInputElement).value)}
                placeholder="Ex: Google Tradutor"
              />
              <FieldInput
                id={`voucher-app-descricao-${i}`}
                label="Descrição"
                type="text"
                value={app.descricao || ''}
                on:input={(e) =>
                  updateApp(i, 'descricao', (e.currentTarget as HTMLInputElement).value)}
                placeholder="Para que serve"
              />
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="rounded-lg border-2 border-dashed border-blue-300 py-6 text-center text-blue-400">
        <Smartphone size={32} class="mx-auto mb-2 opacity-50" />
        <p class="text-sm">Nenhum app adicionado</p>
      </div>
    {/if}
  </div>

  <!-- Emergência -->
  <div class="rounded-xl border border-red-200 bg-red-50 p-5">
    <h3 class="mb-4 flex items-center gap-2 font-semibold text-red-900">
      <Phone size={20} />
      Contatos de Emergência
    </h3>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <FieldInput
        id="voucher-emergencia-escritorio"
        label="Escritório"
        type="text"
        value={form.extra_data.emergencia?.escritorio || ''}
        on:input={(e) =>
          (form.extra_data = {
            ...form.extra_data,
            emergencia: {
              ...(form.extra_data.emergencia || {}),
              escritorio: (e.currentTarget as HTMLInputElement).value
            }
          })}
        placeholder="+55 11 9999-9999"
      />
      <FieldInput
        id="voucher-emergencia-24h"
        label="Emergência 24h"
        type="text"
        value={form.extra_data.emergencia?.emergencia_24h || ''}
        on:input={(e) =>
          (form.extra_data = {
            ...form.extra_data,
            emergencia: {
              ...(form.extra_data.emergencia || {}),
              emergencia_24h: (e.currentTarget as HTMLInputElement).value
            }
          })}
        placeholder="+34 652 99 00 47"
      />
      <FieldInput
        id="voucher-emergencia-whatsapp"
        label="WhatsApp"
        icon={Whatsapp}
        type="text"
        value={form.extra_data.emergencia?.whatsapp || ''}
        on:input={(e) =>
          (form.extra_data = {
            ...form.extra_data,
            emergencia: {
              ...(form.extra_data.emergencia || {}),
              whatsapp: (e.currentTarget as HTMLInputElement).value
            }
          })}
        placeholder="+55 11 99999-9999"
      />
    </div>
  </div>

  <!-- Preview Final -->
  <div class="bg-clientes-50 border-clientes-200 rounded-xl border p-5">
    <h3 class="text-clientes-900 mb-4 font-semibold">Resumo do Voucher</h3>
    <div class="grid grid-cols-2 gap-4 text-center md:grid-cols-4">
      <div class="rounded-lg bg-white p-3">
        <p class="text-clientes-600 text-2xl font-bold">{form.dias.length}</p>
        <p class="text-sm text-slate-600">Dias</p>
      </div>
      <div class="rounded-lg bg-white p-3">
        <p class="text-clientes-600 text-2xl font-bold">{form.hoteis.length}</p>
        <p class="text-sm text-slate-600">Hotéis</p>
      </div>
      <div class="rounded-lg bg-white p-3">
        <p class="text-clientes-600 text-2xl font-bold">
          {form.extra_data.passageiros_detalhes?.length || 0}
        </p>
        <p class="text-sm text-slate-600">Passageiros</p>
      </div>
      <div class="rounded-lg bg-white p-3">
        <p class="text-clientes-600 text-2xl font-bold">
          {form.extra_data.apps_recomendados?.length || 0}
        </p>
        <p class="text-sm text-slate-600">Apps</p>
      </div>
    </div>
  </div>
</div>
