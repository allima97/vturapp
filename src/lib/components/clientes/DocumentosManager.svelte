<script lang="ts">
  // Documentos de identificação do cliente e dos acompanhantes: passaporte, RG, CNH e CIN,
  // com número, emissão, validade e cópia digitalizada (PDF ou imagem).
  import { createEventDispatcher } from 'svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { FieldInput, FieldSelect, LoadingState } from '$lib/components/ui';
  import { toast } from '$lib/stores/ui';
  import { confirmAction } from '$lib/stores/confirm';
  import { Calendar, FileText, Paperclip, Plus, Save, Trash2 } from '$lib/icons';
  import { formatDate } from '$lib/utils/formatters';
  import { toUserMessage } from '$lib/utils/errors';
  import { apiFetch, apiGet, isCanceledApiError } from '$lib/services/api';
  import { createLoadGuard } from '$lib/utils/loadGuard';
  import { formatISODateBR } from '$lib/date';
  import {
    AVISO_MESES,
    DOCUMENTO_MAX_BYTES,
    TIPOS_DOCUMENTO,
    TIPO_DOCUMENTO_LABEL,
    situacaoDocumento,
    validadeEfetiva,
    type StatusDocumento,
    type TipoDocumento
  } from '$lib/clientes/documentos';
  import { urlArquivoDocumento, type DocumentoCliente } from './documentosTipos';

  export let clienteId = '';
  export let clienteNome = '';
  export let editable = false;
  export let title = 'Documentos';
  export let subtitle =
    'Passaporte, RG, CNH e CIN do cliente e dos acompanhantes, com cópia digitalizada.';

  const dispatch = createEventDispatcher<{ change: void }>();

  type Pessoa = { id: string; nome: string };
  type Form = {
    pessoa: string; // '' = o próprio cliente; senão id do acompanhante
    tipo: TipoDocumento | '';
    numero: string;
    data_emissao: string;
    data_validade: string;
  };

  let documentos: DocumentoCliente[] = [];
  let acompanhantes: Pessoa[] = [];
  let loading = false;
  let saving = false;
  let errorMessage: string | null = null;
  let selectedId = '';
  let formOpen = false;
  let form: Form = formVazio();
  let arquivoInput: HTMLInputElement | null = null;
  let arquivoSelecionado: File | null = null;
  let removerArquivo = false;
  let loadedClienteId = '';
  const loadGuard = createLoadGuard();

  function formVazio(): Form {
    return { pessoa: '', tipo: '', numero: '', data_emissao: '', data_validade: '' };
  }

  $: if (clienteId && clienteId !== loadedClienteId) {
    loadedClienteId = clienteId;
    fecharFormulario();
    void carregar();
  }

  $: tipoOptions = TIPOS_DOCUMENTO.map((tipo) => ({
    value: tipo,
    label: TIPO_DOCUMENTO_LABEL[tipo]
  }));
  $: pessoaOptions = [
    { value: '', label: clienteNome ? `${clienteNome} (cliente)` : 'Cliente' },
    ...acompanhantes.map((a) => ({ value: a.id, label: `${a.nome} (acompanhante)` }))
  ];
  $: documentoAtual = documentos.find((d) => d.id === selectedId) || null;
  $: validadeRg =
    form.tipo === 'rg' ? validadeEfetiva({ tipo: 'rg', data_emissao: form.data_emissao }) : null;
  $: ordenados = [...documentos].sort((a, b) => {
    const pa = a.acompanhante_id ? 1 : 0;
    const pb = b.acompanhante_id ? 1 : 0;
    if (pa !== pb) return pa - pb;
    const nome = a.pessoa_nome.localeCompare(b.pessoa_nome, 'pt-BR');
    if (nome !== 0) return nome;
    return TIPOS_DOCUMENTO.indexOf(a.tipo) - TIPOS_DOCUMENTO.indexOf(b.tipo);
  });

  async function carregar() {
    if (!clienteId) return;
    const request = loadGuard.next();
    loading = true;
    errorMessage = null;
    try {
      const [docs, acomp] = await Promise.all([
        apiGet<{ items?: DocumentoCliente[] }>(
          `/api/v1/clientes/${clienteId}/documentos`,
          undefined,
          request.signal
        ),
        apiGet<{ items?: Array<{ id: string; nome_completo: string | null; ativo?: boolean }> }>(
          `/api/v1/clientes/${clienteId}/acompanhantes`,
          undefined,
          request.signal
        )
      ]);
      if (!loadGuard.isCurrent(request.seq)) return;
      documentos = Array.isArray(docs?.items) ? docs.items : [];
      acompanhantes = (Array.isArray(acomp?.items) ? acomp.items : []).map((a) => ({
        id: a.id,
        nome: String(a.nome_completo || '').trim() || 'Acompanhante'
      }));
    } catch (err) {
      if (isCanceledApiError(err)) return;
      if (!loadGuard.isCurrent(request.seq)) return;
      errorMessage = toUserMessage(err, 'Erro ao carregar documentos.');
    } finally {
      if (loadGuard.isCurrent(request.seq)) loading = false;
    }
  }

  function limparArquivo() {
    arquivoSelecionado = null;
    if (arquivoInput) arquivoInput.value = '';
  }

  function fecharFormulario() {
    selectedId = '';
    form = formVazio();
    formOpen = false;
    removerArquivo = false;
    limparArquivo();
  }

  function novoDocumento() {
    fecharFormulario();
    formOpen = true;
  }

  function editar(doc: DocumentoCliente) {
    if (!editable) return;
    selectedId = doc.id;
    form = {
      pessoa: doc.acompanhante_id || '',
      tipo: doc.tipo,
      numero: doc.numero || '',
      data_emissao: String(doc.data_emissao || '').slice(0, 10),
      data_validade: String(doc.data_validade || '').slice(0, 10)
    };
    removerArquivo = false;
    limparArquivo();
    formOpen = true;
  }

  function aoEscolherArquivo(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0] || null;
    if (file && file.size > DOCUMENTO_MAX_BYTES) {
      toast.error('Arquivo muito grande. Tamanho máximo: 10 MB.');
      limparArquivo();
      return;
    }
    arquivoSelecionado = file;
    if (file) removerArquivo = false;
  }

  async function salvar() {
    if (!form.tipo) {
      toast.error('Escolha o tipo do documento.');
      return;
    }
    if (form.tipo === 'rg' && !form.data_emissao) {
      toast.error('Informe a data de emissão do RG: o vencimento é contado a partir dela.');
      return;
    }
    const body = new FormData();
    body.set('tipo', form.tipo);
    body.set('numero', form.numero.trim());
    body.set('data_emissao', form.data_emissao);
    body.set('data_validade', form.tipo === 'rg' ? '' : form.data_validade);
    body.set('acompanhante_id', form.pessoa);
    if (arquivoSelecionado) body.set('arquivo', arquivoSelecionado);
    else if (removerArquivo) body.set('remover_arquivo', '1');

    saving = true;
    try {
      await apiFetch(
        selectedId
          ? `/api/v1/clientes/${clienteId}/documentos/${selectedId}`
          : `/api/v1/clientes/${clienteId}/documentos`,
        { method: selectedId ? 'PATCH' : 'POST', body, timeoutMs: 120_000 }
      );
      toast.success(selectedId ? 'Documento atualizado.' : 'Documento salvo.');
      fecharFormulario();
      await carregar();
      dispatch('change');
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao salvar documento.'));
    } finally {
      saving = false;
    }
  }

  async function excluir() {
    if (!selectedId) return;
    if (!(await confirmAction('Excluir este documento e a cópia anexada?'))) return;
    saving = true;
    try {
      await apiFetch(`/api/v1/clientes/${clienteId}/documentos/${selectedId}`, {
        method: 'DELETE'
      });
      toast.success('Documento excluído.');
      fecharFormulario();
      await carregar();
      dispatch('change');
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao excluir documento.'));
    } finally {
      saving = false;
    }
  }

  const STATUS_CLASSES: Record<StatusDocumento, string> = {
    vencido: 'bg-red-100 text-red-700',
    a_vencer: 'bg-amber-100 text-amber-800',
    valido: 'bg-green-100 text-green-700',
    sem_data: 'bg-slate-100 text-slate-600'
  };

  function rotuloStatus(doc: DocumentoCliente) {
    const situacao = situacaoDocumento(doc);
    if (situacao.status === 'vencido') return 'Vencido';
    if (situacao.status === 'a_vencer') {
      const dias = situacao.dias ?? 0;
      return dias === 0 ? 'Vence hoje' : `Vence em ${dias} dia${dias === 1 ? '' : 's'}`;
    }
    if (situacao.status === 'valido') return 'Válido';
    return doc.tipo === 'rg' ? 'Sem emissão' : 'Sem validade';
  }

  function tamanho(bytes: number | null) {
    if (!bytes) return '';
    return bytes >= 1024 * 1024
      ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
</script>

<Card {title} color="clientes">
  <svelte:fragment slot="actions">
    {#if editable}
      <Button
        type="button"
        variant="primary"
        color="clientes"
        on:click={novoDocumento}
        disabled={saving}
        ariaExpanded={formOpen && !selectedId}
        ariaControls="form-documento"
      >
        <Plus size={16} class="mr-2" />
        Novo documento
      </Button>
    {/if}
  </svelte:fragment>

  <div class="space-y-4">
    <p class="text-sm text-slate-500">{subtitle}</p>

    {#if errorMessage}
      <div
        role="alert"
        class="rounded-vtur-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {errorMessage}
      </div>
    {/if}

    <div class="rounded-vtur-xl overflow-x-auto border border-slate-200">
      <table class="table-mobile-cards w-full text-sm">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Pessoa</th>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Documento</th>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Número</th>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Emissão</th>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Validade</th>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Situação</th>
            <th class="px-4 py-3 text-left font-semibold text-slate-600">Cópia</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          {#if loading}
            <tr>
              <td colspan="7" class="px-4 py-8"><LoadingState compact={true} /></td>
            </tr>
          {:else if ordenados.length === 0}
            <tr>
              <td colspan="7" class="px-4 py-8 text-center text-slate-500">
                Nenhum documento cadastrado.
              </td>
            </tr>
          {:else}
            {#each ordenados as doc (doc.id)}
              <tr
                class="transition-colors hover:bg-slate-50"
                class:cursor-pointer={editable}
                class:bg-clientes-50={doc.id === selectedId}
                tabindex={editable ? 0 : undefined}
                title={editable ? 'Clique para editar' : undefined}
                on:click={() => editar(doc)}
                on:keydown={(event) => {
                  if (editable && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    editar(doc);
                  }
                }}
              >
                <td data-label="Pessoa" class="px-4 py-3">
                  <div class="font-medium text-slate-900">{doc.pessoa_nome}</div>
                  <div class="text-xs text-slate-500">
                    {doc.acompanhante_id ? 'Acompanhante' : 'Cliente'}
                  </div>
                </td>
                <td data-label="Documento" class="px-4 py-3 text-slate-700">
                  {TIPO_DOCUMENTO_LABEL[doc.tipo] || doc.tipo}
                </td>
                <td data-label="Número" class="px-4 py-3 text-slate-700">{doc.numero || '-'}</td>
                <td data-label="Emissão" class="px-4 py-3 text-slate-700">
                  {formatDate(doc.data_emissao)}
                </td>
                <td data-label="Validade" class="px-4 py-3 text-slate-700">
                  {formatDate(doc.data_validade)}
                </td>
                <td data-label="Situação" class="px-4 py-3">
                  <span
                    class={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      STATUS_CLASSES[situacaoDocumento(doc).status]
                    }`}
                  >
                    {rotuloStatus(doc)}
                  </span>
                </td>
                <td data-label="Cópia" class="px-4 py-3">
                  {#if doc.tem_arquivo}
                    <a
                      href={urlArquivoDocumento(clienteId, doc.id)}
                      target="_blank"
                      rel="noopener"
                      class="text-clientes-700 inline-flex items-center gap-1 font-medium hover:underline"
                      on:click|stopPropagation
                    >
                      <Paperclip size={14} />
                      Ver
                    </a>
                  {:else}
                    <span class="text-slate-400">—</span>
                  {/if}
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>

    {#if editable && formOpen}
      <div id="form-documento" class="rounded-vtur-xl border border-slate-200 bg-white p-5">
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 class="text-base font-semibold text-slate-900">
              {selectedId ? 'Editar documento' : 'Novo documento'}
            </h3>
            <p class="text-sm text-slate-500">
              Passaporte avisa {AVISO_MESES.passaporte} meses antes de vencer; RG, 1 mês antes de completar
              10 anos da emissão; CNH e CIN, 1 mês antes da validade.
            </p>
          </div>
          {#if selectedId}
            <Button type="button" variant="danger" on:click={excluir} disabled={saving}>
              <Trash2 size={16} class="mr-2" />
              Excluir
            </Button>
          {/if}
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <FieldSelect
            id="doc-pessoa"
            label="De quem é"
            bind:value={form.pessoa}
            options={pessoaOptions}
            placeholder={null}
          />
          <FieldSelect
            id="doc-tipo"
            label="Tipo"
            bind:value={form.tipo}
            options={tipoOptions}
            placeholder="Selecione"
            required
          />
          <FieldInput
            id="doc-numero"
            label="Número"
            bind:value={form.numero}
            maxlength={40}
            placeholder="Número do documento"
          />
          <FieldInput
            id="doc-emissao"
            label="Data de emissão"
            type="date"
            bind:value={form.data_emissao}
            icon={Calendar}
            required={form.tipo === 'rg'}
          />
          {#if form.tipo === 'rg'}
            <div>
              <p class="mb-1 block text-sm font-medium text-slate-700">Vencimento</p>
              <p
                class="rounded-vtur-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              >
                {validadeRg
                  ? `${formatISODateBR(validadeRg)} (10 anos da emissão)`
                  : 'Informe a data de emissão'}
              </p>
            </div>
          {:else}
            <FieldInput
              id="doc-validade"
              label="Data de validade"
              type="date"
              bind:value={form.data_validade}
              min={form.data_emissao || null}
              icon={Calendar}
            />
          {/if}

          <div class="md:col-span-2 lg:col-span-3">
            <label for="doc-arquivo" class="mb-1 block text-sm font-medium text-slate-700">
              Cópia do documento (PDF, JPG, PNG ou WebP, até 10 MB)
            </label>
            {#if documentoAtual?.tem_arquivo && !arquivoSelecionado && !removerArquivo}
              <div
                class="rounded-vtur-lg mb-2 flex flex-wrap items-center gap-3 border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <FileText size={16} class="text-slate-500" />
                <a
                  href={urlArquivoDocumento(clienteId, documentoAtual.id)}
                  target="_blank"
                  rel="noopener"
                  class="text-clientes-700 font-medium hover:underline"
                >
                  {documentoAtual.arquivo_nome || 'Arquivo anexado'}
                </a>
                <span class="text-slate-500">{tamanho(documentoAtual.arquivo_bytes)}</span>
                <button
                  type="button"
                  class="ml-auto text-sm text-red-600 hover:underline"
                  on:click={() => (removerArquivo = true)}
                >
                  Remover cópia
                </button>
              </div>
            {:else if removerArquivo}
              <p class="mb-2 text-sm text-amber-700">
                A cópia atual será removida ao salvar.
                <button type="button" class="underline" on:click={() => (removerArquivo = false)}>
                  Desfazer
                </button>
              </p>
            {/if}
            <input
              id="doc-arquivo"
              bind:this={arquivoInput}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
              class="file:rounded-vtur-lg file:bg-clientes-50 file:text-clientes-700 block w-full text-sm text-slate-700 file:mr-3 file:border-0 file:px-3 file:py-2 file:font-medium"
              on:change={aoEscolherArquivo}
            />
            {#if documentoAtual?.tem_arquivo && arquivoSelecionado}
              <p class="mt-1 text-xs text-slate-500">O arquivo novo substitui a cópia atual.</p>
            {/if}
          </div>
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" on:click={fecharFormulario} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="primary"
            color="clientes"
            on:click={salvar}
            loading={saving}
          >
            <Save size={16} class="mr-2" />
            {selectedId ? 'Salvar alterações' : 'Salvar documento'}
          </Button>
        </div>
      </div>
    {/if}
  </div>
</Card>
