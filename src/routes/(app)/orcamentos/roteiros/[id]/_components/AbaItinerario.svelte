<script lang="ts">
  import { FieldInput, FieldTextarea } from '$lib/components/ui';
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import { type RotDia, addItem, moveDown, moveUp, newDia, removeItem } from './tipos';
  import CidadeRoteiro from './CidadeRoteiro.svelte';
  import { ChevronDown, ChevronUp, FileText, Plus, Search, Star, Trash2 } from '$lib/icons';
  import { formatISODateBR } from '$lib/date';

  let {
    dias = $bindable(),
    diasImportError = $bindable(),
    diasImportMsg = $bindable(),
    showDiasBusca = $bindable(),
    showDiasImport = $bindable(),
    sugestoes,
    buscarDescricoes,
    abrirBuscaDias,
    abrirGeracaoIA
  }: {
    dias: RotDia[];
    diasImportError: string | null;
    diasImportMsg: string | null;
    showDiasBusca: boolean;
    showDiasImport: boolean;
    sugestoes: Record<string, string[]>;
    buscarDescricoes?: (dia: RotDia) => void;
    abrirBuscaDias?: () => void;
    abrirGeracaoIA?: () => void;
  } = $props();

  let menuAdicionarAberto = $state(false);
  let menuAdicionarEl: HTMLDivElement | undefined = $state();

  function adicionarDia(posicao: 'inicio' | 'fim') {
    dias = posicao === 'inicio' ? addItem(dias, newDia, -1) : addItem(dias, newDia);
    menuAdicionarAberto = false;
  }

  function clicarAdicionarDia() {
    // Sem dias ainda, não há início/fim para escolher.
    if (dias.length === 0) adicionarDia('fim');
    else menuAdicionarAberto = !menuAdicionarAberto;
  }

  function fecharMenuAoClicarFora(event: MouseEvent) {
    if (menuAdicionarAberto && !menuAdicionarEl?.contains(event.target as Node)) {
      menuAdicionarAberto = false;
    }
  }

  function tituloDia(dia: RotDia, index: number) {
    const percurso = String(dia.percurso ?? '').trim() || `Dia ${index + 1}`;
    const data = String(dia.data ?? '').trim();
    if (!data) return percurso;
    const formatada = formatISODateBR(data);
    return `${percurso} - ${formatada === '-' ? data : formatada.replaceAll('/', '-')}`;
  }
</script>

<svelte:window
  onclick={fecharMenuAoClicarFora}
  onkeydown={(event) => {
    if (event.key === 'Escape') menuAdicionarAberto = false;
  }}
/>

<Card title="Itinerário dia a dia" color="clientes">
  <div class="mb-3 flex flex-wrap gap-2">
    {#if abrirGeracaoIA}
      <Button type="button" variant="primary" size="sm" on:click={abrirGeracaoIA}>
        <Star size={13} class="mr-1" />
        Gerar com IA
      </Button>
    {/if}
    <Button
      type="button"
      variant="secondary"
      size="sm"
      on:click={() => {
        showDiasImport = true;
        diasImportError = null;
        diasImportMsg = null;
      }}
    >
      <FileText size={13} class="mr-1" />
      Importar dia a dia
    </Button>
    <Button
      type="button"
      variant="secondary"
      size="sm"
      on:click={() => {
        if (abrirBuscaDias) abrirBuscaDias();
        else showDiasBusca = true;
      }}
    >
      <Search size={14} class="mr-1" />
      Buscar dias no banco
    </Button>