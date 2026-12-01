<script lang="ts">
  // Faixa de aviso com os documentos do cliente e dos acompanhantes que já venceram
  // ou estão perto de vencer (passaporte: 3 meses antes; RG: 1 mês antes dos 10 anos).
  import { AlertTriangle } from '$lib/icons';
  import { apiGet, isCanceledApiError } from '$lib/services/api';
  import { createLoadGuard } from '$lib/utils/loadGuard';
  import { descreverSituacao, situacaoDocumento } from '$lib/clientes/documentos';
  import type { DocumentoCliente } from './documentosTipos';

  export let clienteId = '';
  /** Muda quando os documentos são alterados em outro lugar da tela, para recarregar. */
  export let versao = 0;
  /** Opcional: chamado ao clicar em "Ver documentos". */
  export let onVerDocumentos: (() => void) | null = null;

  let documentos: DocumentoCliente[] = [];
  let chaveCarregada = '';
  const loadGuard = createLoadGuard();

  $: chave = `${clienteId}|${versao}`;
  $: if (clienteId && chave !== chaveCarregada) {
    chaveCarregada = chave;
    void carregar();
  }

  async function carregar() {
    const request = loadGuard.next();
    try {
      const payload = await apiGet<{ items?: DocumentoCliente[] }>(
        `/api/v1/clientes/${clienteId}/documentos`,
        undefined,
        request.signal
      );
      if (!loadGuard.isCurrent(request.seq)) return;
      documentos = Array.isArray(payload?.items) ? payload.items : [];
    } catch (err) {
      if (isCanceledApiError(err)) return;
      documentos = [];
    }
  }

  $: avisos = documentos
    .map((doc) => ({ doc, situacao: situacaoDocumento(doc) }))
    .filter(({ situacao }) => situacao.status === 'vencido' || situacao.status === 'a_vencer')
    .sort((a, b) => (a.situacao.dias ?? 0) - (b.situacao.dias ?? 0));
  function pessoa(doc: DocumentoCliente) {
    return doc.acompanhante_id ? `${doc.pessoa_nome} (acompanhante)` : doc.pessoa_nome;
  }
  $: temVencido = avisos.some(({ situacao }) => situacao.status === 'vencido');
</script>

{#if avisos.length > 0}
  <div
    role="status"
    class={`rounded-vtur-xl mb-6 border px-4 py-3 text-sm ${
      temVencido
        ? 'border-red-200 bg-red-50 text-red-800'
        : 'border-amber-200 bg-amber-50 text-amber-900'
    }`}
  >
    <div class="flex items-start gap-3">
      <AlertTriangle size={18} class="mt-0.5 shrink-0" />
      <div class="min-w-0 flex-1">
        <p class="font-semibold">
          {avisos.length === 1
            ? 'Documento vencido ou perto de vencer'
            : `${avisos.length} documentos vencidos ou perto de vencer`}
        </p>
        <ul class="mt-1 space-y-0.5">
          {#each avisos as { doc, situacao } (doc.id)}
            <li>
              <span class="font-medium">{pessoa(doc)}:</span>
              {descreverSituacao(doc, situacao)}
            </li>
          {/each}
        </ul>
      </div>
      {#if onVerDocumentos}
        <button
          type="button"
          class="shrink-0 text-sm font-semibold underline underline-offset-2"
          on:click={() => onVerDocumentos?.()}
        >
          Ver documentos
        </button>
      {/if}
    </div>
  </div>
{/if}
