<script lang="ts">
  // Tabela do aviso "Diferenças detectadas na importação" (extraída do +page.svelte).
  import { formatCurrency, getDiffModalSeverity } from './formatters';
  import type { ImportDiferenca } from './types';

  export let importDiferencas: ImportDiferenca[];
</script>

<div class="overflow-x-auto rounded-xl border border-slate-200">
  <table class="table-mobile-cards w-full text-sm">
    <thead class="bg-slate-50 text-slate-700">
      <tr>
        <th class="px-3 py-2 text-left">Documento</th>
        <th class="px-3 py-2 text-right">Valor importação</th>
        <th class="px-3 py-2 text-right">Valor sistema</th>
        <th class="px-3 py-2 text-right">Diferença</th>
        <th class="px-3 py-2 text-right">Taxas importação</th>
        <th class="px-3 py-2 text-right">Taxas sistema</th>
        <th class="px-3 py-2 text-right">Diferença</th>
      </tr>
    </thead>
    <tbody>
      {#each importDiferencas as diff}
        {@const diffSeverity = diff.severidade || getDiffModalSeverity(diff)}
        <tr
          class="border-t border-slate-100 {diffSeverity === 'critical'
            ? 'bg-red-50'
            : 'bg-orange-50'}"
        >
          <td data-label="Documento" class="px-3 py-2 font-medium">{diff.documento}</td>
          <td data-label="Valor importação" class="px-3 py-2 text-right"
            >{formatCurrency(diff.valor_importacao)}</td
          >
          <td data-label="Valor sistema" class="px-3 py-2 text-right"
            >{formatCurrency(diff.valor_sistema)}</td
          >
          <td
            data-label="Diferença de valor"
            class="px-3 py-2 text-right font-semibold {diff.diff_total > 0
              ? 'text-green-700'
              : diff.diff_total < 0
                ? 'text-red-700'
                : ''}">{diff.diff_total > 0 ? '+' : ''}{formatCurrency(diff.diff_total)}</td
          >
          <td data-label="Taxas importação" class="px-3 py-2 text-right"
            >{formatCurrency(diff.taxas_importacao)}</td
          >
          <td data-label="Taxas sistema" class="px-3 py-2 text-right"
            >{formatCurrency(diff.taxas_sistema)}</td
          >
          <td
            data-label="Diferença de taxas"
            class="px-3 py-2 text-right font-semibold {diff.diff_taxas > 0
              ? 'text-green-700'
              : diff.diff_taxas < 0
                ? 'text-red-700'
                : ''}">{diff.diff_taxas > 0 ? '+' : ''}{formatCurrency(diff.diff_taxas)}</td
          >
        </tr>
      {/each}
    </tbody>
  </table>
</div>
