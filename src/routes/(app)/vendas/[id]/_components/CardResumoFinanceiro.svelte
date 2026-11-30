<script lang="ts">
  // Card "Resumo Financeiro" da tela de detalhes da venda (extraído do +page.svelte).
  import Card from '$lib/components/ui/Card.svelte';
  import { formatCurrency } from './formatadores';
  import type { VendaDetalheView } from './tipos';

  export let venda: VendaDetalheView;
  export let totalRecibosValor: number;
  export let totalPagamentosValor: number;
  export let diferencaFinanceira: number;
  export let fechamentoFinanceiroOk: boolean;
  export let conciliacaoPendente: boolean;
</script>

<Card header="Resumo Financeiro" color="vendas">
  <div class="space-y-4">
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Valor Total</span>
      <span class="font-semibold text-slate-900">{formatCurrency(venda.valor_total)}</span>
    </div>
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Valor Bruto</span>
      <span class="font-semibold text-slate-900">{formatCurrency(venda.valor_total_bruto)}</span>
    </div>
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Taxas</span>
      <span class="font-semibold text-slate-900">{formatCurrency(venda.valor_taxas)}</span>
    </div>
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Total Pago</span>
      <span class="font-semibold text-slate-900">{formatCurrency(totalPagamentosValor)}</span>
    </div>
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Total Recibos</span>
      <span class="font-semibold text-slate-900">{formatCurrency(totalRecibosValor)}</span>
    </div>
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Diferença</span>
      <span class="font-semibold {fechamentoFinanceiroOk ? 'text-green-700' : 'text-amber-700'}"
        >{formatCurrency(diferencaFinanceira)}</span
      >
    </div>
    <div class="flex items-center justify-between border-b border-slate-100 py-2">
      <span class="text-sm text-slate-500">Conciliação</span>
      <span class="font-semibold {conciliacaoPendente ? 'text-red-700' : 'text-green-700'}"
        >{conciliacaoPendente ? 'Pendente' : 'OK'}</span
      >
    </div>
    <div class="flex items-center justify-between py-2">
      <span class="text-sm text-slate-500">Não Comissionado</span>
      <span class="font-semibold text-slate-900"
        >{formatCurrency(venda.valor_nao_comissionado)}</span
      >
    </div>
  </div>
</Card>
