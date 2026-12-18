<script lang="ts">
  import Button from '../Button.svelte';
  import { iconesComTooltip } from '$lib/actions/iconesComTooltip';
  import { Save, X } from '$lib/icons';

  export let saving = false;
  export let submitLabel: string = 'Salvar';
  export let cancelLabel: string = 'Cancelar';
  export let onSubmit: (() => void) | undefined = undefined;
  export let onCancel: (() => void) | undefined = undefined;
</script>

<!-- Desktop: só ícones, com o texto no tooltip; mobile: ícone + texto. -->
<div class="form-actions flex flex-wrap items-center gap-3" use:iconesComTooltip>
  <Button type="button" variant="primary" loading={saving} on:click={() => onSubmit?.()}>
    <Save size={16} class="mr-2" />
    <span>{saving ? 'Salvando...' : submitLabel}</span>
  </Button>
  <Button type="button" variant="secondary" on:click={() => onCancel?.()}>
    <X size={16} class="mr-2" />
    <span>{cancelLabel}</span>
  </Button>
</div>
