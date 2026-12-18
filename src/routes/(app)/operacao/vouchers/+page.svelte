<script lang="ts">
  import { onMount } from 'svelte';
  import type { ComponentType } from 'svelte';
  import { confirmAction } from '$lib/stores/confirm';
  import { goto } from '$app/navigation';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import DataTable from '$lib/components/ui/DataTable.svelte';
  import Dialog from '$lib/components/ui/Dialog.svelte';
  import { Plus, Ticket, FileText, ImagePlus, Hotel, Globe, TicketsPlane } from '$lib/icons';
  import { toast } from '$lib/stores/ui';
  import { permissoes } from '$lib/stores/permissoes';
  import { toUserMessage } from '$lib/utils/errors';
  import { formatDate } from '$lib/utils/formatters';
  import type {
    VoucherRecord,
    VoucherAssetRecord,
    VoucherProvider,
    VoucherLogoEsquerdo
  } from '$lib/vouchers/types';
  import { apiDelete, apiFetch, apiGet, apiPost, isCanceledApiError } from '$lib/services/api';
  import { escapeHtml } from '$lib/utils/html';
  import { createLoadGuard } from '$lib/utils/loadGuard';
  import {
    CONFIG_SERVICOS,
    ROTULO_TIPO_VOUCHER,
    TIPOS_VOUCHER,
    isTipoServico,
    rotuloVoucher,
    tipoDoVoucher
  } from '$lib/vouchers/servicos';

  let vouchers: VoucherRecord[] = [];
  let assets: VoucherAssetRecord[] = [];
  let logoEsquerdo: VoucherLogoEsquerdo = 'vtur';
  let loading = true;
  let showPreview = false;
  let previewVoucher: VoucherRecord | null = null;
  let deleteConfirmVoucher: VoucherRecord | null = null;
  let showDeleteDialog = false;
  let VoucherPreviewModal: ComponentType | null = null;
  let loadingPreviewModal = false;
  let duplicating = false;
  const dataGuard = createLoadGuard();
  const previewGuard = createLoadGuard();

  $: showDeleteDialog = !!deleteConfirmVoucher;
  $: voucherStats = vouchers.reduce(
    (acc, voucher) => {
      const tipo = tipoDoVoucher(voucher.provider);
      acc.total += 1;
      if (tipo === 'circuito') acc.circuitos += 1;
      else if (tipo === 'hotel') acc.hoteis += 1;
      else acc.servicos += 1;
      if (voucher.ativo) acc.ativos += 1;
      return acc;
    },
    { total: 0, circuitos: 0, hoteis: 0, servicos: 0, ativos: 0 }
  );

  // Passagem Aérea tem lista própria; o filtro cobre os tipos guardados aqui.
  const filtrosTipo = [
    {
      key: 'tipo',
      label: 'Tipo',
      type: 'select' as const,
      options: TIPOS_VOUCHER.filter((t) => t !== 'passagem').map((t) => ({
        value: t,
        label: ROTULO_TIPO_VOUCHER[t]
      }))
    }
  ];

  // Primeiro passageiro + quantos mais ("Maria Silva +2"); é o que o consultor procura primeiro.
  function resumoPassageiros(texto: string | null | undefined) {
    const nomes = String(texto || '')
      .split(/\r?\n|;/)
      .map((n) => n.trim())
      .filter(Boolean);
    if (!nomes.length) return '-';
    return nomes.length > 1 ? `${nomes[0]} +${nomes.length - 1}` : nomes[0];
  }

  // Mesmo código do fornecedor em mais de um voucher: pode ser duplicidade.
  $: codigosRepetidos = (() => {
    const contagem = new Map<string, number>();
    for (const v of vouchers) {
      const codigo = String(v.codigo_fornecedor || '')
        .trim()
        .toUpperCase();
      if (codigo) contagem.set(codigo, (contagem.get(codigo) || 0) + 1);
    }
    return new Map([...contagem].filter(([, total]) => total > 1));
  })();
  $: linhasVouchers = vouchers.map((v) => ({
    ...v,
    tipo: tipoDoVoucher(v.provider),
    passageiros_resumo: resumoPassageiros(v.passageiros)
  }));

  $: columns = [
    { key: 'nome', label: 'Nome', sortable: true },
    { key: 'passageiros_resumo', label: 'Passageiros', sortable: true },
    {
      key: 'provider',
      label: 'Tipo',
      sortable: true,
      width: '150px',
      formatter: (v: string) => {
        // Circuitos mostram a operadora; os demais, o tipo do serviço.
        const colors: Record<VoucherProvider, string> = {
          special_tours: 'bg-blue-100 text-blue-700',
          europamundo: 'bg-orange-100 text-orange-700',
          sato_tours: 'bg-emerald-100 text-emerald-700'
        };
        const cor = isTipoServico(v)
          ? CONFIG_SERVICOS[v].selo
          : colors[v as VoucherProvider] || 'bg-slate-100 text-slate-700';
        return `<span class="inline-flex px-2 py-1 text-xs font-medium rounded-full ${cor}">${escapeHtml(rotuloVoucher(v))}</span>`;
      }
    },
    {
      key: 'codigo_fornecedor',
      label: 'Código',
      sortable: true,
      width: '150px',
      formatter: (v: string | null) => {
        const codigo = String(v || '').trim();
        if (!codigo) return '-';
        const repetidos = codigosRepetidos.get(codigo.toUpperCase());
        return repetidos
          ? `${escapeHtml(codigo)} <span class="ml-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800" title="${repetidos} vouchers com este código. Confira se não é duplicidade.">${repetidos}×</span>`
          : escapeHtml(codigo);
      }
    },
    {
      key: 'data_inicio',
      label: 'Data Início',
      sortable: true,
      width: '120px',
      formatter: (v: string) => formatDate(v)
    },
    {
      key: 'data_fim',
      label: 'Data Fim',
      sortable: true,
      width: '120px',
      formatter: (v: string) => formatDate(v)
    },
    {
      key: 'ativo',
      label: 'Status',
      sortable: true,
      width: '100px',
      formatter: (v: boolean) =>
        v
          ? '<span class="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">Ativo</span>'
          : '<span class="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-600">Inativo</span>'
    }
  ];

  onMount(async () => {
    await loadData();
  });

  async function loadData() {
    const request = dataGuard.next();
    loading = true;
    try {
      const vouchersData = await apiGet<{ items?: VoucherRecord[] }>(
        '/api/v1/vouchers',
        undefined,
        request.signal
      );
      if (!dataGuard.isCurrent(request.seq)) return;
      vouchers = vouchersData.items || [];
    } catch (err) {
      if (isCanceledApiError(err)) return;
      toast.error(toUserMessage(err, 'Erro ao carregar vouchers'));
    } finally {
      if (dataGuard.isCurrent(request.seq)) loading = false;
    }
  }

  async function loadPreviewDependencies() {
    const request = previewGuard.next();
    loadingPreviewModal = true;
    try {
      if (!VoucherPreviewModal) {
        VoucherPreviewModal = (await import('$lib/components/modais/VoucherPreviewModal.svelte'))
          .default;
        if (!previewGuard.isCurrent(request.seq)) return false;
      }
      const assetsData = await apiFetch<{
        items?: VoucherAssetRecord[];
        logo_esquerdo: VoucherLogoEsquerdo;
      }>('/api/v1/voucher-assets', { signal: request.signal, noCache: true });
      if (!previewGuard.isCurrent(request.seq)) return false;
      assets = assetsData.items || [];
      logoEsquerdo = assetsData.logo_esquerdo;
      return previewGuard.isCurrent(request.seq);
    } catch (err) {
      if (isCanceledApiError(err)) return false;
      throw err;
    } finally {
      if (previewGuard.isCurrent(request.seq)) loadingPreviewModal = false;
    }
  }

  async function handleRowClick(row: VoucherRecord) {
    // Hotel, trem, passeios, ingressos e seguro abrem o comprovante (como Passagem).
    if (isTipoServico(row.provider)) {
      await goto(`/operacao/vouchers/servico/comprovante?id=${encodeURIComponent(row.id)}`);
      return;
    }
    previewVoucher = row;
    try {
      if (await loadPreviewDependencies()) {
        showPreview = true;
      }
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao carregar prévia do voucher.'));
    }
  }

  function handleNew() {
    goto('/operacao/vouchers/novo');
  }

  function handleEditFromPreview(event: CustomEvent) {
    showPreview = false;
    if (event.detail?.id) {
      goto(`/operacao/vouchers/${event.detail.id}`);
    }
  }

  function handleDeleteFromPreview(event: CustomEvent) {
    const row = event.detail as VoucherRecord | null;
    if (!row) return;
    deleteConfirmVoucher = row;
  }

  async function handleDelete() {
    if (!deleteConfirmVoucher) return;

    try {
      await apiDelete(`/api/v1/vouchers/${deleteConfirmVoucher.id}`);
      toast.success('Voucher excluído!');
      if (previewVoucher?.id === deleteConfirmVoucher.id) {
        showPreview = false;
        previewVoucher = null;
      }
      deleteConfirmVoucher = null;
      await loadData();
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao excluir voucher'));
    }
  }

  function buildDuplicateName(baseName: string): string {
    const normalized = baseName.trim() || 'Voucher';
    return /\(c[oó]pia\)$/i.test(normalized) ? normalized : `${normalized} (Cópia)`;
  }

  function handleDuplicateFromPreview(event: CustomEvent) {
    const row = event.detail as VoucherRecord | null;
    if (!row) return;
    duplicateVoucher(row);
  }

  async function duplicateVoucher(row: VoucherRecord) {
    if (duplicating) return;

    if (!(await confirmAction(`Deseja duplicar o voucher "${row.nome}"?`))) {
      return;
    }

    duplicating = true;
    try {
      const { item } = await apiGet<{ item: VoucherRecord }>(`/api/v1/vouchers/${row.id}`);
      if (!item) throw new Error('Voucher não encontrado.');

      const payload = {
        provider: item.provider,
        nome: buildDuplicateName(item.nome),
        codigo_sistema: item.codigo_sistema || null,
        codigo_fornecedor: item.codigo_fornecedor || null,
        reserva_online: item.reserva_online || null,
        passageiros: item.passageiros || null,
        tipo_acomodacao: item.tipo_acomodacao || null,
        operador: item.operador || null,
        resumo: item.resumo || null,
        data_inicio: item.data_inicio || null,
        data_fim: item.data_fim || null,
        ativo: true,
        status: 'rascunho' as const,
        extra_data: item.extra_data || {},
        dias: (item.voucher_dias || []).map((dia, index) => ({
          dia_numero: dia.dia_numero || index + 1,
          titulo: dia.titulo || null,
          descricao: dia.descricao || '',
          data_referencia: dia.data_referencia || null,
          cidade: dia.cidade || null,
          ordem: index
        })),
        hoteis: (item.voucher_hoteis || []).map((hotel, index) => ({
          cidade: hotel.cidade || '',
          hotel: hotel.hotel || '',
          endereco: hotel.endereco || null,
          data_inicio: hotel.data_inicio || null,
          data_fim: hotel.data_fim || null,
          noites: hotel.noites ?? null,
          telefone: hotel.telefone || null,
          contato: hotel.contato || null,
          status: hotel.status || null,
          observacao: hotel.observacao || null,
          ordem: index
        }))
      };

      const response = await apiPost<{ item?: { id?: string } }>('/api/v1/vouchers', payload);
      const newId = response?.item?.id;
      if (!newId) throw new Error('Não foi possível obter o ID do voucher duplicado.');

      toast.success('Voucher duplicado com sucesso!');
      showPreview = false;
      previewVoucher = null;
      await goto(`/operacao/vouchers/${newId}`);
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao duplicar voucher'));
    } finally {
      duplicating = false;
    }
  }
</script>

<svelte:head>
  <title>Vouchers | VTUR</title>
</svelte:head>

<PageHeader
  title="Vouchers"
  subtitle="Hotel, circuito, passagem aérea, trem, passeios, ingressos e seguro viagem"
  color="clientes"
  breadcrumbs={[{ label: 'Vouchers' }]}
  actions={[
    ...($permissoes.ready &&
    !$permissoes.isSystemAdmin &&
    (permissoes.can('Parametros', 'view') || permissoes.can('Vouchers', 'view'))
      ? [
          {
            label: 'Parâmetros de Vouchers',
            href: '/parametros/vouchers',
            variant: 'outline' as const,
            icon: ImagePlus
          }
        ]
      : []),
    {
      label: 'Passagens aéreas',
      href: '/operacao/passagens',
      variant: 'outline' as const,
      icon: TicketsPlane
    },
    { label: 'Novo Voucher', onClick: handleNew, variant: 'primary', icon: Plus }
  ]}
/>

<!-- Resumo -->
<div class="vtur-kpi-grid vtur-kpi-grid-5 mb-6">
  {#each [{ titulo: 'Total', valor: voucherStats.total, icone: Ticket, cor: 'bg-teal-50 text-teal-500' }, { titulo: 'Circuitos', valor: voucherStats.circuitos, icone: Globe, cor: 'bg-blue-50 text-blue-500' }, { titulo: 'Hotéis', valor: voucherStats.hoteis, icone: Hotel, cor: 'bg-sky-50 text-sky-500' }, { titulo: 'Outros serviços', valor: voucherStats.servicos, icone: Ticket, cor: 'bg-amber-50 text-amber-500' }, { titulo: 'Ativos', valor: voucherStats.ativos, icone: FileText, cor: 'bg-green-50 text-green-500' }] as kpi (kpi.titulo)}
    <div class="vtur-kpi-card">
      <div class={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.cor}`}>
        <svelte:component this={kpi.icone} size={20} />
      </div>
      <div>
        <p class="text-sm font-medium text-slate-500">{kpi.titulo}</p>
        <p class="text-2xl font-bold text-slate-900">{kpi.valor}</p>
      </div>
    </div>
  {/each}
</div>

<!-- Tabela -->
<DataTable
  {columns}
  data={linhasVouchers}
  color="clientes"
  {loading}
  title="Lista de Vouchers"
  searchable={true}
  extraSearchKeys={['codigo_sistema', 'passageiros', 'operador', 'resumo']}
  filters={filtrosTipo}
  filterable={true}
  onRowClick={handleRowClick}
  emptyMessage="Nenhum voucher encontrado"
/>

<!-- Preview Modal -->
{#if VoucherPreviewModal && showPreview}
  <svelte:component
    this={VoucherPreviewModal}
    bind:open={showPreview}
    voucher={previewVoucher}
    {assets}
    {logoEsquerdo}
    on:edit={handleEditFromPreview}
    on:delete={handleDeleteFromPreview}
    on:duplicate={handleDuplicateFromPreview}
  />
{/if}

<!-- Delete Confirmation -->
<Dialog
  bind:open={showDeleteDialog}
  title="Confirmar Exclusão"
  color="financeiro"
  showConfirm={true}
  confirmText="Excluir"
  cancelText="Cancelar"
  confirmVariant="danger"
  onConfirm={handleDelete}
  onCancel={() => (deleteConfirmVoucher = null)}
>
  <p class="text-slate-600">
    Tem certeza que deseja excluir o voucher <strong>{deleteConfirmVoucher?.nome}</strong>? Esta
    ação não pode ser desfeita.
  </p>
</Dialog>
