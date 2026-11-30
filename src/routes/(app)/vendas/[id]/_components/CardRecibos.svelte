<script lang="ts">
  // Card "Recibos" da tela de detalhes da venda (extraído do +page.svelte).
  import Card from '$lib/components/ui/Card.svelte';
  import { Receipt } from '$lib/icons';
  import { formatCurrency, formatDate } from './formatadores';
  import type { VendaDetalheView, VendaReciboResumo } from './tipos';

  export let venda: VendaDetalheView;
  export let totalRecibosValor: number;
  export let getReciboCidade: (recibo: VendaReciboResumo) => string;
  export let getReciboProdutoNome: (recibo: VendaReciboResumo) => string;
  export let startEditRecibo: (recibo: VendaReciboResumo) => void;
</script>

<Card header="Recibos" color="vendas">
  {#if venda.recibos && venda.recibos.length > 0}
    <div class="overflow-x-visible md:overflow-x-auto">
      <table class="table-mobile-cards w-full">
        <thead>
          <tr class="border-b border-slate-200">
            <th class="px-3 py-3 text-left text-sm font-semibold text-slate-600">Recibo</th>
            <th class="px-3 py-3 text-left text-sm font-semibold text-slate-600">Produto</th>
            <th class="px-3 py-3 text-left text-sm font-semibold text-slate-600">Cidade</th>
            <th class="px-3 py-3 text-center text-sm font-semibold text-slate-600">Reserva</th>
            <th class="px-3 py-3 text-center text-sm font-semibold text-slate-600">Período</th>
            <th class="px-3 py-3 text-right text-sm font-semibold text-slate-600">Valor</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          {#each venda.recibos as recibo}
            <tr
              class="cursor-pointer hover:bg-slate-50"
              on:click={() => startEditRecibo(recibo)}
              on:keydown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  startEditRecibo(recibo);
                }
              }}
              tabindex="0"
              role="button"
              aria-label={`Abrir detalhes do recibo ${recibo.numero_recibo || ''}`.trim()}
            >
              <td class="px-3 py-3 text-slate-900" data-label="Recibo">
                <p class="font-medium">{recibo.numero_recibo || 'N/A'}</p>
              </td>
              <td class="px-3 py-3 text-slate-700" data-label="Produto">
                {getReciboProdutoNome(recibo)}
              </td>
              <td class="px-3 py-3 text-slate-700" data-label="Cidade">{getReciboCidade(recibo)}</td
              >
              <td class="px-3 py-3 text-center text-slate-700" data-label="Reserva"
                >{recibo.numero_reserva || '-'}</td
              >
              <td class="px-3 py-3 text-center text-slate-700" data-label="Período"
                >{formatDate(recibo.data_inicio)} - {formatDate(recibo.data_fim)}</td
              >
              <td class="px-3 py-3 text-right font-medium text-slate-900" data-label="Valor"
                >{formatCurrency(recibo.valor_total)}</td
              >
            </tr>
          {/each}
        </tbody>
        <tfoot>
          <tr class="border-t-2 border-slate-200">
            <td colspan="5" class="px-3 py-4 text-right font-semibold text-slate-900"
              >Total dos Recibos:</td
            >
            <td class="text-vendas-600 px-3 py-4 text-right text-xl font-bold"
              >{formatCurrency(totalRecibosValor)}</td
            >
          </tr>
        </tfoot>
      </table>
    </div>
  {:else}
    <div class="py-8 text-center text-slate-500">
      <Receipt size={48} class="mx-auto mb-3 opacity-30" />
      <p>Nenhum recibo cadastrado</p>
    </div>
  {/if}
</Card>
