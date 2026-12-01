<script lang="ts">
  import { Pencil } from '$lib/icons';
  import Button from './Button.svelte';
  export let onEdit: ((event: MouseEvent) => void) | undefined = undefined;
</script>

<Button variant="outline" size="sm" on:click={(event) => onEdit?.(event)}
  ><Pencil size={14} class="mr-1" /> Editar</Button
>
