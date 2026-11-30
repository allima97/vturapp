<script lang="ts">
  // Registro local das ações da tela de conciliação (extraído do +page.svelte).
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import { formatDateTime } from './formatters';
  import type { ConciliacaoOperationLog } from './types';

  export let operationLogs: ConciliacaoOperationLog[];
  export let clearOperationLogs: () => void;
</script>

<Card title="Log da conciliação" color="financeiro" class="mb-4">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
    <p class="text-sm text-slate-600">
      Registro local das ações executadas nesta tela. Use para conferir se o saneamento de
      duplicados rodou.
    </p>
    <Button
      variant="secondary"
      size="xs"
      on:click={clearOperationLogs}
      disabled={operationLogs.length === 0}
    >
      Limpar log
    </Button>
  </div>

  {#if operationLogs.length === 0}
    <div class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
      Nenhuma ação de conciliação registrada nesta tela ainda.
    </div>
  {:else}
    <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table class="table-mobile-cards w-full min-w-[1120px] text-sm">
        <thead class="bg-slate-50 text-slate-700">
          <tr>
            <th class="px-3 py-2 text-center">Quando</th>
            <th class="px-3 py-2 text-center">Ação</th>
            <th class="px-3 py-2 text-center">Mês</th>
            <th class="px-3 py-2 text-right">Grupos duplicados</th>
            <th class="px-3 py-2 text-right">Duplicados removidos</th>
            <th class="px-3 py-2 text-right">Checados</th>
            <th class="px-3 py-2 text-right">Conciliados</th>
            <th class="px-3 py-2 text-right">Recalculados</th>
            <th class="px-3 py-2 text-right">Taxas atualizadas</th>
            <th class="px-3 py-2 text-center">Status</th>
            <th class="px-3 py-2 text-left">Mensagem</th>
          </tr>
        </thead>
        <tbody>
          {#each operationLogs as item}
            <tr class="border-t border-slate-100">
              <td data-label="Quando" class="px-3 py-2">{formatDateTime(item.created_at)}</td>
              <td data-label="Ação" class="px-3 py-2">{item.action}</td>
              <td data-label="Mês" class="px-3 py-2">{item.month}</td>
              <td data-label="Grupos duplicados" class="px-3 py-2 text-right"
                >{item.duplicateGroups}</td
              >
              <td
                data-label="Duplicados removidos"
                class="px-3 py-2 text-right font-semibold {item.duplicatesRemoved > 0
                  ? 'text-orange-700'
                  : 'text-slate-700'}">{item.duplicatesRemoved}</td
              >
              <td data-label="Checados" class="px-3 py-2 text-right"
                >{item.checked || item.recalculatedChecked}</td
              >
              <td data-label="Conciliados" class="px-3 py-2 text-right">{item.reconciled}</td>
              <td data-label="Recalculados" class="px-3 py-2 text-right">{item.recalculated}</td>
              <td data-label="Taxas atualizadas" class="px-3 py-2 text-right"
                >{item.updatedTaxes}</td
              >
              <td data-label="Status" class="px-3 py-2">
                <span
                  class="rounded-full px-2 py-1 text-xs font-semibold {item.status === 'success'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'}"
                >
                  {item.status === 'success' ? 'OK' : 'Erro'}
                </span>
              </td>
              <td data-label="Mensagem" class="px-3 py-2">{item.message}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</Card>
