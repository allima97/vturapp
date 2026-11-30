<script lang="ts">
  // Aviso de dias faltantes que bloqueiam a conciliação (extraído do +page.svelte).
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import { Calendar, ShieldAlert, Upload } from '$lib/icons';
  import { formatDate } from './formatters';
  import type { ConciliacaoSummary } from './types';

  export let lacuna: NonNullable<ConciliacaoSummary['lacunaCronologica']>;
  export let diasSemMovimento: string[];
  export let onImportar: () => void | Promise<void>;
  export let onMarcarSemMovimento: () => void;
</script>

<Card color="financeiro" class="mb-4">
  <div
    class="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 md:flex-row md:items-start md:justify-between"
  >
    <div class="flex-1">
      <div class="flex items-center gap-2 text-sm font-semibold">
        <ShieldAlert size={18} />
        Conciliação bloqueada por dias faltantes
      </div>
      <p class="mt-1 text-sm">{lacuna.aviso}</p>
      {#if lacuna.dias_faltantes?.length}
        <p class="mt-2 text-xs font-semibold">
          Dias faltantes: {lacuna.dias_faltantes.map((dia) => formatDate(dia)).join(', ')}
        </p>
      {/if}
      {#if diasSemMovimento.length > 0}
        <p class="mt-1 text-xs text-amber-700">
          Dias sem movimento: {diasSemMovimento.map((dia) => formatDate(dia)).join(', ')}
        </p>
      {/if}
    </div>
    <div class="flex flex-col gap-2">
      <Button variant="secondary" size="xs" on:click={onImportar}>
        <Upload size={14} class="mr-2" />
        Importar dias faltantes
      </Button>
      <Button variant="outline" size="xs" color="orange" on:click={onMarcarSemMovimento}>
        <Calendar size={14} class="mr-2" />
        Marcar sem movimento
      </Button>
    </div>
  </div>
</Card>
