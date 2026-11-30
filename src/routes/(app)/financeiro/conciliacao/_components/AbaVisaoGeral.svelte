<script lang="ts">
  // Aba "Visão geral" da conciliação (extraída do +page.svelte). A filtragem continua
  // na tela; aqui só os filtros (ligados por bind:) e a lista.
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import LoadingState from '$lib/components/ui/LoadingState.svelte';
  import { BottomSheet, FieldInput, FieldSelect } from '$lib/components/ui';
  import { SlidersHorizontal } from '$lib/icons';
  import {
    exigeRanking,
    formatDate,
    formatDocumentoConciliacao,
    formatMoney,
    formatPercent,
    resolveMetaDifLabel,
    statusImportLabel
  } from './formatters';
  import type { ConciliacaoItem, VisaoGeralRow } from './types';

  type Opcao = { value: string; label: string };

  export let visaoGeralRows: VisaoGeralRow[];
  export let visaoGeralFiltrados: VisaoGeralRow[];
  export let vgStatusSelectOptions: Opcao[];
  export let vgVendedorSelectOptions: Opcao[];
  export let vgMesSelectOptions: Opcao[];
  export let vgDiaSelectOptions: Opcao[];
  export let vgFiltroDocumento: string;
  export let vgFiltroVendedor: string;
  export let vgFiltroStatus: string;
  export let vgFiltroMes: string;
  export let vgFiltroDia: string;
  export let vgFiltroReciboEncontrado: string;
  export let vgFiltroRanking: string;
  export let vgFiltroConciliado: string;
  export let showFilterSheet: boolean;
  export let loading: boolean;
  export let registrosLoading: boolean;
  export let openDetails: (row: ConciliacaoItem) => void | Promise<void>;
</script>

<!-- Mobile: botão de filtros -->
<div class="mb-4 sm:hidden">
  <Button variant="secondary" class_name="w-full" on:click={() => (showFilterSheet = true)}>
    <SlidersHorizontal size={16} class="mr-2" />
    Filtros
    {#if vgFiltroDocumento || vgFiltroVendedor !== 'all' || vgFiltroStatus !== 'all' || vgFiltroMes !== 'all' || vgFiltroDia !== 'all' || vgFiltroReciboEncontrado !== 'all' || vgFiltroRanking !== 'all' || vgFiltroConciliado !== 'all'}
      <span class="bg-financeiro-500 ml-2 inline-flex h-2 w-2 rounded-full"></span>
    {/if}
  </Button>
</div>

<Card title="Visão geral" color="financeiro" class="mb-6">
  <div class="mb-3 grid hidden gap-3 sm:grid md:grid-cols-2 xl:grid-cols-8">
    <FieldInput
      id="vg-documento"
      label="Recibo"
      type="text"
      bind:value={vgFiltroDocumento}
      placeholder="Buscar..."
      class_name="w-full"
    />
    <FieldSelect
      id="vg-status"
      label="Status"
      bind:value={vgFiltroStatus}
      options={vgStatusSelectOptions}
      class_name="w-full"
    />
    <FieldSelect
      id="vg-vendedor"
      label="Vendedor ranking"
      bind:value={vgFiltroVendedor}
      options={vgVendedorSelectOptions}
      class_name="w-full"
    />
    <FieldSelect
      id="vg-mes"
      label="Mês"
      bind:value={vgFiltroMes}
      options={vgMesSelectOptions}
      class_name="w-full"
    />
    <FieldSelect
      id="vg-dia"
      label="Dia"
      bind:value={vgFiltroDia}
      options={vgDiaSelectOptions}
      class_name="w-full"
    />
    <FieldSelect
      id="vg-recibo-encontrado"
      label="Recibo encontrado"
      bind:value={vgFiltroReciboEncontrado}
      options={[
        { value: 'all', label: 'Todos' },
        { value: 'sim', label: 'Sim' },
        { value: 'nao', label: 'Não' }
      ]}
      class_name="w-full"
    />
    <FieldSelect
      id="vg-ranking"
      label="Ranking"
      bind:value={vgFiltroRanking}
      options={[
        { value: 'all', label: 'Todos' },
        { value: 'sim', label: 'Sim' },
        { value: 'nao', label: 'Não' }
      ]}
      class_name="w-full"
    />
    <FieldSelect
      id="vg-conciliado"
      label="Conciliado"
      bind:value={vgFiltroConciliado}
      options={[
        { value: 'all', label: 'Todos' },
        { value: 'sim', label: 'Sim' },
        { value: 'nao', label: 'Não' }
      ]}
      class_name="w-full"
    />
  </div>

  <div class="mb-3 hidden flex-wrap items-center gap-2 text-sm text-slate-600 sm:flex">
    <span
      ><strong>{visaoGeralFiltrados.length}</strong> de <strong>{visaoGeralRows.length}</strong> registro(s)</span
    >
    <Button
      variant="secondary"
      size="xs"
      on:click={() => {
        vgFiltroDocumento = '';
        vgFiltroVendedor = 'all';
        vgFiltroStatus = 'all';
        vgFiltroMes = 'all';
        vgFiltroDia = 'all';
        vgFiltroReciboEncontrado = 'all';
        vgFiltroRanking = 'all';
        vgFiltroConciliado = 'all';
      }}
    >
      Limpar
    </Button>
  </div>

  <BottomSheet bind:open={showFilterSheet} title="Filtrar Visão Geral">
    <div class="space-y-4">
      <FieldInput
        id="vg-documento-mobile"
        label="Recibo"
        type="text"
        bind:value={vgFiltroDocumento}
        placeholder="Buscar..."
        class_name="w-full"
      />
      <FieldSelect
        id="vg-status-mobile"
        label="Status"
        bind:value={vgFiltroStatus}
        options={vgStatusSelectOptions}
        class_name="w-full"
      />
      <FieldSelect
        id="vg-vendedor-mobile"
        label="Vendedor ranking"
        bind:value={vgFiltroVendedor}
        options={vgVendedorSelectOptions}
        class_name="w-full"
      />
      <FieldSelect
        id="vg-mes-mobile"
        label="Mês"
        bind:value={vgFiltroMes}
        options={vgMesSelectOptions}
        class_name="w-full"
      />
      <FieldSelect
        id="vg-dia-mobile"
        label="Dia"
        bind:value={vgFiltroDia}
        options={vgDiaSelectOptions}
        class_name="w-full"
      />
      <FieldSelect
        id="vg-recibo-encontrado-mobile"
        label="Recibo encontrado"
        bind:value={vgFiltroReciboEncontrado}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'sim', label: 'Sim' },
          { value: 'nao', label: 'Não' }
        ]}
        class_name="w-full"
      />
      <FieldSelect
        id="vg-ranking-mobile"
        label="Ranking"
        bind:value={vgFiltroRanking}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'sim', label: 'Sim' },
          { value: 'nao', label: 'Não' }
        ]}
        class_name="w-full"
      />
      <FieldSelect
        id="vg-conciliado-mobile"
        label="Conciliado"
        bind:value={vgFiltroConciliado}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'sim', label: 'Sim' },
          { value: 'nao', label: 'Não' }
        ]}
        class_name="w-full"
      />
    </div>
    <Button variant="primary" class_name="w-full mt-2" on:click={() => (showFilterSheet = false)}>
      Aplicar filtros
    </Button>
  </BottomSheet>

  {#if registrosLoading || loading}
    <LoadingState />
  {:else}
    <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table class="table-mobile-cards w-full min-w-[2050px] text-sm">
        <thead class="bg-slate-50 text-slate-700">
          <tr>
            <th class="px-3 py-2 text-center">Data</th>
            <th class="px-3 py-2 text-center">Documento</th>
            <th class="px-3 py-2 text-center">Status</th>
            <th class="px-3 py-2 text-center">Recibo encontrado</th>
            <th class="px-3 py-2 text-center">Vendedor ranking</th>
            <th class="px-3 py-2 text-center">Ranking</th>
            <th class="px-3 py-2 text-center">Meta dif.</th>
            <th class="px-3 py-2 text-right">Lançamentos</th>
            <th class="px-3 py-2 text-right">Taxas (arq)</th>
            <th class="px-3 py-2 text-right">Descontos</th>
            <th class="px-3 py-2 text-right">Abatimentos</th>
            <th class="px-3 py-2 text-right">Não comissionável</th>
            <th class="px-3 py-2 text-right">Venda real</th>
            <th class="px-3 py-2 text-right">Comissão loja</th>
            <th class="px-3 py-2 text-right">% loja</th>
            <th class="px-3 py-2 text-right">Total (sist)</th>
            <th class="px-3 py-2 text-right">Taxas (sist)</th>
            <th class="px-3 py-2 text-right">Diff total</th>
            <th class="px-3 py-2 text-right">Diff taxas</th>
            <th class="px-3 py-2 text-center">Conciliado</th>
          </tr>
        </thead>
        <tbody>
          {#each visaoGeralFiltrados as row}
            <tr
              class="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
              tabindex="0"
              role="button"
              on:click={() => openDetails(row)}
              on:keydown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openDetails(row);
                }
              }}
            >
              <td data-label="Data" class="px-3 py-2">{formatDate(row.movimento_data)}</td>
              <td data-label="Documento" class="px-3 py-2">{formatDocumentoConciliacao(row)}</td>
              <td data-label="Status" class="px-3 py-2">{statusImportLabel(row.status)}</td>
              <td data-label="Recibo encontrado" class="px-3 py-2"
                >{row.venda_recibo_id ? 'Sim' : 'Não'}</td
              >
              <td data-label="Vendedor ranking" class="px-3 py-2"
                >{row.ranking_vendedor?.nome_completo || 'Não atribuído'}</td
              >
              <td data-label="Ranking" class="px-3 py-2"
                >{exigeRanking(row.status)
                  ? row.ranking_vendedor_id
                    ? 'OK'
                    : 'Pendente'
                  : '-'}</td
              >
              <td data-label="Meta dif." class="px-3 py-2"
                >{resolveMetaDifLabel(row.percentual_comissao_loja, row.ranking_produto?.nome)}</td
              >
              <td data-label="Lançamentos" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_lancamentos)}</td
              >
              <td data-label="Taxas (arq)" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_taxas)}</td
              >
              <td data-label="Descontos" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_descontos)}</td
              >
              <td data-label="Abatimentos" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_abatimentos)}</td
              >
              <td data-label="Não comissionável" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_nao_comissionavel)}</td
              >
              <td data-label="Venda real" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_venda_real)}</td
              >
              <td data-label="Comissão loja" class="px-3 py-2 text-right"
                >{formatMoney(row.valor_comissao_loja)}</td
              >
              <td data-label="% loja" class="px-3 py-2 text-right"
                >{formatPercent(row.percentual_comissao_loja)}</td
              >
              <td data-label="Total (sist)" class="px-3 py-2 text-right"
                >{formatMoney(row.sistema_valor_total)}</td
              >
              <td data-label="Taxas (sist)" class="px-3 py-2 text-right"
                >{formatMoney(row.sistema_valor_taxas)}</td
              >
              <td data-label="Diff total" class="px-3 py-2 text-right"
                >{formatMoney(row.diff_total)}</td
              >
              <td data-label="Diff taxas" class="px-3 py-2 text-right"
                >{formatMoney(row.diff_taxas)}</td
              >
              <td data-label="Conciliado" class="px-3 py-2">{row.conciliado ? 'Sim' : 'Não'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</Card>
