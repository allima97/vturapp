<script lang="ts">
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  // Etapa 3 do cadastro de venda (extraída do +page.svelte).
  import {
    Button,
    FieldCheckbox,
    FieldInput,
    FieldSelect,
    FieldTextarea,
    FormPanel
  } from '$lib/components/ui';
  import { ArrowLeft, CreditCard, Plus, Save, Trash2 } from '$lib/icons';
  import { formatMoney } from '$lib/features/vendas/form';
  import { goto } from '$app/navigation';
  import type { criarEstadoCidadeGeografica } from '$lib/features/vendas/cidadeGeograficaEstado';
  import type { Cliente, Option, PagamentoForm, ReciboForm, VendaForm } from './tipos';

  export let pagamentos: PagamentoForm[];
  export let venda: VendaForm;
  export let errors: Record<string, string>;
  export let formasPagamento: Option[];
  export let saving: boolean;
  export let currentStep: number;
  export let totalPagamentos: number;
  export let totalRecibos: number;
  export let totalTaxas: number;
  export let diferencaFinanceira: number;
  export let fechamentoFinanceiroOk: boolean;
  export let vendaStatusOptions: Array<{ value: string; label: string }>;
  export let addPagamento: () => void;
  export let addParcela: (index: number) => void;
  export let goStep: (nextStep: number) => void;
  export let rebuildParcelas: (index: number) => void;
  export let removePagamento: (index: number) => void;
  export let removeParcela: (index: number, parcelaIndex: number) => void;
  export let syncFormaNome: (index: number) => void;
</script>

<FormPanel
  title="Pagamentos"
  description="Registre a forma de pagamento e o parcelamento"
  class_name="border-green-200"
>
  <div class="mb-4 flex items-center justify-between">
    <p class="text-sm text-slate-600">
      Configure forma de pagamento, parcelamento e comissionamento por pagamento.
    </p>
    <Button type="button" variant="secondary" on:click={addPagamento}
      ><Plus size={16} class="mr-2" />Adicionar pagamento</Button
    >
  </div>

  {#if errors.pagamentos}
    <p role="alert" class="mb-3 text-xs text-red-600">{errors.pagamentos}</p>
  {/if}

  <div class="space-y-4">
    {#each pagamentos as pagamento, index}
      <div class="rounded-xl border border-slate-200 p-4">
        <div class="mb-3 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="rounded-lg bg-green-50 p-2 text-green-700">
              <CreditCard size={18} />
            </div>
            <p class="font-semibold text-slate-900">Pagamento {index + 1}</p>
          </div>
          <Button type="button" variant="ghost" on:click={() => removePagamento(index)}
            ><Trash2 size={16} /></Button
          >
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <FieldSelect
              id={`venda-nova-pagamento-forma-${index}`}
              label="Forma"
              bind:value={pagamento.forma_pagamento_id}
              options={[
                { value: '', label: 'Selecione uma opção' },
                ...formasPagamento.map((forma) => ({
                  value: forma.id,
                  label: forma.nome || ''
                }))
              ]}
              class_name="w-full"
              error={errors[`pagamento_forma_${index}`]}
              required
              on:change={() => syncFormaNome(index)}
            />
            {#if !pagamento.forma_pagamento_id}
              <FieldInput
                id={`venda-nova-pagamento-forma-manual-${index}`}
                bind:value={pagamento.forma_nome}
                class_name="mt-2 w-full"
                placeholder="Informe a forma manualmente"
              />
            {/if}
          </div>
          <div>
            <FieldInput
              id={`venda-nova-pagamento-operacao-${index}`}
              label="Operação"
              bind:value={pagamento.operacao}
              class_name="w-full"
            />
          </div>
          <div>
            <FieldInput
              id={`venda-nova-pagamento-plano-${index}`}
              label="Plano"
              bind:value={pagamento.plano}
              class_name="w-full"
            />
          </div>
          <div>
            <FieldInput
              money
              id={`venda-nova-pagamento-bruto-${index}`}
              label="Valor bruto"
              bind:value={pagamento.valor_bruto}
              class_name="w-full"
            />
          </div>
          <div>
            <FieldInput
              money
              id={`venda-nova-pagamento-desconto-${index}`}
              label="Desconto"
              bind:value={pagamento.desconto_valor}
              class_name="w-full"
            />
          </div>
          <div>
            <FieldInput
              money
              id={`venda-nova-pagamento-total-${index}`}
              label="Total"
              bind:value={pagamento.valor_total}
              class_name="w-full"
            />
          </div>
          <div>
            <div class="flex gap-2">
              <FieldInput
                id={`venda-nova-pagamento-parcelas-${index}`}
                label="Qtd. parcelas"
                type="number"
                min="1"
                bind:value={pagamento.parcelas_qtd}
                class_name="w-full"
              />
              <Button type="button" variant="secondary" on:click={() => rebuildParcelas(index)}
                >Gerar</Button
              >
            </div>
          </div>
          <div>
            <FieldInput
              money
              id={`venda-nova-pagamento-valor-parcela-${index}`}
              label="Valor da parcela"
              bind:value={pagamento.parcelas_valor}
              class_name="w-full"
            />
          </div>
          <div>
            <FieldInput
              id={`venda-nova-pagamento-vencimento-${index}`}
              label="1º vencimento"
              type="date"
              bind:value={pagamento.vencimento_primeira}
              class_name="w-full"
            />
          </div>
          <div class="flex items-end">
            <FieldCheckbox
              label="Paga comissão"
              bind:checked={pagamento.paga_comissao}
              color="vendas"
            />
          </div>
        </div>

        <div class="mt-4 rounded-xl border border-slate-200 p-3">
          <div class="mb-3 flex items-center justify-between">
            <p class="text-sm font-medium text-slate-700">Parcelas</p>
            <Button type="button" variant="ghost" on:click={() => addParcela(index)}
              ><Plus size={16} class="mr-2" />Adicionar parcela</Button
            >
          </div>
          {#if pagamento.parcelas.length === 0}
            <EmptyState size="sm" title="Nenhuma parcela cadastrada" />
          {:else}
            <div class="space-y-2">
              {#each pagamento.parcelas as parcela, parcelaIndex}
                <div class="grid grid-cols-1 gap-2 md:grid-cols-4">
                  <FieldInput
                    bind:value={parcela.numero}
                    class_name="w-full"
                    placeholder="Número"
                  />
                  <FieldInput
                    money
                    bind:value={parcela.valor}
                    class_name="w-full"
                    placeholder="Valor"
                  />
                  <FieldInput type="date" bind:value={parcela.vencimento} class_name="w-full" />
                  <Button
                    type="button"
                    variant="danger"
                    on:click={() => removeParcela(index, parcelaIndex)}
                    ><Trash2 size={16} class="mr-2" /> Remover</Button
                  >
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/each}
  </div>
</FormPanel>

<FormPanel
  title="Resumo e observações"
  description="Verifique totais e adicione notas"
  class_name="border-green-200"
>
  <div
    class="mb-4 rounded-xl border px-4 py-3 {fechamentoFinanceiroOk
      ? 'border-green-200 bg-green-50 text-green-700'
      : 'border-amber-200 bg-amber-50 text-amber-700'}"
  >
    {#if fechamentoFinanceiroOk}
      <p class="text-sm font-medium">Recibos e pagamentos estão conciliados.</p>
    {:else}
      <p class="text-sm font-medium">
        Há diferença entre recibos e pagamentos: {formatMoney(diferencaFinanceira)}
      </p>
    {/if}
  </div>

  <div class="grid grid-cols-1 gap-4 lg:grid-cols-4">
    <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p class="text-xs tracking-wide text-slate-500 uppercase">Total recibos</p>
      <p class="mt-2 text-lg font-semibold text-slate-900">{formatMoney(totalRecibos)}</p>
    </div>
    <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p class="text-xs tracking-wide text-slate-500 uppercase">Taxas</p>
      <p class="mt-2 text-lg font-semibold text-slate-900">{formatMoney(totalTaxas)}</p>
    </div>
    <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p class="text-xs tracking-wide text-slate-500 uppercase">Pagamentos</p>
      <p class="mt-2 text-lg font-semibold text-slate-900">{formatMoney(totalPagamentos)}</p>
    </div>
    <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <FieldSelect
        label="Status"
        bind:value={venda.status}
        options={vendaStatusOptions}
        class_name="mt-0"
      />
    </div>
  </div>

  <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
    <FieldInput
      money
      label="Valor total da venda"
      bind:value={venda.valor_total}
      class_name="w-full"
    />
    <FieldInput
      money
      label="Valor total bruto"
      bind:value={venda.valor_total_bruto}
      class_name="w-full"
    />
    <FieldInput
      money
      label="Valor total pago"
      bind:value={venda.valor_total_pago}
      class_name="w-full"
    />
    <FieldInput
      money
      label="Valor não comissionado"
      bind:value={venda.valor_nao_comissionado}
      class_name="w-full"
    />
  </div>

  <div class="mt-4">
    <FieldCheckbox
      id="cancelada"
      label="Venda cancelada"
      bind:checked={venda.cancelada}
      color="vendas"
    />
  </div>

  <FieldTextarea
    id="venda-nova-observacoes"
    label="Observações"
    bind:value={venda.notas}
    rows={4}
    class_name="mt-4 w-full"
    placeholder="Observações internas da venda"
  />
</FormPanel>

<div class="flex items-center gap-3">
  <Button type="button" variant="secondary" on:click={() => goto('/vendas')}>
    <ArrowLeft size={16} class="mr-2" />Voltar
  </Button>
  {#if currentStep > 0}
    <Button type="button" variant="secondary" on:click={() => goStep(currentStep - 1)}
      >Etapa anterior</Button
    >
  {/if}
  {#if currentStep < 2}
    <Button type="button" variant="primary" color="vendas" on:click={() => goStep(currentStep + 1)}
      >Próxima etapa</Button
    >
  {:else}
    <Button type="submit" variant="primary" color="vendas" loading={saving}
      ><Save size={16} class="mr-2" /> Salvar venda</Button
    >
  {/if}
</div>
