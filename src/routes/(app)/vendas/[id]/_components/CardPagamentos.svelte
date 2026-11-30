<script lang="ts">
  // Card "Pagamentos" da tela de detalhes da venda (extraído do +page.svelte).
  import Card from '$lib/components/ui/Card.svelte';
  import { CreditCard } from '$lib/icons';
  import { formatCurrency } from './formatadores';
  import type { VendaDetalheView } from './tipos';

  export let venda: VendaDetalheView;
  export let totalPagamentosValor: number;
</script>

<Card header="Pagamentos" color="vendas">
  {#if venda.pagamentos && venda.pagamentos.length > 0}
    <div class="overflow-x-visible md:overflow-x-auto">
      <table class="table-mobile-cards w-full">
        <thead>
          <tr class="border-b border-slate-200">
            <th class="px-3 py-3 text-left text-sm font-semibold text-slate-600">Forma</th>
            <th class="px-3 py-3 text-center text-sm font-semibold text-slate-600">Parcelas</th>
            <th class="px-3 py-3 text-center text-sm font-semibold text-slate-600">Comissão</th>
            <th class="px-3 py-3 text-right text-sm font-semibold text-slate-600">Valor</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          {#each venda.pagamentos as pagamento}
            <tr class="hover:bg-slate-50">
              <td class="px-3 py-3 text-slate-900" data-label="Forma">
                <p class="font-medium">
                  {pagamento.forma_nome || pagamento.forma_pagamento?.nome || 'N/A'}
                </p>
                {#if pagamento.operacao}
                  <p class="text-sm text-slate-500">{pagamento.operacao}</p>
                {/if}
              </td>
              <td class="px-3 py-3 text-center text-slate-700" data-label="Parcelas"
                >{pagamento.parcelas_qtd || pagamento.parcelas?.length || 1}x</td
              >
              <td class="px-3 py-3 text-center" data-label="Comissão">
                <span
                  class="rounded-full px-2 py-1 text-xs {pagamento.paga_comissao !== false
                    ? 'bg-green-100 text-green-700'
                    : 'bg-slate-100 text-slate-600'}"
                >
                  {pagamento.paga_comissao !== false ? 'Sim' : 'Não'}
                </span>
              </td>
              <td class="px-3 py-3 text-right font-medium text-slate-900" data-label="Valor"
                >{formatCurrency(pagamento.valor_total)}</td
              >
            </tr>
          {/each}
        </tbody>
        <tfoot>
          <tr class="border-t-2 border-slate-200">
            <td colspan="3" class="px-3 py-4 text-right font-semibold text-slate-900"
              >Total Pago:</td
            >
            <td class="text-vendas-600 px-3 py-4 text-right text-xl font-bold"
              >{formatCurrency(totalPagamentosValor)}</td
            >
          </tr>
        </tfoot>
      </table>
    </div>
  {:else}
    <div class="py-8 text-center text-slate-500">
      <CreditCard size={48} class="mx-auto mb-3 opacity-30" />
      <p>Nenhum pagamento cadastrado</p>
    </div>
  {/if}
</Card>
