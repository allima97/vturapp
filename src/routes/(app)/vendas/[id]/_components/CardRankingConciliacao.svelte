<script lang="ts">
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  // Card "Ranking e Conciliação" da tela de detalhes da venda (extraído do +page.svelte).
  import Card from '$lib/components/ui/Card.svelte';
  import { LoadingState } from '$lib/components/ui';
  import {
    AlertTriangle,
    CheckCircle,
    Clock,
    Info,
    Package,
    Receipt,
    TrendingUp
  } from '$lib/icons';
  import { formatCurrency } from './formatadores';
  import type { RankingReciboSnapshot, RankingTotaisSnapshot } from './tipos';

  export let rankingRecibos: RankingReciboSnapshot[];
  export let rankingTotais: RankingTotaisSnapshot | null;
  export let rankingLoading: boolean;
</script>

<Card header="Ranking e Conciliação" color="vendas">
  {#if rankingTotais?.algum_provisorio}
    <div class="mb-3 flex items-center gap-1">
      <span
        class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700"
      >
        <Clock size={11} /> Provisório — conciliação pendente
      </span>
    </div>
  {/if}

  {#if rankingLoading}
    <LoadingState compact={true} />
  {:else if rankingRecibos.length === 0}
    <EmptyState size="sm" title="Nenhum recibo encontrado" />
  {:else}
    <!-- Alerta de divergência geral -->
    {#if rankingTotais?.algum_diverge}
      <div
        class="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"
      >
        <AlertTriangle size={15} class="mt-0.5 shrink-0 text-amber-600" />
        <p class="text-xs text-amber-800">
          Um ou mais recibos possuem divergência entre os valores da venda e os valores conciliados.
          O ranking usa o valor conciliado apenas quando a conciliação está confirmada.
        </p>
      </div>
    {/if}

    <!-- Lista de recibos -->
    <div class="space-y-3">
      {#each rankingRecibos as rec (rec.recibo_id)}
        <div
          class="rounded-lg border {rec.diverge
            ? 'border-amber-200 bg-amber-50/40'
            : rec.provisorio
              ? 'border-slate-200 bg-slate-50/40'
              : 'border-green-100 bg-green-50/20'} p-3"
        >
          <!-- Cabeçalho do recibo -->
          <div class="mb-2 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Receipt size={13} class="shrink-0 text-slate-400" />
              <span class="text-sm font-semibold text-slate-800">{rec.numero_recibo || '-'}</span>
              {#if rec.provisorio}
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500"
                >
                  <Clock size={10} /> Prov.
                </span>
              {:else if rec.conciliacao_status === 'confirmada'}
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700"
                >
                  <CheckCircle size={10} /> Conciliado
                </span>
              {:else if rec.tem_conciliacao}
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700"
                >
                  <Clock size={10} />
                  {rec.conciliacao_status || 'Pendente'}
                </span>
              {:else}
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700"
                >
                  <Info size={10} />
                  {rec.conciliacao_status || 'Em aberto'}
                </span>
              {/if}
            </div>
            <span class="text-sm font-bold {rec.provisorio ? 'text-slate-600' : 'text-slate-900'}">
              {formatCurrency(rec.valor_ranking_efetivo)}
            </span>
          </div>

          <!-- Linha: valor da venda vs conciliação -->
          <div class="grid grid-cols-2 gap-2 text-xs text-slate-500">
            <div>
              <span class="mb-0.5 block text-slate-400">Venda (entrada)</span>
              <span class="font-medium text-slate-700">{formatCurrency(rec.venda_valor_total)}</span
              >
            </div>
            {#if rec.tem_conciliacao}
              <div>
                <span class="mb-0.5 block text-slate-400">Conciliação</span>
                <span class="font-medium {rec.diverge ? 'text-amber-700' : 'text-green-700'}">
                  {formatCurrency(rec.conc_valor_ranking ?? 0)}
                </span>
              </div>
            {/if}
          </div>

          {#if rec.is_seguro_viagem || rec.ranking_produto_nome}
            <div
              class="mt-2 inline-flex items-center gap-1 rounded-sm border border-cyan-100 bg-cyan-50 px-2 py-1 text-xs text-cyan-700"
            >
              <Package size={11} />
              Produto de ranking: {rec.ranking_produto_nome ||
                (rec.is_seguro_viagem ? 'Seguro viagem' : 'Diferenciado')}
            </div>
          {/if}

          <!-- Divergência -->
          {#if rec.diverge && rec.divergencia_valor !== null}
            <div class="mt-2 flex items-center gap-1 text-xs text-amber-700">
              <AlertTriangle size={11} />
              Diferença: {formatCurrency(Math.abs(rec.divergencia_valor))}
              {rec.divergencia_valor > 0 ? '(conciliação maior)' : '(conciliação menor)'}
            </div>
          {/if}
          {#if rec.diverge_taxas && rec.divergencia_taxas !== null}
            <div class="mt-2 flex items-center gap-1 text-xs text-amber-700">
              <AlertTriangle size={11} />
              Diferença nas taxas: {formatCurrency(Math.abs(rec.divergencia_taxas))}
              {rec.divergencia_taxas > 0 ? '(conciliação maior)' : '(conciliação menor)'}
            </div>
          {/if}

          <!-- Rateio -->
          {#if rec.rateio}
            <div
              class="mt-2 flex items-center gap-1 rounded-sm border border-indigo-100 bg-indigo-50 px-2 py-1 text-xs text-indigo-700"
            >
              <TrendingUp size={11} />
              Rateio: {rec.rateio.percentual_origem}% origem / {rec.rateio.percentual_destino}% para {rec
                .rateio.vendedor_destino?.nome_completo || rec.rateio.vendedor_destino_id}
            </div>
          {/if}

          <!-- Detalhes conciliação (lançamentos, descontos, abatimentos) -->
          {#if rec.conc_meta && (rec.conc_meta.valor_lancamentos > 0 || rec.conc_meta.valor_descontos > 0 || rec.conc_meta.valor_abatimentos > 0)}
            <div class="mt-2 grid grid-cols-3 gap-1 text-xs text-slate-400">
              <div>
                <span class="block">Lançamentos</span>
                <span class="font-medium text-slate-600"
                  >{formatCurrency(rec.conc_meta.valor_lancamentos)}</span
                >
              </div>
              <div>
                <span class="block">Descontos</span>
                <span class="font-medium text-slate-600"
                  >{formatCurrency(rec.conc_meta.valor_descontos)}</span
                >
              </div>
              <div>
                <span class="block">Abatimentos</span>
                <span class="font-medium text-slate-600"
                  >{formatCurrency(rec.conc_meta.valor_abatimentos)}</span
                >
              </div>
            </div>
            {#if rec.conc_meta.valor_nao_comissionavel > 0}
              <div class="mt-1 flex items-center gap-1 text-xs text-slate-400">
                <span>Não comissionável:</span>
                <span class="font-medium text-slate-600"
                  >{formatCurrency(rec.conc_meta.valor_nao_comissionavel)}</span
                >
                <span class="text-slate-300">— deduzido do valor de ranking</span>
              </div>
            {/if}
          {/if}
        </div>
      {/each}
    </div>

    <!-- Total -->
    {#if rankingTotais}
      <div class="mt-4 border-t border-slate-200 pt-3">
        <div class="flex items-center justify-between">
          <span class="text-sm font-semibold text-slate-700">Total Ranking</span>
          <span class="text-base font-bold text-slate-900"
            >{formatCurrency(rankingTotais.valor_ranking_efetivo)}</span
          >
        </div>
        {#if Math.abs(rankingTotais.divergencia_total) > 0.5}
          <div class="mt-1 flex items-center justify-between text-xs text-amber-600">
            <span>Divergência total venda vs conciliação</span>
            <span class="font-semibold"
              >{formatCurrency(Math.abs(rankingTotais.divergencia_total))}</span
            >
          </div>
        {/if}
        {#if Math.abs(rankingTotais.divergencia_taxas_total || 0) > 0.5}
          <div class="mt-1 flex items-center justify-between text-xs text-amber-600">
            <span>Divergência total de taxas</span>
            <span class="font-semibold"
              >{formatCurrency(Math.abs(rankingTotais.divergencia_taxas_total || 0))}</span
            >
          </div>
        {/if}
        <p class="mt-2 text-xs text-slate-400">
          {rankingTotais.algum_provisorio
            ? 'Valores provisórios até a conciliação ser concluída. O ranking efetivo permanece nos dados da venda enquanto não houver conciliação confirmada.'
            : 'Valores conciliados. O ranking usa os dados da conciliação.'}
        </p>
      </div>
    {/if}
  {/if}
</Card>
