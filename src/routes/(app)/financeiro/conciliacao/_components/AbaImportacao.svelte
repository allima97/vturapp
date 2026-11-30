<script lang="ts">
  // Aba "Importação" da conciliação (extraída do +page.svelte). O estado e as regras
  // continuam na tela; aqui só o formulário, a prévia e os botões.
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import FileDropzone from '$lib/components/ui/FileDropzone.svelte';
  import LoadingState from '$lib/components/ui/LoadingState.svelte';
  import MobileCardField from '$lib/components/ui/MobileCardField.svelte';
  import { FieldInput, FieldSelect, FieldTextarea } from '$lib/components/ui';
  import { mobileCardActions } from '$lib/actions/mobileCardActions';
  import { FileText, Upload } from '$lib/icons';
  import {
    exigeRanking,
    formatDate,
    formatDocumentoConciliacao,
    formatMoney,
    formatPercent,
    getImportDiffSeverity,
    statusImportLabel
  } from './formatters';
  import type { ImportPreviewRow, ProdutoOption, VendedorOption } from './types';

  export let importMode: 'movimento' | 'rextur';
  export let importFiles: FileList | undefined;
  export let importFileName: string;
  export let importFallbackDate: string;
  export let importText: string;
  export let importParseError: string;
  export let importPreparedRows: ImportPreviewRow[];
  export let importRowsTotal: number;
  export let importAutoLinked: number;
  export let importIgnored: number;
  export let importLookupLoading: boolean;
  export let importing: boolean;
  export let vendedores: VendedorOption[];
  export let produtosMeta: ProdutoOption[];
  export let setImportMode: (mode: 'movimento' | 'rextur') => void;
  export let handleFileChange: () => void | Promise<void>;
  export let handleImportMovimentoDateChange: () => void;
  export let handleImportVendedorChange: (index: number, event: Event) => void;
  export let handleImportProdutoChange: (index: number, event: Event) => void;
  export let handleImportMoneyChange: (
    index: number,
    field: keyof ImportPreviewRow,
    event: Event
  ) => void;
  export let importPreviewRows: () => void | Promise<void>;
  export let clearImportState: () => void;
</script>

<Card title="Importar conciliação" color="financeiro" class="mb-6">
  <div class="space-y-3">
    <div class="flex flex-wrap gap-2">
      <Button
        variant={importMode === 'movimento' ? 'selected' : 'secondary'}
        color="financeiro"
        size="sm"
        on:click={() => setImportMode('movimento')}
      >
        Movimento
      </Button>
      <Button
        variant={importMode === 'rextur' ? 'selected' : 'secondary'}
        color="financeiro"
        size="sm"
        on:click={() => setImportMode('rextur')}
      >
        Rextur
      </Button>
    </div>

    {#if importMode === 'movimento'}
      <FileDropzone
        accept=".txt,.xls,.xlsx"
        icon={FileText}
        title="Clique para escolher o arquivo"
        bind:files={importFiles}
        on:change={() => void handleFileChange()}
      />
    {:else}
      <div
        class="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900"
      >
        Cole a Reserva Fácil Rextur abaixo. A conciliação será criada com recibo <strong
          >REXTUR</strong
        > e reserva igual ao localizador, sem cadastro de CPF.
      </div>
    {/if}
    <div class="grid gap-3 md:grid-cols-[minmax(220px,280px)_1fr]">
      <FieldInput
        id="conciliacao-import-movimento-date"
        label="Data do movimento"
        type="date"
        bind:value={importFallbackDate}
        helper={importMode === 'rextur'
          ? 'Data de baixa da reserva Rextur.'
          : 'Se o arquivo não trouxer a data, informe aqui antes de importar.'}
        class_name="w-full"
        on:change={handleImportMovimentoDateChange}
      />
      {#if importPreparedRows.length > 0 && !importFallbackDate}
        <div
          class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          A data do movimento não foi reconhecida no arquivo. Informe a data acima para aplicar em
          todas as linhas do preview.
        </div>
      {/if}
    </div>
    <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Linhas reconhecidas</p>
        <p class="text-base font-semibold">{importRowsTotal}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Importáveis</p>
        <p class="text-base font-semibold">{importPreparedRows.length}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Ignoradas</p>
        <p class="text-base font-semibold">{importIgnored}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Atribuídas auto</p>
        <p class="text-base font-semibold">{importAutoLinked}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Arquivo</p>
        <p class="text-sm font-semibold">{importFileName || '-'}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Data movimento</p>
        <p class="text-sm font-semibold">{formatDate(importFallbackDate)}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs text-slate-500">Pendentes atribuição</p>
        <p class="text-base font-semibold">
          {importPreparedRows.filter((row) => exigeRanking(row.status) && !row.ranking_vendedor_id)
            .length}
        </p>
      </div>
    </div>

    {#if importLookupLoading}
      <LoadingState
        title="Buscando usuários nas vendas"
        message="Estamos procurando vendedores e recibos correspondentes para preencher o ranking automaticamente."
        compact={true}
      />
    {/if}

    <FieldTextarea
      id="conciliacao-paste"
      label={importMode === 'rextur' ? 'Reserva Fácil Rextur' : 'Conteúdo do extrato (opcional)'}
      bind:value={importText}
      rows={importMode === 'rextur' ? 8 : 5}
      class_name="w-full"
    />

    {#if importParseError}
      <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {importParseError}
      </div>
    {/if}

    {#if importPreparedRows.length === 0}
      <div
        class="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-sm text-slate-500"
      >
        {importMode === 'rextur'
          ? 'Cole o conteúdo da Reserva Fácil Rextur para carregar o preview.'
          : 'Selecione um arquivo para carregar o preview de importação.'}
      </div>
    {:else}
      <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table class="table-mobile-cards w-full min-w-[2100px] text-sm">
          <thead class="bg-slate-50 text-slate-700">
            <tr>
              <th class="px-3 py-2 text-center">Data</th>
              <th class="px-3 py-2 text-center">Documento</th>
              <th class="px-3 py-2 text-center">Status</th>
              <th class="px-3 py-2 text-center">Descrição</th>
              <th class="px-3 py-2 text-center">Vendedor ranking</th>
              <th class="px-3 py-2 text-center">Meta dif.</th>
              <th class="px-3 py-2 text-right">Lançamentos</th>
              <th class="px-3 py-2 text-right">Taxas</th>
              <th class="px-3 py-2 text-right">Descontos</th>
              <th class="px-3 py-2 text-right">Abatimentos</th>
              <th class="px-3 py-2 text-right">Não comissionável</th>
              <th class="px-3 py-2 text-right">Venda real</th>
              <th class="px-3 py-2 text-right">Comissão loja</th>
              <th class="px-3 py-2 text-right">% loja</th>
            </tr>
          </thead>
          <tbody>
            {#each importPreparedRows as row, index}
              {@const diffSeverity = getImportDiffSeverity(row)}
              <tr
                class="border-t border-slate-100 {diffSeverity === 'critical'
                  ? 'bg-red-50'
                  : diffSeverity === 'warning'
                    ? 'bg-orange-50'
                    : ''}"
                use:mobileCardActions
              >
                <td data-label="Data" class="px-3 py-2">{formatDate(row.movimento_data)}</td>
                <td data-label="Documento" class="px-3 py-2">
                  {formatDocumentoConciliacao(row)}
                  {#if row.tem_diferenca}
                    <span
                      class="ml-1 inline-flex items-center rounded-sm px-1.5 py-0.5 text-xs font-semibold {diffSeverity ===
                      'critical'
                        ? 'bg-red-200 text-red-800'
                        : 'bg-orange-200 text-orange-800'}"
                      title={diffSeverity === 'critical'
                        ? 'Diferença de 10% ou mais entre importação e venda cadastrada'
                        : 'Diferença menor que 10% entre importação e venda cadastrada'}>!</span
                    >
                  {/if}
                </td>
                <td data-label="Status" class="px-3 py-2">{statusImportLabel(row.status)}</td>
                <td data-label="Descrição" class="px-3 py-2">{row.descricao || '-'}</td>
                <td data-label="Vendedor ranking" class="px-3 py-2">
                  {#if exigeRanking(row.status)}
                    <MobileCardField
                      value={vendedores.find((vendedor) => vendedor.id === row.ranking_vendedor_id)
                        ?.nome_completo || 'Selecione...'}
                    >
                      <FieldSelect
                        id={`import-vendedor-${index}`}
                        label="Vendedor"
                        srLabel
                        value={row.ranking_vendedor_id || ''}
                        options={vendedores.map((vendedor) => ({
                          value: vendedor.id,
                          label: vendedor.nome_completo
                        }))}
                        placeholder="Selecione..."
                        class_name="w-[210px]"
                        on:change={(event) => handleImportVendedorChange(index, event)}
                      />
                    </MobileCardField>
                  {:else}
                    <span class="text-slate-500">Ignorado</span>
                  {/if}
                </td>
                <td data-label="Meta dif." class="px-3 py-2">
                  {#if exigeRanking(row.status) && produtosMeta.length > 0}
                    <MobileCardField
                      value={row.ranking_produto_id
                        ? produtosMeta.find((produto) => produto.id === row.ranking_produto_id)
                            ?.nome || '-'
                        : 'Não'}
                    >
                      <FieldSelect
                        id={`import-produto-${index}`}
                        label="Produto diferenciado"
                        srLabel
                        value={row.ranking_produto_id || ''}
                        options={[
                          { value: '', label: 'Não' },
                          ...produtosMeta.map((produto) => ({
                            value: produto.id,
                            label: produto.nome
                          }))
                        ]}
                        placeholder={null}
                        class_name="w-[170px]"
                        on:change={(event) => handleImportProdutoChange(index, event)}
                      />
                    </MobileCardField>
                  {:else}
                    <span>{row.meta_dif || '-'}</span>
                  {/if}
                </td>
                <td data-label="Lançamentos" class="px-3 py-2"
                  ><MobileCardField value={formatMoney(row.valor_lancamentos)}
                    ><FieldInput
                      money
                      label="Lançamentos"
                      srLabel
                      class_name="w-[130px]"
                      value={String(row.valor_lancamentos ?? 0).replace('.', ',')}
                      on:change={(event) =>
                        handleImportMoneyChange(index, 'valor_lancamentos', event)}
                    /></MobileCardField
                  ></td
                >
                <td data-label="Taxas" class="px-3 py-2"
                  ><MobileCardField value={formatMoney(row.valor_taxas)}
                    ><FieldInput
                      money
                      label="Taxas"
                      srLabel
                      class_name="w-[130px]"
                      value={String(row.valor_taxas ?? 0).replace('.', ',')}
                      on:change={(event) => handleImportMoneyChange(index, 'valor_taxas', event)}
                    /></MobileCardField
                  ></td
                >
                <td data-label="Descontos" class="px-3 py-2"
                  ><MobileCardField value={formatMoney(row.valor_descontos)}
                    ><FieldInput
                      money
                      label="Descontos"
                      srLabel
                      class_name="w-[130px]"
                      value={String(row.valor_descontos ?? 0).replace('.', ',')}
                      on:change={(event) =>
                        handleImportMoneyChange(index, 'valor_descontos', event)}
                    /></MobileCardField
                  ></td
                >
                <td data-label="Abatimentos" class="px-3 py-2"
                  ><MobileCardField value={formatMoney(row.valor_abatimentos)}
                    ><FieldInput
                      money
                      label="Abatimentos"
                      srLabel
                      class_name="w-[130px]"
                      value={String(row.valor_abatimentos ?? 0).replace('.', ',')}
                      on:change={(event) =>
                        handleImportMoneyChange(index, 'valor_abatimentos', event)}
                    /></MobileCardField
                  ></td
                >
                <td data-label="Não comissionável" class="px-3 py-2"
                  ><MobileCardField value={formatMoney(row.valor_nao_comissionavel)}
                    ><FieldInput
                      money
                      label="Não comissionável"
                      srLabel
                      class_name="w-[150px]"
                      value={String(row.valor_nao_comissionavel ?? 0).replace('.', ',')}
                      on:change={(event) =>
                        handleImportMoneyChange(index, 'valor_nao_comissionavel', event)}
                    /></MobileCardField
                  ></td
                >
                <td data-label="Venda real" class="px-3 py-2 text-right"
                  >{formatMoney(row.valor_venda_real)}</td
                >
                <td data-label="Comissão loja" class="px-3 py-2"
                  ><MobileCardField value={formatMoney(row.valor_comissao_loja)}
                    ><FieldInput
                      money
                      label="Comissão loja"
                      srLabel
                      class_name="w-[130px]"
                      value={String(row.valor_comissao_loja ?? 0).replace('.', ',')}
                      on:change={(event) =>
                        handleImportMoneyChange(index, 'valor_comissao_loja', event)}
                    /></MobileCardField
                  ></td
                >
                <td data-label="% loja" class="px-3 py-2 text-right"
                  >{formatPercent(row.percentual_comissao_loja)}</td
                >
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    <div class="flex flex-wrap gap-2">
      <Button
        color="financeiro"
        on:click={importPreviewRows}
        disabled={importPreparedRows.length === 0}
        loading={importing}><Upload size={16} class="mr-2" />Importar</Button
      >
      <Button variant="secondary" on:click={clearImportState}>Limpar</Button>
    </div>
  </div>
</Card>
