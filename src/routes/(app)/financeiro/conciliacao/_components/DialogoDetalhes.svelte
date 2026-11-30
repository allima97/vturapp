<script lang="ts">
  // Diálogo "Detalhes da conciliação" (extraído do +page.svelte). Os valores ficam
  // na tela (bind:); editar um campo chama recalculateDetailMetrics da tela, como antes.
  import Button from '$lib/components/ui/Button.svelte';
  import Dialog from '$lib/components/ui/Dialog.svelte';
  import FieldCheckbox from '$lib/components/ui/form/FieldCheckbox.svelte';
  import { FieldInput, FieldSelect } from '$lib/components/ui';
  import { Pencil, ShieldAlert } from '$lib/icons';
  import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatDocumentoConciliacao,
    formatPercent
  } from './formatters';
  import type { ConciliacaoItem, DetalheRateioInfo } from './types';

  type Opcao = { value: string; label: string };

  export let showDetailsDialog: boolean;
  export let detalheValorLancamentos: string;
  export let detalheValorTaxas: string;
  export let detalheValorDescontos: string;
  export let detalheValorAbatimentos: string;
  export let detalheValorNaoComissionavel: string;
  export let detalheValorSaldo: string;
  export let detalheValorCalculadaLoja: string;
  export let detalheValorVisaoMaster: string;
  export let detalheValorOpfax: string;
  export let detalheValorVendaReal: string;
  export let detalheValorComissaoLoja: string;
  export let detalhePercentualComissaoLoja: string;
  export let detalheFaixaComissao: string;
  export let rankingVendedorId: string;
  export let rankingProdutoId: string;
  export let isBaixaRac: boolean;
  export let marcadoConciliado: boolean;
  export let selectedRow: ConciliacaoItem | null;
  export let detailsReadOnly: boolean;
  export let saving: boolean;
  export let running: boolean;
  export let detalheRateioInfo: DetalheRateioInfo | null;
  export let detalheRateioLoading: boolean;
  export let vendedorOptions: Opcao[];
  export let produtoOptions: Opcao[];
  export let fixingVinculos: boolean;
  export let vinculosAuditLoading: boolean;
  export let vinculosAuditScope: 'global' | 'recibo';
  export let enableDetailsEdit: () => void;
  export let saveAssignment: () => void | Promise<void>;
  export let recalculateDetailMetrics: () => void;
  export let runAutoConciliacao: (reciboId?: string) => void | Promise<void>;
  export let runFixVinculosAudit: (options?: {
    conciliacaoId?: string | null;
    apply?: boolean;
  }) => void | Promise<void>;
</script>

<Dialog
  bind:open={showDetailsDialog}
  title="Detalhes da conciliação"
  color="financeiro"
  showConfirm={!detailsReadOnly}
  confirmText="Salvar"
  onConfirm={saveAssignment}
  loading={saving}
  maxWidth="840px"
>
  {#if selectedRow}
    <div class="space-y-5">
      <div class="rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <p class="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
          Resumo da conciliação
        </p>
        <div class="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
          <div>
            <p class="text-slate-500">Documento</p>
            <p class="font-medium text-slate-900">{formatDocumentoConciliacao(selectedRow)}</p>
          </div>
          <div>
            <p class="text-slate-500">Recibo vinculado</p>
            <p class="font-medium text-slate-900">{selectedRow.recibo_numero || '-'}</p>
          </div>
          <div>
            <p class="text-slate-500">Cliente da venda</p>
            <p class="font-medium text-slate-900">{selectedRow.venda_cliente_nome || '-'}</p>
          </div>
          <div>
            <p class="text-slate-500">Vendedor da venda</p>
            <p class="font-medium text-slate-900">{selectedRow.venda_vendedor_nome || '-'}</p>
          </div>
          <div>
            <p class="text-slate-500">Vendedor dividido</p>
            <p class="font-medium text-slate-900">
              {#if detalheRateioLoading}
                Consultando...
              {:else}
                {detalheRateioInfo?.vendedor_destino_nome || '-'}
              {/if}
            </p>
          </div>
          <div>
            <p class="text-slate-500">% dividido</p>
            <p class="font-medium text-slate-900">
              {#if detalheRateioLoading}
                Consultando...
              {:else if detalheRateioInfo}
                {Number(detalheRateioInfo.percentual_destino || 0).toFixed(2)}%
              {:else}
                -
              {/if}
            </p>
          </div>
          <div>
            <p class="text-slate-500">Data</p>
            <p class="font-medium text-slate-900">{formatDate(selectedRow.movimento_data)}</p>
          </div>
          <div>
            <p class="text-slate-500">Status</p>
            <p class="font-medium text-slate-900">
              {selectedRow.status_label || selectedRow.status}
            </p>
          </div>
          <div>
            <p class="text-slate-500">Valor loja</p>
            <p class="font-medium text-slate-900">
              {formatCurrency(selectedRow.valor_calculada_loja)}
            </p>
          </div>
          <div>
            <p class="text-slate-500">% loja</p>
            <p class="font-medium text-slate-900">
              {formatPercent(selectedRow.percentual_comissao_loja)}
            </p>
          </div>
          <div>
            <p class="text-slate-500">Match total</p>
            <p class="font-medium text-slate-900">
              {selectedRow.match_total == null ? '-' : selectedRow.match_total ? 'Sim' : 'Não'}
            </p>
          </div>
          <div>
            <p class="text-slate-500">Match taxas</p>
            <p class="font-medium text-slate-900">
              {selectedRow.match_taxas == null ? '-' : selectedRow.match_taxas ? 'Sim' : 'Não'}
            </p>
          </div>
          <div>
            <p class="text-slate-500">Dif. total</p>
            <p class="font-medium text-slate-900">{formatCurrency(selectedRow.diff_total)}</p>
          </div>
          <div>
            <p class="text-slate-500">Dif. taxas</p>
            <p class="font-medium text-slate-900">{formatCurrency(selectedRow.diff_taxas)}</p>
          </div>
          <div>
            <p class="text-slate-500">Conciliado</p>
            <p class="font-medium text-slate-900">{selectedRow.conciliado ? 'Sim' : 'Não'}</p>
          </div>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <div class="rounded-2xl border border-slate-200 bg-white px-4 py-4 md:col-span-2">
          <div class="mb-3 flex items-center justify-between gap-2">
            <p class="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
              Campos da importação
            </p>
            {#if detailsReadOnly}
              <span class="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                >Modo visual</span
              >
            {:else}
              <span class="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700"
                >Modo edição</span
              >
            {/if}
          </div>
          <div class="grid gap-3 md:grid-cols-3">
            <FieldInput
              money
              id="conciliacao-valor-lancamentos"
              label="Valor lançamentos"
              bind:value={detalheValorLancamentos}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorLancamentos = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-taxas"
              label="Valor taxas"
              bind:value={detalheValorTaxas}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorTaxas = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-descontos"
              label="Valor descontos"
              bind:value={detalheValorDescontos}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorDescontos = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-abatimentos"
              label="Valor abatimentos"
              bind:value={detalheValorAbatimentos}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorAbatimentos = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-nao-comissionavel"
              label="Valor não comissionável"
              bind:value={detalheValorNaoComissionavel}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorNaoComissionavel = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-saldo"
              label="Valor saldo"
              bind:value={detalheValorSaldo}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorSaldo = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-calculada-loja"
              label="Valor calculada loja"
              bind:value={detalheValorCalculadaLoja}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorCalculadaLoja = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-visao-master"
              label="Valor visão master"
              bind:value={detalheValorVisaoMaster}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorVisaoMaster = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-opfax"
              label="Valor OPFAX"
              bind:value={detalheValorOpfax}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorOpfax = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              money
              id="conciliacao-valor-venda-real"
              label="Valor venda real"
              bind:value={detalheValorVendaReal}
              disabled={true}
            />
            <FieldInput
              money
              id="conciliacao-valor-comissao-loja"
              label="Valor comissão loja"
              bind:value={detalheValorComissaoLoja}
              disabled={detailsReadOnly}
              on:moneyInput={(event) => {
                detalheValorComissaoLoja = event.detail;
                recalculateDetailMetrics();
              }}
            />
            <FieldInput
              id="conciliacao-percentual-comissao-loja"
              label="% comissão loja"
              bind:value={detalhePercentualComissaoLoja}
              disabled={true}
            />
          </div>
          <div class="mt-3">
            <FieldInput
              id="conciliacao-faixa-comissao"
              label="Faixa de comissão"
              bind:value={detalheFaixaComissao}
              disabled={true}
            />
          </div>
        </div>

        <FieldSelect
          id="conciliacao-vendedor"
          label="Vendedor de ranking"
          bind:value={rankingVendedorId}
          options={vendedorOptions}
          class_name="w-full"
          disabled={detailsReadOnly}
        />
        <FieldSelect
          id="conciliacao-produto"
          label="Produto para meta"
          bind:value={rankingProdutoId}
          options={produtoOptions}
          class_name="w-full"
          disabled={detailsReadOnly}
        />
      </div>

      <div class="grid gap-3 md:grid-cols-2">
        <FieldCheckbox
          label="Marcar como conciliado"
          bind:checked={marcadoConciliado}
          color="financeiro"
          align="center"
          class_name="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
          disabled={detailsReadOnly}
        />
        <FieldCheckbox
          label="Marcar como Baixa RAC"
          bind:checked={isBaixaRac}
          color="financeiro"
          align="center"
          class_name="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
          disabled={detailsReadOnly}
        />
      </div>

      <div class="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
        <Button
          variant="secondary"
          on:click={() => selectedRow && runAutoConciliacao(selectedRow.id)}
          disabled={running}
          loading={running}
        >
          Forçar recálculo do recibo
        </Button>
        <Button
          variant="secondary"
          on:click={() => selectedRow && runFixVinculosAudit({ conciliacaoId: selectedRow.id })}
          disabled={running || fixingVinculos}
          loading={vinculosAuditLoading && vinculosAuditScope === 'recibo'}
        >
          <ShieldAlert size={16} class="mr-2" />
          Auditar vínculo
        </Button>
        <div
          class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
        >
          Última checagem: {formatDateTime(selectedRow.last_checked_at)}
        </div>
      </div>
    </div>
  {/if}

  <svelte:fragment slot="actions">
    {#if detailsReadOnly}
      <Button variant="primary" on:click={enableDetailsEdit} disabled={saving || running}>
        <Pencil size={16} class="mr-2" />
        Editar
      </Button>
    {/if}
  </svelte:fragment>
</Dialog>
