<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { onDestroy, onMount } from 'svelte';
  import { PageHeader, Button, LoadingState } from '$lib/components/ui';
  import { vendasGeograficasAtivas } from '$lib/config/destinosGeograficos';
  import { criarEstadoCidadeGeografica } from '$lib/features/vendas/cidadeGeograficaEstado';
  import EtapaDadosVenda from './_components/EtapaDadosVenda.svelte';
  import EtapaRecibos from './_components/EtapaRecibos.svelte';
  import EtapaPagamentos from './_components/EtapaPagamentos.svelte';
  import type { Cliente, Option, ReciboForm, VendaForm } from './_components/tipos';
  import { toast } from '$lib/stores/ui';
  import { toUserMessage } from '$lib/utils/errors';
  import { todayISODateLocal } from '$lib/date';
  import {
    adicionarParcela,
    createPagamento,
    filtrarProdutosPorTipo,
    filtrarProdutosPorTipoCidade,
    gerarParcelas,
    getSelectValue,
    getValeViagemProdutoVirtual as getValeViagemProdutoVirtualBase,
    isProdutoCompativelCidade as isProdutoCompativelCidadeBase,
    isValeViagemProduto,
    isValeViagemTipo as isValeViagemTipoBase,
    mergeCidadesById,
    mergeClientesById,
    parseMoney,
    produtoMatchesTipo as produtoMatchesTipoBase,
    removerParcela,
    valoresDaCalculadora
  } from '$lib/features/vendas/form';
  import { apiGet, apiPost, isCanceledApiError } from '$lib/services/api';

  type CurrentUserPayload = {
    id: string;
    can_assign_vendedor?: boolean;
    company_id?: string | null;
  };

  let currentUser: CurrentUserPayload | null = null;
  $: canAssignVendedor = currentUser?.can_assign_vendedor ?? false;

  type CadastroBasePayload = {
    user?: CurrentUserPayload | null;
    vendedoresEquipe?: Option[];
    clientes?: Cliente[];
    cidades?: Option[];
    produtos?: Option[];
    tipos?: Option[];
    tiposPacote?: Option[];
    formasPagamento?: Option[];
    empresas?: Option[];
  };

  type OrcamentoResumoVenda = {
    codigo?: string | null;
    client_id?: string | null;
    cliente?: {
      nome?: string | null;
      email?: string | null;
      telefone?: string | null;
    } | null;
    notes?: string | null;
    observacoes?: string | null;
  };

  type CalculadoraResultado = {
    valorFinal?: string | number | null;
    valorBruto?: string | number | null;
    descontoValor?: string | number | null;
    taxas?: string | number | null;
  };

  const today = todayISODateLocal();

  let loading = true;
  let saving = false;
  let currentStep = 0;
  let ensuringCidadeId = '';
  let errors: Record<string, string> = {};
  let lastDestinoCidadeId = '';
  let estadoCidadeVenda = criarEstadoCidadeGeografica();

  let clientes: Cliente[] = [];
  let cidades: Option[] = [];
  let produtos: Option[] = [];
  let tipos: Option[] = [];
  let tiposPacote: Option[] = [];
  let formasPagamento: Option[] = [];
  let vendedoresEquipe: Option[] = [];
  let empresas: Option[] = [];
  let empresaId = '';
  let lastValeViagemBaseSignature = '';
  let loadController: AbortController | null = null;
  let lookupController: AbortController | null = null;
  let loadSeq = 0;
  let lookupSeq = 0;
  let destroyed = false;
  $: canSelectEmpresa = empresas.length > 1;
  $: vendedoresEmpresa = empresaId
    ? vendedoresEquipe.filter(
        (vendedorEquipe) => !vendedorEquipe.company_id || vendedorEquipe.company_id === empresaId
      )
    : vendedoresEquipe;

  let venda: VendaForm = {
    vendedor_id: '',
    cliente_id: '',
    destino_id: '',
    destino_cidade_id: '',
    data_lancamento: today,
    data_venda: today,
    data_embarque: '',
    data_final: '',
    desconto_comercial_aplicado: false,
    desconto_comercial_valor: '',
    valor_total: '',
    valor_total_bruto: '',
    valor_total_pago: '',
    valor_taxas: '',
    valor_nao_comissionado: '',
    status: 'pendente',
    cancelada: false,
    notas: ''
  };

  let recibos = [createRecibo(true)];
  let pagamentos = [createPagamento()];
  const vendaStatusOptions = [
    { value: 'pendente', label: 'Pendente' },
    { value: 'confirmada', label: 'Confirmada' },
    { value: 'concluida', label: 'Concluída' },
    { value: 'cancelada', label: 'Cancelada' }
  ];

  function createRecibo(principal = false): ReciboForm {
    return {
      principal,
      estadoCidade: criarEstadoCidadeGeografica(),
      usar_cidade_padrao: true,
      destino_cidade_id: '',
      tipo_produto_id: '',
      produto_id: '',
      produto_resolvido_id: '',
      numero_recibo: '',
      numero_reserva: '',
      tipo_pacote: '',
      valor_total: '',
      valor_taxas: '0',
      valor_du: '0',
      valor_rav: '0',
      data_inicio: '',
      data_fim: '',
      contrato_url: '',
      contrato_path: '',
      vale_viagem_compacto: false
    };
  }

  function isValeViagemTipo(tipoId: string) {
    return isValeViagemTipoBase(tipos, tipoId);
  }

  function getValeViagemProdutoVirtual(tipoId: string): Option | null {
    return getValeViagemProdutoVirtualBase(tipos, tipoId);
  }

  function getProdutoRealId(recibo: (typeof recibos)[number]) {
    const produtoId = String(recibo.produto_id || '').trim();
    const tipoId = String(recibo.tipo_produto_id || '').trim();
    if (isValeViagemTipo(tipoId) && produtoId === tipoId) {
      return String(recibo.produto_resolvido_id || '').trim();
    }
    return String(recibo.produto_resolvido_id || produtoId).trim();
  }

  function isValeViagemRecibo(recibo: (typeof recibos)[number]) {
    return isValeViagemTipo(String(recibo.tipo_produto_id || ''));
  }

  function isValeViagemLinhaCompacta(recibo: (typeof recibos)[number]) {
    return recibo.vale_viagem_compacto === true && isValeViagemRecibo(recibo);
  }

  function getValeViagemBaseRecibo() {
    return (
      recibos.find((item) => isValeViagemRecibo(item) && item.vale_viagem_compacto !== true) || null
    );
  }

  function getValeViagemCamposHerdados(base: (typeof recibos)[number]) {
    return {
      usar_cidade_padrao: base.usar_cidade_padrao,
      destino_cidade_id: base.destino_cidade_id,
      tipo_produto_id: base.tipo_produto_id,
      produto_id: base.produto_id,
      produto_resolvido_id: base.produto_resolvido_id,
      numero_reserva: base.numero_reserva,
      tipo_pacote: base.tipo_pacote,
      valor_taxas: base.valor_taxas,
      valor_du: base.valor_du,
      valor_rav: base.valor_rav,
      data_inicio: base.data_inicio,
      data_fim: base.data_fim,
      contrato_url: base.contrato_url,
      contrato_path: base.contrato_path
    };
  }

  function createValeViagemCompacto(base: (typeof recibos)[number]) {
    return {
      ...createRecibo(false),
      ...getValeViagemCamposHerdados(base),
      numero_recibo: '',
      valor_total: '',
      vale_viagem_compacto: true
    };
  }

  function syncValeViagemCompactos() {
    const base = getValeViagemBaseRecibo();
    if (!base) return;
    const camposHerdados = getValeViagemCamposHerdados(base);
    let changed = false;
    const nextRecibos = recibos.map((item) => {
      if (!isValeViagemLinhaCompacta(item)) return item;
      changed = true;
      return {
        ...item,
        ...camposHerdados,
        numero_recibo: item.numero_recibo,
        valor_total: item.valor_total,
        principal: item.principal,
        vale_viagem_compacto: true
      };
    });
    if (changed) recibos = nextRecibos;
  }

  function getValeViagemBaseSignature() {
    const base = getValeViagemBaseRecibo();
    if (!base) return '';
    return JSON.stringify(getValeViagemCamposHerdados(base));
  }

  function produtoMatchesTipo(item: Option, tipoId: string) {
    return produtoMatchesTipoBase(tipos, item, tipoId);
  }

  function ensurePrincipalRecibo() {
    if (recibos.length === 0) return;
    if (recibos.some((item) => item.principal)) return;
    recibos = recibos.map((item, index) => ({ ...item, principal: index === 0 }));
  }

  onMount(async () => {
    loadController?.abort();
    const controller = new AbortController();
    loadController = controller;
    const seq = ++loadSeq;
    loading = true;
    try {
      const data = await apiGet<CadastroBasePayload>(
        '/api/v1/vendas/cadastro-base',
        undefined,
        controller.signal
      );
      if (seq !== loadSeq || destroyed) return;
      currentUser = data.user ?? null;
      vendedoresEquipe = data.vendedoresEquipe || [];
      clientes = data.clientes || [];
      cidades = data.cidades || [];
      produtos = data.produtos || [];
      tipos = data.tipos || [];
      tiposPacote = (data.tiposPacote || []).filter((item: Option) => item.ativo !== false);
      formasPagamento = data.formasPagamento || [];
      empresas = data.empresas || [];
      empresaId = data.user?.company_id || empresas[0]?.id || '';
      venda.vendedor_id = data.user?.can_assign_vendedor
        ? getDefaultVendedorIdForEmpresa(empresaId) || data.user?.id || ''
        : data.user?.id || '';
    } catch (err) {
      if (isCanceledApiError(err)) return;
      toast.error(toUserMessage(err, 'Erro ao carregar base do cadastro de vendas.'));
      goto('/vendas');
    }

    const orcamentoId = $page.url.searchParams.get('orcamento');
    if (orcamentoId) {
      await carregarOrcamento(orcamentoId, controller.signal, seq);
    }

    if (seq === loadSeq && !destroyed) loading = false;
  });

  async function carregarOrcamento(orcamentoId: string, signal?: AbortSignal, seq = loadSeq) {
    try {
      const orcamento = await apiGet<OrcamentoResumoVenda>(
        `/api/v1/orcamentos/${orcamentoId}/resumo-venda`,
        undefined,
        signal
      );
      if (seq !== loadSeq || destroyed) return;

      if (orcamento.client_id) {
        venda.cliente_id = orcamento.client_id;
        const clienteExistente = clientes.find((c) => c.id === orcamento.client_id);
        if (!clienteExistente && orcamento.cliente) {
          mergeClientes([
            {
              id: orcamento.client_id,
              nome: orcamento.cliente.nome || '',
              email: orcamento.cliente.email || null,
              telefone: orcamento.cliente.telefone || null
            }
          ]);
        }
      }

      if (orcamento.notes || orcamento.observacoes) {
        venda.notas = `Orçamento ${orcamento.codigo}:\n${orcamento.notes || orcamento.observacoes}`;
      }

      toast.success(`Dados do orçamento ${orcamento.codigo} carregados!`);
    } catch (err) {
      if (isCanceledApiError(err)) return;
      toast.warning(toUserMessage(err, 'Não foi possível carregar os dados do orçamento.'));
    }
  }

  onDestroy(() => {
    destroyed = true;
    loadSeq += 1;
    lookupSeq += 1;
    loadController?.abort();
    lookupController?.abort();
  });

  function addRecibo() {
    const valeViagemBase = getValeViagemBaseRecibo();
    recibos = [
      ...recibos,
      valeViagemBase ? createValeViagemCompacto(valeViagemBase) : createRecibo(false)
    ];
    ensurePrincipalRecibo();
  }

  function getDefaultVendedorIdForEmpresa(companyId: string) {
    const vendedores = companyId
      ? vendedoresEquipe.filter(
          (vendedorEquipe) => !vendedorEquipe.company_id || vendedorEquipe.company_id === companyId
        )
      : vendedoresEquipe;
    return vendedores[0]?.id || '';
  }

  function handleEmpresaChange() {
    if (!canAssignVendedor) return;
    const vendedorAtual = vendedoresEquipe.find(
      (vendedorEquipe) => vendedorEquipe.id === venda.vendedor_id
    );
    if (vendedorAtual && (!vendedorAtual.company_id || vendedorAtual.company_id === empresaId))
      return;
    venda.vendedor_id = getDefaultVendedorIdForEmpresa(empresaId);
  }

  function removeRecibo(index: number) {
    if (recibos.length === 1) return;
    recibos = recibos.filter((_, itemIndex) => itemIndex !== index);
    ensurePrincipalRecibo();
  }

  function markReciboPrincipal(index: number) {
    recibos = recibos.map((item, itemIndex) => ({ ...item, principal: itemIndex === index }));
  }

  function getProdutosByTipo(tipoId: string) {
    return filtrarProdutosPorTipo(produtos, tipos, tipoId, venda.destino_cidade_id);
  }

  function getCidadeById(cidadeId: string) {
    return cidades.find((item) => String(item.id) === String(cidadeId)) || null;
  }

  function getReciboCidadeId(recibo: (typeof recibos)[number]) {
    return recibo.usar_cidade_padrao
      ? venda.destino_cidade_id
      : String(recibo.destino_cidade_id || '');
  }

  function isProdutoCompativelCidade(produto: Option, cidadeId = venda.destino_cidade_id) {
    return isProdutoCompativelCidadeBase(produto, cidadeId);
  }

  function getProdutosByTipoCidade(tipoId: string, cidadeId: string): Option[] {
    return filtrarProdutosPorTipoCidade(produtos, tipos, tipoId, cidadeId);
  }

  function syncReciboTipoProduto(index: number, event?: Event) {
    const recibo = recibos[index];
    if (!recibo) return;
    if (event) {
      recibo.tipo_produto_id = getSelectValue(event);
    }
    if (!isValeViagemTipo(recibo.tipo_produto_id)) {
      const produtoAtual = produtos.find((item) => String(item.id) === String(recibo.produto_id));
      if (
        recibo.produto_id &&
        (!produtoAtual || !produtoMatchesTipo(produtoAtual, recibo.tipo_produto_id))
      ) {
        recibo.produto_id = '';
        recibo.produto_resolvido_id = '';
        recibos = recibos;
      }
      return;
    }
    const produtosDisponiveis = getProdutosByTipoCidade(
      recibo.tipo_produto_id,
      getReciboCidadeId(recibo)
    );
    const valeViagem = produtosDisponiveis.find((item) => isValeViagemProduto(item)) || null;
    if (!valeViagem?.id) return;
    recibo.produto_id = String(valeViagem.id);
    recibo.produto_resolvido_id = produtos.some((item) => String(item.id) === String(valeViagem.id))
      ? String(valeViagem.id)
      : '';
    recibos = recibos;
  }

  function getProdutosOptionsRecibo(recibo: (typeof recibos)[number]) {
    const filtered = getProdutosByTipoCidade(recibo.tipo_produto_id, getReciboCidadeId(recibo));
    if (!isValeViagemTipo(recibo.tipo_produto_id)) return filtered;
    const valeViagem =
      filtered.find((item) => isValeViagemProduto(item)) ||
      getValeViagemProdutoVirtual(recibo.tipo_produto_id);
    if (!valeViagem) return filtered;
    const withoutDuplicates = filtered.filter(
      (item) => String(item.id) !== String(valeViagem.id) && !isValeViagemProduto(item)
    );
    return [valeViagem, ...withoutDuplicates];
  }

  function syncReciboCidade(index: number, cidadeId: string) {
    const recibo = recibos[index];
    recibo.destino_cidade_id = cidadeId;
    if (recibo.produto_id) {
      const produto = produtos.find((item) => String(item.id) === String(recibo.produto_id));
      if (produto && !isProdutoCompativelCidade(produto, getReciboCidadeId(recibo))) {
        recibo.produto_id = '';
        recibo.produto_resolvido_id = '';
      }
    }
    recibos = recibos;
  }

  function toggleReciboCidadePadrao(index: number, checked: boolean) {
    const recibo = recibos[index];
    recibo.usar_cidade_padrao = checked;
    if (checked && vendasGeograficasAtivas) recibo.estadoCidade = criarEstadoCidadeGeografica();
    if (!checked && !recibo.destino_cidade_id) {
      recibo.destino_cidade_id = venda.destino_cidade_id || '';
    }
    syncReciboCidade(index, String(recibo.destino_cidade_id || ''));
  }

  function updateReciboProduto(index: number, event?: Event) {
    const recibo = recibos[index];
    if (event) {
      recibo.produto_id = getSelectValue(event);
    }
    if (
      isValeViagemTipo(recibo.tipo_produto_id) &&
      String(recibo.produto_id) === String(recibo.tipo_produto_id)
    ) {
      recibo.produto_resolvido_id = '';
      recibos = recibos;
      return;
    }
    recibo.produto_resolvido_id = recibo.produto_id;
    recibos = recibos;
  }

  function addPagamento() {
    pagamentos = [...pagamentos, createPagamento()];
  }

  function removePagamento(index: number) {
    if (pagamentos.length === 1) return;
    pagamentos = pagamentos.filter((_, itemIndex) => itemIndex !== index);
  }

  function syncFormaNome(index: number) {
    const forma = formasPagamento.find((item) => item.id === pagamentos[index].forma_pagamento_id);
    pagamentos[index].forma_nome = String(forma?.nome || '');
    pagamentos[index].paga_comissao = forma?.paga_comissao ?? true;
    pagamentos = pagamentos;
  }

  function rebuildParcelas(index: number) {
    const pagamento = pagamentos[index];
    const { parcelas, parcelas_valor } = gerarParcelas(pagamento);
    pagamento.parcelas = parcelas;
    pagamento.parcelas_valor = parcelas_valor;
    pagamentos = pagamentos;
  }

  function addParcela(index: number) {
    const pagamento = pagamentos[index];
    const { parcelas, parcelas_qtd } = adicionarParcela(pagamento.parcelas);
    pagamento.parcelas = parcelas;
    pagamento.parcelas_qtd = parcelas_qtd;
    pagamentos = pagamentos;
  }

  function removeParcela(index: number, parcelaIndex: number) {
    const pagamento = pagamentos[index];
    const { parcelas, parcelas_qtd } = removerParcela(pagamento.parcelas, parcelaIndex);
    pagamento.parcelas = parcelas;
    pagamento.parcelas_qtd = parcelas_qtd;
    pagamentos = pagamentos;
  }

  function getClienteSelecionado() {
    return clientes.find((item) => item.id === venda.cliente_id) || null;
  }

  function mergeClientes(items: Cliente[]) {
    if (!items.length) return;
    clientes = mergeClientesById(clientes, items);
  }

  function mergeCidades(items: Option[]) {
    if (!items.length) return;
    cidades = mergeCidadesById(cidades, items);
  }

  async function ensureCidadeLoaded(cidadeId: string, signal?: AbortSignal) {
    const id = String(cidadeId || '').trim();
    if (!id) return;
    if (cidades.some((item) => String(item.id) === id)) return;
    if (ensuringCidadeId === id) return;
    let seq = lookupSeq;
    if (!signal) {
      lookupController?.abort();
      lookupController = new AbortController();
      signal = lookupController.signal;
      seq = ++lookupSeq;
    }
    ensuringCidadeId = id;
    try {
      const payload = await apiGet<Option | null>('/api/v1/vendas/cidades-busca', { id }, signal);
      if (destroyed || (!signal && seq !== lookupSeq)) return;
      if (payload?.id) mergeCidades([payload]);
    } catch (err) {
      if (isCanceledApiError(err)) return;
      // Sem impacto funcional; mantemos a tela usavel.
    } finally {
      if (ensuringCidadeId === id && !destroyed) ensuringCidadeId = '';
    }
  }

  function validateStep(step: number) {
    errors = {};

    if (step >= 0) {
      if (vendasGeograficasAtivas && estadoCidadeVenda.pendente)
        errors.destino_cidade_id = 'Selecione uma cidade da lista ou limpe o campo.';
      if (canSelectEmpresa && !empresaId) errors.empresa_id = 'Selecione a empresa.';
      if (!venda.vendedor_id) errors.vendedor_id = 'Informe o vendedor.';
      if (!venda.cliente_id) errors.cliente_id = 'Informe o cliente.';
      const possuiProdutoLocalPadrao = recibos.some((recibo) => {
        if (!recibo.usar_cidade_padrao) return false;
        const produto = produtos.find((item) => String(item.id) === String(recibo.produto_id));
        return Boolean(produto?.cidade_id) && produto?.todas_as_cidades !== true;
      });
      if (possuiProdutoLocalPadrao && !venda.destino_cidade_id) {
        errors.destino_cidade_id = 'Selecione a cidade padrão da venda.';
      }
      if (!venda.data_venda) errors.data_venda = 'Informe a data da venda.';
      if (!venda.data_embarque) errors.data_embarque = 'Informe a data de embarque.';
      if (!venda.data_final) errors.data_final = 'Informe a data final.';
      if (venda.data_embarque && venda.data_final && venda.data_final < venda.data_embarque) {
        errors.data_final = 'A data final deve ser igual ou posterior ao embarque.';
      }
    }

    if (step >= 1) {
      if (recibos.length === 0) errors.recibos = 'Inclua ao menos um recibo.';
      for (const [index, recibo] of recibos.entries()) {
        const cidadeReciboId = getReciboCidadeId(recibo);
        const valeViagem = isValeViagemRecibo(recibo);
        if (!recibo.tipo_produto_id) errors[`recibo_tipo_${index}`] = 'Obrigatório';
        if (!recibo.produto_id) errors[`recibo_produto_${index}`] = 'Obrigatório';
        if (!valeViagem && !cidadeReciboId)
          errors[`recibo_cidade_${index}`] = 'Selecione a cidade.';
        if (vendasGeograficasAtivas && !recibo.usar_cidade_padrao && recibo.estadoCidade.pendente)
          errors[`recibo_cidade_${index}`] = 'Selecione uma cidade da lista ou limpe o campo.';
        if (!recibo.numero_recibo) errors[`recibo_numero_${index}`] = 'Obrigatório';
        if (!valeViagem && !recibo.tipo_pacote) errors[`recibo_pacote_${index}`] = 'Obrigatório';
        if (!valeViagem && !recibo.data_inicio) errors[`recibo_inicio_${index}`] = 'Obrigatório';
        if (!valeViagem && !recibo.data_fim) errors[`recibo_fim_${index}`] = 'Obrigatório';
        if (recibo.data_inicio && recibo.data_fim && recibo.data_fim < recibo.data_inicio) {
          errors[`recibo_fim_${index}`] = 'Fim deve ser igual ou após início.';
        }
        if (!recibo.valor_total) errors[`recibo_total_${index}`] = 'Obrigatório';
      }
    }

    if (step >= 2) {
      if (pagamentos.length === 0) errors.pagamentos = 'Inclua ao menos um pagamento.';
      for (const [index, pagamento] of pagamentos.entries()) {
        if (!pagamento.forma_pagamento_id && !pagamento.forma_nome) {
          errors[`pagamento_forma_${index}`] = 'Informe a forma de pagamento.';
        }
      }
    }

    return Object.keys(errors).length === 0;
  }

  function goStep(nextStep: number) {
    const bounded = Math.max(0, Math.min(2, nextStep));
    if (bounded > currentStep && !validateStep(currentStep)) {
      toast.error('Revise os campos obrigatórios antes de avançar.');
      return;
    }
    currentStep = bounded;
  }

  function applyValoresCalculadora(resultado: CalculadoraResultado) {
    const valores = valoresDaCalculadora(resultado);
    venda.valor_total = valores.valor_total;
    venda.valor_total_bruto = valores.valor_total_bruto;
    venda.desconto_comercial_aplicado = valores.desconto_comercial_aplicado;
    venda.desconto_comercial_valor = valores.desconto_comercial_valor;
    venda.valor_taxas = valores.valor_taxas;
  }

  async function handleSubmit() {
    if (!validateStep(2)) {
      toast.error('Preencha os campos obrigatórios antes de salvar.');
      return;
    }
    syncValeViagemCompactos();

    saving = true;

    try {
      const primeiroReciboComProduto = recibos.find((item) => getProdutoRealId(item)) || recibos[0];
      const destinoId = primeiroReciboComProduto
        ? getProdutoRealId(primeiroReciboComProduto) || venda.destino_id
        : venda.destino_id;

      const totalRecibos = recibos.reduce((acc, item) => acc + parseMoney(item.valor_total), 0);
      const totalTaxasRecibos = recibos.reduce(
        (acc, item) => acc + parseMoney(item.valor_taxas),
        0
      );
      const totalPago = pagamentos.reduce((acc, item) => acc + parseMoney(item.valor_total), 0);
      const totalNaoComissionado = pagamentos.reduce((acc, item) => {
        return item.paga_comissao === false ? acc + parseMoney(item.valor_total) : acc;
      }, 0);

      const vendaPayload = {
        ...venda,
        company_id: empresaId || undefined,
        destino_id: destinoId,
        valor_total:
          venda.valor_total || String(Math.max(0, totalPago - totalNaoComissionado).toFixed(2)),
        valor_total_bruto: venda.valor_total_bruto || String(totalRecibos.toFixed(2)),
        valor_total_pago: venda.valor_total_pago || String(totalPago.toFixed(2)),
        valor_taxas: venda.valor_taxas || String(totalTaxasRecibos.toFixed(2)),
        valor_nao_comissionado:
          venda.valor_nao_comissionado || String(totalNaoComissionado.toFixed(2))
      };

      const payload = {
        venda: vendaPayload,
        recibos: recibos.map((item) => {
          const { estadoCidade: _estadoCidade, ...dadosRecibo } = item;
          const produtoVirtualValeViagem =
            isValeViagemTipo(item.tipo_produto_id) &&
            String(item.produto_id) === String(item.tipo_produto_id);
          return {
            ...dadosRecibo,
            produto_id: item.tipo_produto_id || item.produto_id,
            destino_cidade_id: getReciboCidadeId(item) || null,
            cidade_nome: getCidadeById(getReciboCidadeId(item))?.nome || null,
            produto_nome: produtoVirtualValeViagem ? 'Vale Viagem' : null,
            produto_resolvido_id: produtoVirtualValeViagem
              ? null
              : item.produto_resolvido_id || item.produto_id
          };
        }),
        pagamentos: pagamentos.map((item) => {
          const parcelasQtd = Number(item.parcelas_qtd || item.parcelas.length || 1);
          return {
            ...item,
            parcelas_qtd: parcelasQtd,
            parcelas_valor:
              item.parcelas_valor ||
              (parcelasQtd > 0 ? (parseMoney(item.valor_total) / parcelasQtd).toFixed(2) : ''),
            parcelas: Array.isArray(item.parcelas) && item.parcelas.length > 0 ? item.parcelas : []
          };
        })
      };

      const result = await apiPost<{ venda_id?: string }>('/api/v1/vendas/create', payload);

      toast.success('Venda cadastrada com sucesso!');
      goto('/vendas');
    } catch (err: unknown) {
      toast.error(toUserMessage(err, 'Erro ao salvar venda.'));
    } finally {
      saving = false;
    }
  }

  // O $: do modo legado só reage às variáveis escritas nesta linha (não enxerga dentro de
  // getClienteSelecionado()). Por isso a mesma expressão da função fica aqui, idêntica.
  $: clienteSelecionado = clientes.find((item) => item.id === venda.cliente_id) || null;
  $: if (venda.destino_cidade_id) {
    ensureCidadeLoaded(venda.destino_cidade_id);
  }
  $: totalRecibos = recibos.reduce((acc, item) => acc + parseMoney(item.valor_total), 0);
  $: totalTaxas = recibos.reduce((acc, item) => acc + parseMoney(item.valor_taxas), 0);
  $: totalPagamentos = pagamentos.reduce((acc, item) => acc + parseMoney(item.valor_total), 0);
  $: diferencaFinanceira = Number((totalPagamentos - totalRecibos).toFixed(2));
  $: fechamentoFinanceiroOk = Math.abs(diferencaFinanceira) < 0.01;
  $: produtosDestinoFiltrados = produtos.filter((item) => isProdutoCompativelCidade(item));
  $: possuiValeViagemBase = Boolean(getValeViagemBaseRecibo());
  $: {
    const valeViagemBaseSignature = getValeViagemBaseSignature();
    if (valeViagemBaseSignature && valeViagemBaseSignature !== lastValeViagemBaseSignature) {
      lastValeViagemBaseSignature = valeViagemBaseSignature;
      syncValeViagemCompactos();
    } else if (!valeViagemBaseSignature && lastValeViagemBaseSignature) {
      lastValeViagemBaseSignature = '';
    }
  }
  $: if (venda.destino_cidade_id !== lastDestinoCidadeId) {
    lastDestinoCidadeId = venda.destino_cidade_id;
    recibos = recibos.map((recibo) => {
      if (!recibo.usar_cidade_padrao) return recibo;
      if (!recibo.produto_id) return recibo;
      const produto = produtos.find((item) => String(item.id) === String(recibo.produto_id));
      if (!produto || isProdutoCompativelCidade(produto)) return recibo;
      return {
        ...recibo,
        produto_id: '',
        produto_resolvido_id: '',
        principal: false
      };
    });
    ensurePrincipalRecibo();
  }
</script>

<svelte:head>
  <title>Nova Venda | VTUR</title>
</svelte:head>

<PageHeader
  title="Nova Venda"
  subtitle="Fluxo completo com dados da venda, recibos e forma de pagamento."
  breadcrumbs={[{ label: 'Vendas', href: '/vendas' }, { label: 'Nova venda' }]}
/>

{#if loading}
  <LoadingState />
{:else}
  <div data-tour="venda-etapas" class="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
    <Button
      type="button"
      variant="unstyled"
      class_name="!flex min-h-[76px] w-full flex-col! items-center! justify-center! gap-1 rounded-xl border px-4 py-3 text-center transition-colors duration-150 {currentStep ===
      0
        ? 'border-vendas-400 bg-vendas-50 text-vendas-700'
        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}"
      on:click={() => goStep(0)}
    >
      <p class="text-xs font-semibold tracking-wide uppercase opacity-70">Etapa 1</p>
      <p class="font-semibold">Dados da venda</p>
    </Button>
    <Button
      type="button"
      variant="unstyled"
      class_name="!flex min-h-[76px] w-full flex-col! items-center! justify-center! gap-1 rounded-xl border px-4 py-3 text-center transition-colors duration-150 {currentStep ===
      1
        ? 'border-vendas-400 bg-vendas-50 text-vendas-700'
        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}"
      on:click={() => goStep(1)}
    >
      <p class="text-xs font-semibold tracking-wide uppercase opacity-70">Etapa 2</p>
      <p class="font-semibold">Recibos</p>
    </Button>
    <Button
      type="button"
      variant="unstyled"
      class_name="!flex min-h-[76px] w-full flex-col! items-center! justify-center! gap-1 rounded-xl border px-4 py-3 text-center transition-colors duration-150 {currentStep ===
      2
        ? 'border-vendas-400 bg-vendas-50 text-vendas-700'
        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}"
      on:click={() => goStep(2)}
    >
      <p class="text-xs font-semibold tracking-wide uppercase opacity-70">Etapa 3</p>
      <p class="font-semibold">Forma de pagamento</p>
    </Button>
  </div>

  <form data-tour="venda-form" class="space-y-6" on:submit|preventDefault={handleSubmit}>
    {#if currentStep === 0}
      <EtapaDadosVenda
        bind:venda
        bind:empresaId
        {errors}
        {cidades}
        {clientes}
        {empresas}
        {vendedoresEmpresa}
        {estadoCidadeVenda}
        {clienteSelecionado}
        {canAssignVendedor}
        {canSelectEmpresa}
        {handleEmpresaChange}
        {mergeCidades}
        {mergeClientes}
      />
    {/if}

    {#if currentStep === 1}
      <EtapaRecibos
        bind:recibos
        {errors}
        {cidades}
        {tipos}
        {tiposPacote}
        {possuiValeViagemBase}
        {addRecibo}
        {removeRecibo}
        {getCidadeById}
        {getProdutosOptionsRecibo}
        {getReciboCidadeId}
        {isValeViagemLinhaCompacta}
        {isValeViagemRecibo}
        {syncReciboCidade}
        {syncReciboTipoProduto}
        {toggleReciboCidadePadrao}
        {updateReciboProduto}
        {mergeCidades}
      />
    {/if}

    {#if currentStep === 2}
      <EtapaPagamentos
        bind:pagamentos
        bind:venda
        {errors}
        {formasPagamento}
        {saving}
        {totalPagamentos}
        {totalRecibos}
        {totalTaxas}
        {diferencaFinanceira}
        {fechamentoFinanceiroOk}
        {vendaStatusOptions}
        {addPagamento}
        {addParcela}
        {goStep}
        {rebuildParcelas}
        {removePagamento}
        {removeParcela}
        {syncFormaNome}
        {currentStep}
      />
    {/if}
  </form>
{/if}
