<script lang="ts">
  // Ícone pequeno de contato (endereço, telefone, e-mail) para o cabeçalho do comprovante.
  export let tipo: 'endereco' | 'telefone' | 'email';
</script>

<svg
  class="contato-icone"
  width="11"
  height="11"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2.2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  style="display:inline-block;vertical-align:-1px;margin-right:5px;flex:none"
>
  {#if tipo === 'endereco'}
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle
      cx="12"
      cy="9.5"
      r="2.5"
    />
  {:else if tipo === 'telefone'}
    <path
      d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"
    />
  {:else}
    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
  {/if}
</svg>
