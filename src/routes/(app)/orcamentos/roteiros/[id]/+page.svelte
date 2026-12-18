<script lang="ts">
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { explicitarIdentidadeCidade, VERSAO_ROTEIRO_IDENTIDADE } from '$lib/roteiroProtocolo';
  import { revisaoRoteiroAtiva, roteiroGeograficoAtivo } from '$lib/config/destinosGeograficos';
  import { salvarRoteiroComConfirmacao } from '$lib/features/roteiros/salvarComConfirmacao';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { onDestroy, onMount, tick } from 'svelte';
  import { browserData as dados } from '$lib/db/browserData';
  import { construirLinkWhatsApp } from '$lib/whatsapp';
  import { mergeImportedRoteiroAereo, parseImportedRoteiroAereo } from '$lib/roteiroAereoImport';
  import { parseImportedRoteiroHotels } from '$lib/roteiroHotelImport';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import Dialog from '$lib/components/ui/Dialog.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Tabs from '$lib/components/ui/Tabs.svelte';
  import { FieldInput, FieldTextarea, LoadingState } from '$lib/components/ui';
  import { toast } from '$lib/stores/ui';
  import { confirmAction } from '$lib/stores/confirm';
  import { fetchImageAsDataUrl } from '$lib/utils/browser-images';
  import {
    ArrowLeft,
    Copy,
    DollarSign,
    FileText,
    Pencil,
    Plus,
    Save,
    Search,
    Trash2,
    User,
    Whatsapp,
    X
  } from '$lib/icons';
  import { ApiError, apiFetch, apiGet, apiPost, isCanceledApiError } from '$lib/services/api';
  import { ensureServerSessionCookie } from '$lib/services/session';
  import { toUserMessage } from '$lib/utils/errors';
  import { safeOpenNewTab } from '$lib/security/url';
  import {
    newDia,
    newHotel,
    newInvestimento,
    newPagamento,
    newPasseio,
    newTransporte,
    reorder,
    updateItem,
    type DiaBuscaResult,
    type RotDia,
    type RotHotel,
    type RotInvestimento,
    type RotPagamento,
    type RotPasseio,
    type RotPasseioDetalhes,
    type RotTransporte
  } from './_components/tipos';
  import { parseDiasImportText } from './_components/importacao-dias';
  import { atualizarDataHotel } from './_components/hotel-datas';
  import {
    buildRoteiroPreviewHtml as montarHtmlPreviewRoteiro,
    type PdfSettings,
    type PreviewPdfAssets
  } from './_components/preview-html';
  import AbaItinerario from './_components/AbaItinerario.svelte';
  import GerarRoteiroIA from './_components/GerarRoteiroIA.svelte';
  import type { ModoAplicacaoIA, PedidoRoteiroIA, RascunhoRoteiroIA } from '$lib/roteiroIA/tipos';
  import CidadeRoteiro from './_components/CidadeRoteiro.svelte';
  import AbaTransporte from './_components/AbaTransporte.svelte';
  import AbaHoteis from './_components/AbaHoteis.svelte';
  import AbaOpcionais from './_components/AbaOpcionais.svelte';
  import {
    atribuirIdsGruposOpcionais,
    parseRoteiroOpcionais,
    removerPasseiosIncorporados,
    type RoteiroOpcionalCidade
  } from '$lib/roteiroOpcionais';
  import { atribuirIdsRegistros, renovarIdsRegistros } from '$lib/roteiroRegistros';
  import AbaPasseios from './_components/AbaPasseios.svelte';
  import AbaPagamento from './_components/AbaPagamento.svelte';
  import AbaInvestimento from './_components/AbaInvestimento.svelte';
  import { calcularCompletudeAbas } from './_components/completude-abas';
  import { iconesComTooltip } from '$lib/actions/iconesComTooltip';

  // ─── Types ─────────────────────────────────────────────────────────────────

  type RoteiroPayload = {
    revisao?: string;
    nome?: string | null;
    duracao?: number | string | null;
    inicio_cidade?: string | null;
    fim_cidade?: string | null;
    inclui_texto?: string | null;
    nao_inclui_texto?: string | null;
    informacoes_importantes?: string | null;
    mostrar_pagamento_pdf?: boolean | null;
    mostrar_informacoes_pdf?: boolean | null;
    mostrar_rodape_pdf?: boolean | null;
    cliente_id?: string | null;
    cliente_nome?: string | null;
    cliente_telefone?: string | null;
    cliente_email?: string | null;
    dias?: RotDia[] | null;
    hoteis?: RotHotel[] | null;
    passeios?: RotPasseio[] | null;
    opcionais?: RoteiroOpcionalCidade[] | null;
    transportes?: RotTransporte[] | null;
    investimentos?: RotInvestimento[] | null;
    pagamentos?: RotPagamento[] | null;
  };

  type RoteiroResponse = {
    roteiro: RoteiroPayload;
  };

  type SugestoesBuscaResponse = Record<string, string[]>;

  type OrcamentosPdfResponse = {
    settings?: PdfSettings | null;
  };

  // ─── Constants ─────────────────────────────────────────────────────────────
  const ABAS = [
    { id: 'itinerario', label: 'Itinerário' },
    { id: 'transporte', label: 'Passagem Aérea' },
    { id: 'aluguel-carro', label: 'Aluguel de Carro' },
    { id: 'hoteis', label: 'Hotéis' },
    { id: 'trem', label: 'Trem' },
    { id: 'passeios', label: 'Passeios' },
    { id: 'ingressos', label: 'Ingressos' },
    { id: 'opcionais', label: 'Opcionais' },
    { id: 'seguro-viagem', label: 'Seguro Viagem' },
    { id: 'investimento', label: 'Investimento' },
    { id: 'pagamento', label: 'Pagamento' },
    { id: 'inclusoes', label: 'Inclusões' },
    { id: 'informacoes', label: 'Informações' }
  ] as const;

  type AbaId = (typeof ABAS)[number]['id'];

  const HOTEL_REGIME_OPTIONS = [
    'Café da manhã',
    'Meia pensão',
    'Pensão completa',
    'All-inclusive',
    'Apenas hospedagem'
  ];
  const HOTEL_CATEGORIA_OPTIONS = [
    '1 estrela',
    '2 estrelas',
    '3 estrelas',
    '4 estrelas',
    '5 estrelas',
    'Boutique',
    'Pousada',
    'Resort'
  ];
  const PASSEIO_TIPO_OPTIONS = ['Passeio', 'Show', 'Ingresso', 'Transfer', 'Serviço', 'Outro'];
  const TRANSPORTE_TIPO_OPTIONS = ['Aéreo', 'Terrestre', 'Marítimo', 'Ferroviário'];
  const TRANSPORTE_TIPO_VOO_OPTIONS = ['Nacional', 'Internacional'];
  const INVESTIMENTO_TIPO_OPTIONS = ['Por pessoa', 'Por apto'];
  const PAGAMENTO_SERVICO_OPTIONS = [
    'Pacote Completo',
    'Passagem Aérea',
    'Hospedagem',
    'Passeios e Serviços',
    'Seguro Viagem',
    'Demais Serviços'
  ];

  // ─── Page state ────────────────────────────────────────────────────────────
  const roteiroId = $page.params.id;

  let loading = $state(true);
  let loadError = $state('');
  let saving = $state(false);
  let duplicating = $state(false);
  let previewingPdf = $state(false);
  let incluirCabecalhoRodapePdf = $state(false);
  let editandoDadosRoteiro = $state(false);
  let abaAtiva: AbaId = $state('itinerario');

  function selecionarAba(key: string) {
    const aba = ABAS.find((item) => item.id === key);
    if (aba) abaAtiva = aba.id;
  }

  // Form fields
  let nome = $state('');
  let revisao = $state<string | undefined>();
  let duracao = $state('');
  let modeloPdfRoteiro: 'completo' | 'moderno' = $state('completo');
  let inicioCidade = $state('');
  let fimCidade = $state('');
  let incluiTexto = $state('');
  let naoIncluiTexto = $state('');
  let informacoesImportantes = $state('');
  let mostrarPagamentoPdf = $state(true);
  let mostrarInformacoesPdf = $state(true);
  let mostrarRodapePdf = $state(true);
  let clienteId = $state('');
  let clienteNome = $state('');
  let clienteTelefone = $state('');
  let clienteEmail = $state('');

  function parsePasseioDetalhes(value: unknown): RotPasseioDetalhes | null {
    if (!value) return null;
    if (typeof value === 'object' && !Array.isArray(value)) return value as RotPasseioDetalhes;
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as RotPasseioDetalhes)
        : null;
    } catch {
      return null;
    }
  }

  function mergeCidadesVisitadas(inicio?: string | null, fim?: string | null): string {
    const origem = String(inicio || '').trim();
    const destino = String(fim || '').trim();
    if (origem && destino && origem.toLowerCase() !== destino.toLowerCase()) {
      return `${origem} • ${destino}`;
    }
    return origem || destino;
  }

  // Lists
  let dias: RotDia[] = $state([]);
  let hoteis: RotHotel[] = $state([]);
  let passeios: RotPasseio[] = $state([]);
  let opcionais: RoteiroOpcionalCidade[] = $state([]);
  let transportes: RotTransporte[] = $state([]);
  let investimentos: RotInvestimento[] = $state([]);
  let pagamentos: RotPagamento[] = $state([]);
  let pdfSettings: PdfSettings = $state({});
  let pdfSettingsPromise: Promise<unknown> = Promise.resolve();

  // Sugestões
  let sugestoes: Record<string, string[]> = $state({});

  // ─── Geração com IA ────────────────────────────────────────────────────
  let showGerarIA = $state(false);
  let iaLiberada = $state(false);
  let inicialIA: Partial<PedidoRoteiroIA> = $derived.by(() => {
    const comData = dias.filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d.data || ''));
    const origem = String(inicioCidade || '')
      .split('•')[0]
      .trim();
    const destinos = [
      ...new Set(
        dias
          .map((d) =>
            String(d.cidade || '')
              .split(',')[0]
              .trim()
          )
          .filter((c) => c && c.toLowerCase() !== origem.toLowerCase())
      )
    ];
    return {
      origem,
      destinos,
      data_inicio: comData[0]?.data?.slice(0, 10) || '',
      data_fim: comData[comData.length - 1]?.data?.slice(0, 10) || ''
    };
  });

  /** Aplica o rascunho da IA nos mesmos campos do formulário (nada é salvo aqui). */
  function aplicarRascunhoIA(
    rascunho: RascunhoRoteiroIA,
    modo: ModoAplicacaoIA,
    hoteisAtualizados: RotHotel[] | null
  ) {
    // Estadias gravadas na aba Hotéis (só quando o consultor marcou essa opção).
    if (hoteisAtualizados) hoteis = hoteisAtualizados;
    const novosDias: RotDia[] = rascunho.dias.map((d, i) => ({
      ...newDia(i),
      cidade: d.cidade,
      cidade_id: d.cidade_id,
      cidade_pendente: d.cidade_pendente,
      ...(d.cidade_modo_geografico ? { cidade_modo_geografico: true } : {}),
      data: d.data,
      percurso: d.percurso,
      descricao: d.descricao
    }));
    const novosOpcionais = atribuirIdsGruposOpcionais(
      rascunho.opcionais.map((g) => ({ ...g, passeios: g.passeios.map((p) => ({ ...p })) }))
    );
    const juntarTexto = (atual: string, novo: string) =>
      [atual.trim(), novo.trim()].filter(Boolean).join('\n');
    if (modo === 'substituir') {
      dias = reorder(novosDias);
      opcionais = novosOpcionais;
      incluiTexto = rascunho.inclui_texto;
      naoIncluiTexto = rascunho.nao_inclui_texto;
    } else {
      dias = reorder([...dias, ...novosDias]);
      opcionais = [...opcionais, ...novosOpcionais];
      incluiTexto = juntarTexto(incluiTexto, rascunho.inclui_texto);
      naoIncluiTexto = juntarTexto(naoIncluiTexto, rascunho.nao_inclui_texto);
    }
    if (!nome.trim()) nome = rascunho.nome;
    duracao = String(dias.length);
    const resumo = `${rascunho.dias.length} dia(s) e ${rascunho.opcionais.reduce((s, g) => s + g.passeios.length, 0)} opcional(is) ${rascunho.reaproveitado ? 'reaproveitados de uma geração anterior igual (sem custo de IA)' : 'gerados'}. Revise e clique em Salvar.`;
    toast.success(resumo);
    if (hoteisAtualizados)
      toast.info('Aba Hotéis atualizada com as estadias. Revise e clique em Salvar.');
    for (const aviso of rascunho.avisos) toast.warning(aviso);
  }

  $effect(() => {
    const restantes = removerPasseiosIncorporados(opcionais, passeios);
    if (restantes !== opcionais) opcionais = restantes;
  });

  // Modals
  let showGerarModal = $state(false);
  let gerarClienteQ = $state('');
  let gerarClienteResults: { id: string; nome: string; email?: string; whatsapp?: string }[] =
    $state([]);
  let gerarClienteSel: { id: string; nome: string; email?: string; whatsapp?: string } | null =
    $state(null);
  let gerarClienteNome = $state('');
  let gerarLoading = $state(false);
  let gerarClienteLoading = $state(false);
  let loadController: AbortController | null = null;
  let diasBuscaController: AbortController | null = null;
  let clienteBuscaController: AbortController | null = null;
  let loadSeq = 0;
  let diasBuscaSeq = 0;
  let clienteBuscaSeq = 0;
  let destroyed = false;

  let showDiasBusca = $state(false);
  let diasBuscaQ = $state('');
  let diasBuscaDestino = $state<RotDia>(newDia(0));
  let diaBuscaAlvo = $state<RotDia | null>(null);
  let diasBuscaOffset = $state(0);
  let diasBuscaTemMais = $state(false);
  let diasBuscaRealizada = $state(false);
  let diasBuscaChave = $state('');
  let diasBuscaResults: DiaBuscaResult[] = $state([]);
  let diasBuscaLoading = $state(false);
  let showDiasImport = $state(false);
  let diasImportText = $state('');
  let diasImportMsg: string | null = $state(null);
  let diasImportError: string | null = $state(null);

  // Import text
  let hotelImportText = $state('');
  let hotelImportMsg: string | null = $state(null);
  let hotelImportError: string | null = $state(null);
  let passeioImportText = $state('');
  let passeioImportMsg: string | null = $state(null);
  let passeioImportError: string | null = $state(null);
  let aereoImportText = $state('');
  let aereoImportMsg: string | null = $state(null);
  let aereoImportError: string | null = $state(null);

  // ─── Counts for tab badges ─────────────────────────────────────────────────
  let tabCounts = $derived({
    opcionais: opcionais.reduce((total, cidade) => total + cidade.passeios.length, 0),
    itinerario: dias.filter((d) => d.cidade || d.percurso || d.data || d.descricao).length,
    hoteis: hoteis.filter((h) => h.cidade || h.hotel || h.data_inicio || h.apto || h.categoria)
      .length,
    passeios: passeios.filter(
      (p) =>
        p.tipo !== 'Trem' &&
        p.tipo !== 'Aluguel de Carro' &&
        p.tipo !== 'Seguro Viagem' &&
        p.tipo !== 'Ingresso' &&
        (p.cidade || p.passeio || p.data_inicio || p.tipo)
    ).length,
    ingressos: passeios.filter(
      (p) => p.tipo === 'Ingresso' && (p.cidade || p.passeio || p.data_inicio || p.tipo)
    ).length,
    'aluguel-carro': passeios.filter(
      (p) => p.tipo === 'Aluguel de Carro' && (p.cidade || p.passeio || p.data_inicio || p.tipo)
    ).length,
    trem: passeios.filter(
      (p) => p.tipo === 'Trem' && (p.cidade || p.passeio || p.data_inicio || p.tipo)
    ).length,
    'seguro-viagem': passeios.filter(
      (p) => p.tipo === 'Seguro Viagem' && (p.cidade || p.passeio || p.data_inicio || p.tipo)
    ).length,
    transporte: transportes.filter((t) => t.trecho || t.cia_aerea || t.data_voo || t.tipo).length,
    investimento: investimentos.filter(
      (i) => i.tipo || Number(i.valor_por_pessoa) > 0 || Number(i.valor_por_apto) > 0
    ).length,
    pagamento: pagamentos.filter(
      (p) => p.servico || p.forma_pagamento || Number(p.valor_total_com_taxas) > 0
    ).length,
    inclusoes:
      incluiTexto.split('\n').filter((l) => l.trim()).length +
      naoIncluiTexto.split('\n').filter((l) => l.trim()).length,
    informacoes: informacoesImportantes.split('\n').filter((l) => l.trim()).length
  });

  // ─── Completude das abas (✓ / ⚠) ───────────────────────────────────────────
  let completudeAbas = $derived(
    calcularCompletudeAbas({ dias, hoteis, investimentos, pagamentos, contagens: tabCounts })
  );
  let abasPendentes = $derived(
    ABAS.filter((aba) => completudeAbas[aba.id]?.status === 'pendente').map((aba) => ({
      id: aba.id,
      label: aba.label,
      motivo: completudeAbas[aba.id]?.motivo ?? ''
    }))
  );

  // ─── Totals ────────────────────────────────────────────────────────────────
  let totalPagamento = $derived(
    pagamentos.reduce((s, p) => s + Number(p.valor_total_com_taxas || 0), 0)
  );
  let totalInvestimento = $derived(
    investimentos.reduce((s, i) => s + Number(i.valor_por_pessoa || 0), 0)
  );

  // ─── Factory functions ─────────────────────────────────────────────────────

  // ─── List operations ───────────────────────────────────────────────────────

  // ─── Hotel auto-calc noites ────────────────────────────────────────────────
  function onHotelDateChange(index: number, field: 'data_inicio' | 'data_fim', value: string) {
    atualizarDataHotel(hoteis[index], field, value);
  }

  function onAereoValorChange(index: number, field: 'valor_total' | 'taxas', rawValue: string) {
    const v = rawValue === '' ? null : Number(rawValue);
    const num = v !== null && isFinite(v) ? v : null;
    transportes = updateItem(transportes, index, { [field]: num });
  }

  function onInvestimentoChange(
    index: number,
    field: 'valor_por_pessoa' | 'qtd_apto' | 'valor_por_apto',
    rawValue: string
  ) {
    const num = rawValue === '' ? null : Number(rawValue);
    const v = num !== null && isFinite(num) ? num : null;
    if (field === 'valor_por_pessoa' || field === 'qtd_apto') {
      const inv = investimentos[index];
      const vpp = field === 'valor_por_pessoa' ? (v ?? 0) : Number(inv.valor_por_pessoa ?? 0);
      const qa = field === 'qtd_apto' ? (v ?? 0) : Number(inv.qtd_apto ?? 0);
      const vpa = vpp * qa;
      investimentos = updateItem(investimentos, index, {
        [field]: v,
        valor_por_apto: vpa > 0 ? vpa : null
      });
    } else {
      investimentos = updateItem(investimentos, index, { [field]: v });
    }
  }

  function handleImportDiasText() {
    diasImportMsg = null;
    diasImportError = null;

    if (!diasImportText.trim()) {
      diasImportError = 'Cole o texto do dia a dia do circuito.';
      return;
    }

    const imported = parseDiasImportText(diasImportText);
    if (imported.length === 0) {
      diasImportError =
        'Nenhum dia foi identificado. Use linhas como "Dia 1 - Chegada" ou blocos separados por linha em branco.';
      return;
    }

    dias = imported;
    duracao = String(imported.length);
    diasImportMsg = `${imported.length} dia(s) montado(s) automaticamente.`;
    toast.success(`${imported.length} dia(s) importado(s) para o roteiro.`);
    showDiasImport = false;
    diasImportText = '';
  }

  // ─── Load ──────────────────────────────────────────────────────────────────
  async function load() {
    loadController?.abort();
    const controller = new AbortController();
    loadController = controller;
    const seq = ++loadSeq;
    loading = true;
    try {
      // Opcionais (sugestões e dados do PDF): sem acesso, seguem vazios sem mandar para "/negado".
      // Não seguram a tela: ela abre assim que o roteiro chega e estes completam depois.
      void apiFetch<SugestoesBuscaResponse>('/api/v1/roteiros/sugestoes-busca', {
        signal: controller.signal,
        redirectOnForbidden: false
      })
        .then((dados) => {
          if (dados && seq === loadSeq && !destroyed) sugestoes = dados;
        })
        .catch(() => null);
      pdfSettingsPromise = apiFetch<OrcamentosPdfResponse>('/api/v1/parametros/orcamentos-pdf', {
        signal: controller.signal,
        redirectOnForbidden: false
      })
        .then((dados) => {
          if (dados && seq === loadSeq && !destroyed) pdfSettings = dados.settings || {};
        })
        .catch(() => null);

      const payload = await apiFetch<RoteiroResponse>(`/api/v1/roteiros/${roteiroId}`, {
        redirectOnForbidden: false,
        redirectOnUnauthorized: false,
        signal: controller.signal
      });
      if (seq !== loadSeq || destroyed) return;
      const r = payload.roteiro;

      revisao = r.revisao;
      nome = r.nome || '';
      duracao = r.duracao != null ? String(r.duracao) : '';
      inicioCidade = mergeCidadesVisitadas(r.inicio_cidade, r.fim_cidade);
      fimCidade = '';
      incluiTexto = r.inclui_texto || '';
      naoIncluiTexto = r.nao_inclui_texto || '';
      informacoesImportantes = r.informacoes_importantes || '';
      mostrarPagamentoPdf = r.mostrar_pagamento_pdf !== false;
      mostrarInformacoesPdf = r.mostrar_informacoes_pdf !== false;
      mostrarRodapePdf = r.mostrar_rodape_pdf !== false;
      clienteId = r.cliente_id || '';
      clienteNome = r.cliente_nome || '';
      clienteTelefone = r.cliente_telefone || '';
      clienteEmail = r.cliente_email || '';

      dias = (r.dias || []).map((d) => ({
        ...newDia(d.ordem ?? 0),
        ...d,
        percurso: d.percurso || '',
        data: d.data || '',
        descricao: d.descricao || ''
      }));
      hoteis = (r.hoteis || []).map((h) => ({ ...newHotel(h.ordem ?? 0), ...h }));
      opcionais = r.opcionais || [];
      passeios = (r.passeios || []).map((p) => ({
        ...newPasseio(p.ordem ?? 0),
        ...p,
        ingressos: p.ingressos || 'Não incluído',
        detalhes: parsePasseioDetalhes((p as { detalhes?: unknown }).detalhes)
      }));
      transportes = (r.transportes || []).map((t) => ({ ...newTransporte(t.ordem ?? 0), ...t }));
      investimentos = (r.investimentos || []).map((i) => ({
        ...newInvestimento(i.ordem ?? 0),
        ...i
      }));
      pagamentos = (r.pagamentos || []).map((p) => ({ ...newPagamento(p.ordem ?? 0), ...p }));
    } catch (err) {
      if (isCanceledApiError(err)) return;
      if (seq !== loadSeq || destroyed) return;
      if (err instanceof ApiError) {
        if (err.status === 401) {
          toast.error('Sessão expirada. Faça login novamente para continuar.');
          const next = `${$page.url.pathname}${$page.url.search}`;
          await goto(`/auth/login?session_expired=1&next=${encodeURIComponent(next)}`);
          return;
        }
        if (err.status === 403) {
          toast.error(err.message || 'Você não tem permissão para acessar este roteiro.');
          await goto('/orcamentos/roteiros');
          return;
        }
        if (err.status === 404) {
          toast.error(err.message || 'Roteiro não encontrado.');
          await goto('/orcamentos/roteiros');
          return;
        }
      }
      loadError = toUserMessage(err, 'Erro ao carregar roteiro.');
      toast.error(loadError);
    } finally {
      if (seq === loadSeq && !destroyed) loading = false;
    }
  }

  function abrirGerarOrcamento() {
    gerarClienteResults = [];
    if (clienteId && clienteNome) {
      gerarClienteSel = {
        id: clienteId,
        nome: clienteNome,
        email: clienteEmail || undefined,
        whatsapp: clienteTelefone || undefined
      };
      gerarClienteQ = clienteNome;
      gerarClienteNome = '';
    } else {
      gerarClienteSel = null;
      gerarClienteQ = '';
      gerarClienteNome = clienteNome;
    }
    showGerarModal = true;
  }

  // ─── Save ──────────────────────────────────────────────────────────────────
  function abaDoPasseio(tipo: string | null | undefined): AbaId {
    if (tipo === 'Ingresso') return 'ingressos';
    if (tipo === 'Trem') return 'trem';
    if (tipo === 'Aluguel de Carro') return 'aluguel-carro';
    if (tipo === 'Seguro Viagem') return 'seguro-viagem';
    return 'passeios';
  }

  function cidadePendente() {
    const grupos = [
      { itens: dias, aba: 'itinerario', label: 'Itinerário', campo: 'dia' },
      { itens: hoteis, aba: 'hoteis', label: 'Hotéis', campo: 'hotel' },
      { itens: passeios, aba: 'passeios', label: 'Passeios', campo: 'passeio' },
      { itens: opcionais, aba: 'opcionais', label: 'Opcionais', campo: 'opcional' }
    ] as const;
    for (const grupo of grupos) {
      const indice = grupo.itens.findIndex((item) => item.cidade_pendente);
      if (indice < 0) continue;
      // Passeios ficam em abas diferentes conforme o tipo (Ingressos, Trem…).
      abaAtiva = grupo.aba === 'passeios' ? abaDoPasseio(passeios[indice]?.tipo) : grupo.aba;
      void tick().then(() => {
        const campo = document.getElementById(`${grupo.campo}-cidade-${indice}`);
        const detalhes = campo?.closest('details');
        if (detalhes) detalhes.open = true;
        campo?.focus();
      });
      toast.error(`Confirme a cidade em ${grupo.label}, item ${indice + 1}, antes de continuar.`);
      return true;
    }
    return false;
  }

  function mensagemConflitoRevisao(err: unknown): boolean {
    if (!(err instanceof ApiError) || err.status !== 409) return false;
    const payloadErro =
      err.payload && typeof err.payload === 'object'
        ? (err.payload as Record<string, unknown>)
        : null;
    const mensagem = typeof payloadErro?.error === 'string' ? payloadErro.error : '';
    return mensagem.includes('Roteiro alterado ou indisponível');
  }

  async function buscarRevisaoRemota(): Promise<string | undefined> {
    try {
      const payload = await apiFetch<RoteiroResponse>(`/api/v1/roteiros/${roteiroId}`, {
        noCache: true,
        redirectOnForbidden: false,
        redirectOnUnauthorized: false
      });
      return payload.roteiro.revisao;
    } catch {
      return undefined;
    }
  }

  function montarPayloadSalvar() {
    if (revisaoRoteiroAtiva) {
      opcionais = atribuirIdsGruposOpcionais(opcionais);
      dias = atribuirIdsRegistros(dias);
      hoteis = atribuirIdsRegistros(hoteis);
      passeios = atribuirIdsRegistros(passeios);
    }
    return {
      ...(roteiroGeograficoAtivo ? { versao_identidade: VERSAO_ROTEIRO_IDENTIDADE } : {}),
      ...(revisaoRoteiroAtiva ? { revisao } : {}),
      id: roteiroId,
      nome: nome.trim(),
      duracao: duracao ? Number(duracao) : null,
      inicio_cidade: inicioCidade.trim() || null,
      fim_cidade: null,
      inclui_texto: incluiTexto || null,
      nao_inclui_texto: naoIncluiTexto || null,
      informacoes_importantes: informacoesImportantes || null,
      mostrar_pagamento_pdf: mostrarPagamentoPdf,
      mostrar_informacoes_pdf: mostrarInformacoesPdf,
      mostrar_rodape_pdf: mostrarRodapePdf,
      cliente_id: clienteId || null,
      cliente_nome: clienteNome.trim() || null,
      cliente_telefone: clienteTelefone.trim() || null,
      cliente_email: clienteEmail.trim() || null,
      dias: dias.map((d, i) => ({
        ...(revisaoRoteiroAtiva ? explicitarIdentidadeCidade(d) : d),
        ordem: i
      })),
      hoteis: hoteis.map((h, i) => ({
        ...(revisaoRoteiroAtiva ? explicitarIdentidadeCidade(h) : h),
        ordem: i
      })),
      opcionais: parseRoteiroOpcionais(removerPasseiosIncorporados(opcionais, passeios)).map(
        (item) => (revisaoRoteiroAtiva ? explicitarIdentidadeCidade(item) : item)
      ),
      passeios: passeios.map((p, i) => ({
        ...(revisaoRoteiroAtiva ? explicitarIdentidadeCidade(p) : p),
        ordem: i
      })),
      transportes: transportes.map((t, i) => ({ ...t, ordem: i })),
      investimentos: investimentos.map((inv, i) => ({ ...inv, ordem: i })),
      pagamentos: pagamentos.map((p, i) => ({ ...p, ordem: i }))
    };
  }

  async function save() {
    if (saving) return;
    if (!nome.trim()) {
      toast.error('Nome obrigatório.');
      return;
    }
    if (browser && cidadePendente()) return;
    if (revisaoRoteiroAtiva && typeof revisao !== 'string') {
      toast.error('Revisão indisponível. Recarregue o roteiro antes de salvar.');
      return;
    }
    saving = true;
    try {
      let tentativaDeSincronizacao = false;
      for (;;) {
        const payload = montarPayloadSalvar();
        try {
          const resultado = await salvarRoteiroComConfirmacao(payload, revisaoRoteiroAtiva);
          if (!resultado) return;
          if (revisaoRoteiroAtiva) {
            if (typeof resultado.revisao !== 'string') {
              revisao = undefined;
              throw new Error(
                'Revisão não recebida. Recarregue o roteiro antes de salvar novamente.'
              );
            }
            revisao = resultado.revisao;
          }
          toast.success('Roteiro salvo com sucesso!');
          return;
        } catch (err) {
          if (tentativaDeSincronizacao || !mensagemConflitoRevisao(err)) throw err;
          tentativaDeSincronizacao = true;
          const revisaoAtual = await buscarRevisaoRemota();
          if (!revisaoAtual) throw err;
          revisao = revisaoAtual;
          toast.info('O roteiro foi atualizado em outra sessão. Sincronizando e salvando de novo…');
        }
      }
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao salvar.'));
    } finally {
      saving = false;
    }
  }

  function buildDuplicateName(baseName: string): string {
    const normalized = baseName.trim() || 'Roteiro';
    return /\(copia\)$/i.test(normalized) ? normalized : `${normalized} (Cópia)`;
  }

  async function duplicateRoteiro() {
    if (duplicating || saving) return;
    if (!nome.trim()) {
      toast.error('Preencha o nome do roteiro antes de duplicar.');
      return;
    }
    if (browser && cidadePendente()) return;

    if (
      browser &&
      !(await confirmAction(
        'Deseja duplicar este roteiro? Será criada uma nova cópia para edição.'
      ))
    ) {
      return;
    }

    duplicating = true;
    try {
      if (revisaoRoteiroAtiva) opcionais = atribuirIdsGruposOpcionais(opcionais);
      const diasCopia = revisaoRoteiroAtiva ? renovarIdsRegistros(dias) : dias;
      const hoteisCopia = revisaoRoteiroAtiva ? renovarIdsRegistros(hoteis) : hoteis;
      const passeiosCopia = revisaoRoteiroAtiva ? renovarIdsRegistros(passeios) : passeios;
      const payload = await apiPost<{ id?: string }>('/api/v1/roteiros/save', {
        ...(roteiroGeograficoAtivo ? { versao_identidade: VERSAO_ROTEIRO_IDENTIDADE } : {}),
        nome: buildDuplicateName(nome),
        duracao: duracao ? Number(duracao) : null,
        inicio_cidade: inicioCidade.trim() || null,
        fim_cidade: null,
        inclui_texto: incluiTexto || null,
        nao_inclui_texto: naoIncluiTexto || null,
        informacoes_importantes: informacoesImportantes || null,
        mostrar_pagamento_pdf: mostrarPagamentoPdf,
        mostrar_informacoes_pdf: mostrarInformacoesPdf,
        mostrar_rodape_pdf: mostrarRodapePdf,
        cliente_id: clienteId || null,
        cliente_nome: clienteNome.trim() || null,
        cliente_telefone: clienteTelefone.trim() || null,
        cliente_email: clienteEmail.trim() || null,
        dias: diasCopia.map((d, i) => ({
          ...(revisaoRoteiroAtiva ? explicitarIdentidadeCidade(d) : d),
          ordem: i
        })),
        hoteis: hoteisCopia.map((h, i) => ({
          ...(revisaoRoteiroAtiva ? explicitarIdentidadeCidade(h) : h),
          ordem: i
        })),
        opcionais: parseRoteiroOpcionais(removerPasseiosIncorporados(opcionais, passeiosCopia)).map(
          (item) => (revisaoRoteiroAtiva ? explicitarIdentidadeCidade(item) : item)
        ),
        passeios: passeiosCopia.map((p, i) => ({
          ...(revisaoRoteiroAtiva ? explicitarIdentidadeCidade(p) : p),
          ordem: i
        })),
        transportes: transportes.map((t, i) => ({ ...t, ordem: i })),
        investimentos: investimentos.map((inv, i) => ({ ...inv, ordem: i })),
        pagamentos: pagamentos.map((p, i) => ({ ...p, ordem: i }))
      });

      if (!payload?.id) {
        throw new Error('Não foi possível obter o ID do roteiro duplicado.');
      }

      toast.success('Roteiro duplicado com sucesso!');
      await goto(`/orcamentos/roteiros/${payload.id}`);
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao duplicar roteiro.'));
    } finally {
      duplicating = false;
    }
  }

  // ─── Buscar dias no banco ──────────────────────────────────────────────────
  function chaveDestinoBusca() {
    return `${diasBuscaDestino.cidade_id || ''}|${diasBuscaDestino.cidade}`;
  }

  function abrirBuscaDias() {
    diasBuscaController?.abort();
    diasBuscaSeq += 1;
    diasBuscaLoading = false;
    diaBuscaAlvo = null;
    diasBuscaDestino = newDia(0);
    diasBuscaQ = '';
    diasBuscaResults = [];
    diasBuscaChave = '';
    diasBuscaRealizada = false;
    showDiasBusca = true;
  }

  function abrirDescricoes(dia: RotDia) {
    diaBuscaAlvo = dia;
    diasBuscaDestino = { ...newDia(0), cidade: dia.cidade, cidade_id: dia.cidade_id };
    diasBuscaQ = '';
    diasBuscaResults = [];
    diasBuscaOffset = 0;
    diasBuscaRealizada = false;
    showDiasBusca = true;
    void buscarDias(0);
  }

  async function buscarDias(offset = 0) {
    if (!diasBuscaDestino.cidade.trim() || diasBuscaDestino.cidade_pendente) {
      toast.error('Selecione uma cidade cadastrada para buscar descrições.');
      return;
    }
    diasBuscaController?.abort();
    const controller = new AbortController();
    diasBuscaController = controller;
    const seq = ++diasBuscaSeq;
    const chave = chaveDestinoBusca();
    diasBuscaLoading = true;
    try {
      const data = await apiGet<{ dias?: DiaBuscaResult[]; temMais?: boolean }>(
        '/api/v1/roteiros/dias-busca',
        {
          q: diasBuscaQ,
          cidade_exata: diasBuscaDestino.cidade,
          cidade_id: diasBuscaDestino.cidade_id || '',
          offset
        },
        controller.signal
      );
      if (seq !== diasBuscaSeq || destroyed || chave !== chaveDestinoBusca()) return;
      diasBuscaResults = data.dias || [];
      diasBuscaChave = chave;
      diasBuscaOffset = offset;
      diasBuscaTemMais = Boolean(data.temMais);
      diasBuscaRealizada = true;
    } catch (err) {
      if (isCanceledApiError(err)) return;
      toast.error(toUserMessage(err, 'Erro ao buscar dias.'));
    } finally {
      if (seq === diasBuscaSeq && !destroyed) diasBuscaLoading = false;
    }
  }

  function addDiaBanco(dia: DiaBuscaResult) {
    if (diaBuscaAlvo) {
      const descricao = String(dia.descricao || '').trim();
      diaBuscaAlvo.descricao = [diaBuscaAlvo.descricao.trim(), descricao]
        .filter(Boolean)
        .join('\n\n');
      showDiasBusca = false;
      return;
    }
    const nextItem: RotDia = {
      percurso: String(dia.percurso || '').trim(),
      cidade: diasBuscaDestino.cidade,
      cidade_id: diasBuscaDestino.cidade_id ?? null,
      data: String(dia.data || '').trim(),
      descricao: String(dia.descricao || '').trim(),
      ordem: dias.length
    };
    dias = [...dias, nextItem];
    showDiasBusca = false;
  }

  // ─── Gerar orçamento ───────────────────────────────────────────────────────
  let clienteSearchTimeout: ReturnType<typeof setTimeout> | null = null;
  interface ClienteBuscaResult {
    id?: string | null;
    nome?: string | null;
    email?: string | null;
    whatsapp?: string | null;
  }
  interface ClienteBuscaResponse {
    items?: ClienteBuscaResult[];
    clientes?: ClienteBuscaResult[];
  }

  function normalizeClienteBuscaResults(
    data: ClienteBuscaResponse | ClienteBuscaResult[]
  ): { id: string; nome: string; email?: string; whatsapp?: string }[] {
    const rows = Array.isArray(data) ? data : data.items || data.clientes || [];
    return rows
      .map((item) => ({
        id: item.id ? String(item.id) : '',
        nome: item.nome ? String(item.nome) : '',
        email: item.email ? String(item.email) : undefined,
        whatsapp: item.whatsapp ? String(item.whatsapp) : undefined
      }))
      .filter((item) => item.id.length > 0 && item.nome.length > 0);
  }

  // ─── Vínculo de cliente cadastrado (Dados do roteiro) ─────────────────────
  let vinculoQ = $state('');
  let vinculoResults = $state<{ id: string; nome: string; email?: string; whatsapp?: string }[]>(
    []
  );
  let vinculoLoading = $state(false);
  let showVinculo = $state(false);
  let vinculoController: AbortController | null = null;
  let vinculoSeq = 0;
  let vinculoTimeout: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    const q = vinculoQ;
    if (!editandoDadosRoteiro || clienteId || !showVinculo || q.length < 2) {
      vinculoController?.abort();
      vinculoResults = [];
      return;
    }
    if (vinculoTimeout) clearTimeout(vinculoTimeout);
    vinculoTimeout = setTimeout(async () => {
      vinculoController?.abort();
      const controller = new AbortController();
      vinculoController = controller;
      const seq = ++vinculoSeq;
      vinculoLoading = true;
      try {
        const data = await apiFetch<ClienteBuscaResponse | ClienteBuscaResult[]>(
          '/api/v1/clientes',
          {
            query: { search: q },
            signal: controller.signal,
            // Busca opcional de cliente: sem acesso a Clientes, só não lista.
            redirectOnForbidden: false
          }
        );
        if (seq !== vinculoSeq || destroyed) return;
        vinculoResults = normalizeClienteBuscaResults(data);
      } catch (err) {
        if (isCanceledApiError(err)) return;
        vinculoResults = [];
      } finally {
        if (seq === vinculoSeq && !destroyed) vinculoLoading = false;
      }
    }, 300);

    return () => {
      if (vinculoTimeout) clearTimeout(vinculoTimeout);
    };
  });

  function selecionarClienteVinculo(cliente: {
    id: string;
    nome: string;
    email?: string;
    whatsapp?: string;
  }) {
    clienteId = cliente.id;
    clienteNome = cliente.nome;
    clienteTelefone = cliente.whatsapp || '';
    clienteEmail = cliente.email || '';
    vinculoQ = '';
    showVinculo = false;
    vinculoResults = [];
  }

  function limparClienteVinculo() {
    clienteId = '';
    vinculoQ = '';
    showVinculo = false;
    vinculoResults = [];
  }

  $effect(() => {
    if (!showGerarModal || !gerarClienteQ || gerarClienteQ.length < 2) {
      clienteBuscaController?.abort();
      gerarClienteResults = [];
      return;
    }
    if (clienteSearchTimeout) clearTimeout(clienteSearchTimeout);
    clienteSearchTimeout = setTimeout(async () => {
      clienteBuscaController?.abort();
      const controller = new AbortController();
      clienteBuscaController = controller;
      const seq = ++clienteBuscaSeq;
      gerarClienteLoading = true;
      try {
        const data = await apiFetch<ClienteBuscaResponse | ClienteBuscaResult[]>(
          '/api/v1/clientes',
          {
            query: { search: gerarClienteQ },
            signal: controller.signal,
            // Busca opcional de cliente: sem acesso a Clientes, só não lista (não vai para "/negado").
            redirectOnForbidden: false
          }
        );
        if (seq !== clienteBuscaSeq || destroyed) return;
        gerarClienteResults = normalizeClienteBuscaResults(data);
      } catch (err) {
        if (isCanceledApiError(err)) return;
        gerarClienteResults = [];
      } finally {
        if (seq === clienteBuscaSeq && !destroyed) gerarClienteLoading = false;
      }
    }, 300);

    return () => {
      if (clienteSearchTimeout) clearTimeout(clienteSearchTimeout);
    };
  });

  async function handleGerarOrcamento() {
    const clientName = gerarClienteSel?.nome || gerarClienteNome.trim();
    if (!clientName) {
      toast.error('Informe o nome do cliente.');
      return;
    }
    gerarLoading = true;
    try {
      const data = await apiPost<{ quote_id?: string }>('/api/v1/roteiros/gerar-orcamento', {
        roteiro_id: roteiroId,
        client_id: gerarClienteSel?.id || null,
        client_name: clientName,
        client_whatsapp: gerarClienteSel?.whatsapp || null,
        client_email: gerarClienteSel?.email || null
      });
      if (!data.quote_id) throw new Error('Orçamento gerado sem identificador.');
      goto(`/orcamentos/${data.quote_id}`);
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao gerar orçamento.'));
      gerarLoading = false;
    }
  }

  // ─── Import hotel text (structured parser) ────────────────────────────────
  function handleImportHotelText() {
    hotelImportMsg = null;
    hotelImportError = null;
    if (!hotelImportText.trim()) {
      hotelImportError = 'Cole o texto com os dados dos hotéis.';
      return;
    }
    try {
      const imported = parseImportedRoteiroHotels(hotelImportText, new Date());
      if (imported.length === 0) {
        hotelImportError = 'Nenhum hotel foi identificado no texto colado.';
        return;
      }

      const mapped: RotHotel[] = imported.map((item, idx) => ({
        ...newHotel(idx),
        ordem: item.ordem,
        cidade: item.cidade || '',
        hotel: item.hotel || '',
        endereco: item.endereco || '',
        data_inicio: item.data_inicio || '',
        data_fim: item.data_fim || '',
        noites: Number(item.noites) || null,
        qtd_apto: Number(item.qtd_apto) || null,
        apto: item.apto || '',
        categoria: item.categoria || '',
        regime: item.regime || '',
        tipo_tarifa: item.tipo_tarifa || '',
        qtd_adultos: Number(item.qtd_adultos) || null,
        qtd_criancas: Number(item.qtd_criancas) || null,
        valor_original: Number(item.valor_original) || null,
        valor_final: Number(item.valor_final) || null
      }));

      hoteis = reorder([...hoteis, ...mapped]);
      hotelImportText = '';
      hotelImportMsg = `${imported.length} hotel(is) importado(s). Revise os campos.`;
    } catch {
      hotelImportError = 'Não foi possível importar.';
    }
  }

  function handleImportPasseioText() {
    passeioImportMsg = null;
    passeioImportError = null;
    if (!passeioImportText.trim()) {
      passeioImportError = 'Cole o texto com os dados dos passeios.';
      return;
    }
    try {
      const lines = passeioImportText.split('\n').filter((l) => l.trim());
      const imported: RotPasseio[] = lines.map((line, idx) => {
        const p = newPasseio(idx);
        p.passeio = line.trim();
        return p;
      });
      passeios = reorder([...passeios, ...imported]);
      passeioImportText = '';
      passeioImportMsg = `${imported.length} linha(s) importada(s). Revise os campos.`;
    } catch {
      passeioImportError = 'Não foi possível importar.';
    }
  }

  function handleImportAereoText() {
    aereoImportMsg = null;
    aereoImportError = null;
    if (!aereoImportText.trim()) {
      aereoImportError = 'Cole o texto com os dados das passagens.';
      return;
    }
    try {
      const imported = parseImportedRoteiroAereo(aereoImportText, new Date());
      if (imported.length === 0) {
        aereoImportError = 'Nenhum trecho aéreo foi identificado no texto colado.';
        return;
      }

      const existingImported = transportes.map((item, index) => ({
        trecho: item.trecho || '',
        cia_aerea: item.cia_aerea || '',
        data_voo: item.data_voo || item.data_inicio || '',
        data_inicio: item.data_inicio || item.data_voo || '',
        data_fim: item.data_fim || item.data_voo || '',
        classe_reserva: item.classe_reserva || '',
        hora_saida: item.hora_saida || '',
        aeroporto_saida: item.aeroporto_saida || '',
        duracao_voo: item.duracao_voo || '',
        tipo_voo: item.tipo_voo || '',
        hora_chegada: item.hora_chegada || '',
        aeroporto_chegada: item.aeroporto_chegada || '',
        tarifa_nome: item.tarifa_nome || '',
        reembolso_tipo: item.reembolso_tipo || '',
        numero_voo: item.descricao || '',
        qtd_adultos: Number(item.qtd_adultos || 0),
        qtd_criancas: Number(item.qtd_criancas || 0),
        taxas: Number(item.taxas || 0),
        valor_total: Number(item.valor_total || 0),
        ordem: index
      }));

      const merged = mergeImportedRoteiroAereo(existingImported, imported);
      transportes = reorder(
        merged.map((item, idx) => ({
          ...newTransporte(idx),
          ordem: idx,
          tipo: 'Aéreo',
          trecho: item.trecho || '',
          cia_aerea: item.cia_aerea || '',
          data_voo: item.data_voo || '',
          data_inicio: item.data_inicio || item.data_voo || '',
          data_fim: item.data_fim || item.data_voo || '',
          classe_reserva: item.classe_reserva || '',
          hora_saida: item.hora_saida || '',
          aeroporto_saida: item.aeroporto_saida || '',
          duracao_voo: item.duracao_voo || '',
          tipo_voo: item.tipo_voo || '',
          hora_chegada: item.hora_chegada || '',
          aeroporto_chegada: item.aeroporto_chegada || '',
          tarifa_nome: item.tarifa_nome || '',
          reembolso_tipo: item.reembolso_tipo || '',
          descricao: item.numero_voo || '',
          qtd_adultos: item.qtd_adultos || null,
          qtd_criancas: item.qtd_criancas || null,
          taxas: item.taxas || null,
          valor_total: item.valor_total || null
        }))
      );
      aereoImportText = '';
      aereoImportMsg = `${imported.length} trecho(s) aéreo(s) importado(s). Revise os campos.`;
    } catch {
      aereoImportError = 'Não foi possível importar.';
    }
  }

  function extractStoragePath(url?: string | null): string | null {
    if (!url) return null;
    const marker = '/quotes/';
    const idx = url.indexOf(marker);
    return idx === -1 ? null : url.slice(idx + marker.length);
  }

  function blobToDataUrl(blob: Blob, fallbackMime?: string): Promise<string> {
    return new Promise((resolve) => {
      let finalBlob = blob;
      if (fallbackMime && (!blob.type || blob.type === 'application/octet-stream')) {
        finalBlob = new Blob([blob], { type: fallbackMime });
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve('');
      reader.readAsDataURL(finalBlob);
    });
  }

  function guessMimeFromPath(path: string): string {
    const lower = path.toLowerCase();
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.webp')) return 'image/webp';
    if (lower.endsWith('.gif')) return 'image/gif';
    if (lower.endsWith('.svg')) return 'image/svg+xml';
    return 'image/png';
  }

  async function storageImageToDataUrl(
    path?: string | null,
    url?: string | null
  ): Promise<string | null> {
    const storagePath = path || extractStoragePath(url);
    if (!storagePath) return null;

    try {
      const { data: blob, error } = await dados.storage.from('quotes').download(storagePath);
      if (error || !blob) return null;
      const dataUrl = await blobToDataUrl(blob, guessMimeFromPath(storagePath));
      return dataUrl || null;
    } catch {
      return null;
    }
  }

  async function resolvePreviewPdfAssets(): Promise<PreviewPdfAssets> {
    if (!incluirCabecalhoRodapePdf) return { complementUrl: null, qrUrl: null };

    const whatsappLink = construirLinkWhatsApp(
      pdfSettings.whatsapp,
      pdfSettings.whatsapp_codigo_pais
    );
    const qrSource = whatsappLink
      ? `/api/v1/qr?size=200&margin=1&text=${encodeURIComponent(whatsappLink)}`
      : null;

    const [complementUrl, qrUrl] = await Promise.all([
      storageImageToDataUrl(
        pdfSettings.imagem_complementar_path,
        pdfSettings.imagem_complementar_url
      ),
      qrSource ? fetchImageAsDataUrl(qrSource) : Promise.resolve(null)
    ]);

    return { complementUrl, qrUrl };
  }

  function buildRoteiroPreviewHtml(
    assets: PreviewPdfAssets = { qrUrl: null, complementUrl: null },
    modeloInicial: 'completo' | 'moderno' = 'completo'
  ) {
    return montarHtmlPreviewRoteiro(
      {
        dias,
        hoteis,
        passeios,
        transportes,
        investimentos,
        pagamentos,
        opcionais,
        nome,
        clienteNome,
        duracao,
        inicioCidade,
        fimCidade,
        incluiTexto,
        naoIncluiTexto,
        informacoesImportantes,
        mostrarInformacoesPdf,
        mostrarPagamentoPdf,
        incluirCabecalhoRodapePdf,
        mostrarRodapePdf,
        pdfSettings,
        totalInvestimento
      },
      assets,
      modeloInicial
    );
  }

  async function handlePreviewPdf() {
    if (!browser) return;
    previewingPdf = true;
    try {
      await pdfSettingsPromise; // as configurações do PDF carregam em segundo plano
      const assets = await resolvePreviewPdfAssets();
      const html = buildRoteiroPreviewHtml(assets, modeloPdfRoteiro);
      const previewUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const opened = safeOpenNewTab(previewUrl, ['blob:']);
      if (!opened) {
        throw new Error(
          'Não foi possível abrir a prévia do PDF. Verifique o bloqueador de pop-up.'
        );
      }
      window.setTimeout(() => URL.revokeObjectURL(previewUrl), 60000);
    } catch (err) {
      toast.error(toUserMessage(err, 'Erro ao visualizar PDF.'));
    } finally {
      previewingPdf = false;
    }
  }

  onMount(async () => {
    // Se o servidor já reconheceu a sessão nesta página, não espera a ressincronização
    // (eram duas idas à rede antes de começar a carregar o roteiro).
    const sessaoNoServidor = Boolean($page.data?.session);
    if (sessaoNoServidor) void ensureServerSessionCookie();
    else await ensureServerSessionCookie();
    void load();
    apiFetch<{ liberado?: boolean }>('/api/v1/roteiros/gerar-ia/permissao', {
      noCache: true,
      redirectOnForbidden: false,
      redirectOnUnauthorized: false
    })
      .then((payload) => {
        iaLiberada = Boolean(payload?.liberado);
      })
      .catch(() => {
        iaLiberada = false;
      });
  });

  onDestroy(() => {
    destroyed = true;
    loadSeq += 1;
    diasBuscaSeq += 1;
    clienteBuscaSeq += 1;
    vinculoSeq += 1;
    loadController?.abort();
    diasBuscaController?.abort();
    clienteBuscaController?.abort();
    vinculoController?.abort();
    if (clienteSearchTimeout) clearTimeout(clienteSearchTimeout);
    if (vinculoTimeout) clearTimeout(vinculoTimeout);
  });
</script>

<svelte:head>
  <title>{nome || 'Roteiro'} | VTUR</title>
</svelte:head>

{#if loading && !loadError}
  <div class="py-12">
    <LoadingState compact={true} />
  </div>
{:else if loadError}
  <div class="flex flex-col items-center justify-center py-16 text-center">
    <p class="mb-6 text-red-600 dark:text-red-400">{loadError}</p>
    <Button variant="secondary" href="/orcamentos/roteiros">
      <ArrowLeft size={16} class="mr-2" />
      Voltar para Roteiros
    </Button>
  </div>
{:else}
  <PageHeader
    title={nome || 'Roteiro'}
    subtitle="Edite o roteiro personalizado com hotéis, passeios, aéreo, itinerário, investimento e pagamento."
    color="clientes"
    breadcrumbs={[
      { label: 'Orçamentos', href: '/orcamentos' },
      { label: 'Roteiros', href: '/orcamentos/roteiros' },
      { label: nome || 'Roteiro' }
    ]}
    actions={[
      { label: 'Voltar', href: '/orcamentos/roteiros', variant: 'secondary', icon: ArrowLeft },
      {
        label: editandoDadosRoteiro ? 'Concluir edição' : 'Editar',
        onClick: () => (editandoDadosRoteiro = !editandoDadosRoteiro),
        variant: 'secondary',
        icon: Pencil
      }
    ]}
  />

  <!-- ─── Cabeçalho do roteiro ──────────────────────────────────────────── -->
  <div data-tour="roteiro-dados">
    <Card title="Dados do roteiro" color="clientes" class="mb-4">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div class="lg:col-span-2">
          {#if editandoDadosRoteiro}
            <FieldInput
              label="Nome"
              required
              bind:value={nome}
              placeholder="Nome do roteiro"
              id="rot-nome"
            />
          {:else}
            <p class="vtur-label">Nome <span class="text-red-500" aria-hidden="true">*</span></p>
            <p id="rot-nome" class="min-h-10 px-2.5 py-2.5 text-sm break-words text-slate-900">
              {nome || '—'}
            </p>
          {/if}
        </div>
        <div>
          {#if editandoDadosRoteiro}
            <FieldInput
              label="Duração (dias)"
              type="number"
              min="1"
              bind:value={duracao}
              placeholder="Ex: 7"
              id="rot-dur"
            />
          {:else}
            <p class="vtur-label">Duração (dias)</p>
            <p id="rot-dur" class="min-h-10 px-2.5 py-2.5 text-sm break-words text-slate-900">
              {duracao || '—'}
            </p>
          {/if}
        </div>
        <div class="lg:col-span-2">
          {#if editandoDadosRoteiro}
            <FieldInput
              id="rot-cidades-visitadas"
              label="Cidades Visitadas"
              bind:value={inicioCidade}
              placeholder="Ex: São Luís • Barreirinhas • Parnaíba • Teresina"
            />
          {:else}
            <p class="vtur-label">Cidades Visitadas</p>
            <p
              id="rot-cidades-visitadas"
              class="min-h-10 px-2.5 py-2.5 text-sm break-words text-slate-900"
            >
              {inicioCidade || '—'}
            </p>
          {/if}
        </div>
      </div>

      <div class="mt-4 border-t border-slate-100 pt-4">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            {#if editandoDadosRoteiro}
              <FieldInput
                label="Nome do cliente"
                bind:value={clienteNome}
                placeholder="Digite o nome do cliente"
                id="rot-cliente-nome"
              />
            {:else}
              <p class="vtur-label">Nome do cliente</p>
              <p
                id="rot-cliente-nome"
                class="min-h-10 px-2.5 py-2.5 text-sm break-words text-slate-900"
              >
                {clienteNome || '—'}
              </p>
            {/if}
          </div>
          <div>
            {#if editandoDadosRoteiro}
              <FieldInput
                label="Telefone/WhatsApp"
                bind:value={clienteTelefone}
                icon={Whatsapp}
                placeholder="(00) 00000-0000"
                mask="phone"
                id="rot-cliente-telefone"
              />
            {:else}
              <p class="vtur-label">Telefone/WhatsApp</p>
              <p
                id="rot-cliente-telefone"
                class="min-h-10 px-2.5 py-2.5 text-sm break-words text-slate-900"
              >
                {clienteTelefone || '—'}
              </p>
            {/if}
          </div>
          <div>
            {#if editandoDadosRoteiro}
              <FieldInput
                label="E-mail"
                type="email"
                bind:value={clienteEmail}
                placeholder="cliente@email.com"
                id="rot-cliente-email"
              />
            {:else}
              <p class="vtur-label">E-mail</p>
              <p
                id="rot-cliente-email"
                class="min-h-10 px-2.5 py-2.5 text-sm break-words text-slate-900"
              >
                {clienteEmail || '—'}
              </p>
            {/if}
          </div>
        </div>

        {#if editandoDadosRoteiro}
          <div class="mt-4">
            <label for="rot-vinculo-cliente" class="mb-1 block text-sm font-medium text-slate-700">
              Vincular cliente cadastrado <span class="font-normal text-slate-500">(opcional)</span>
            </label>

            {#if clienteId}
              <div
                class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div
                  class="bg-clientes-100 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                >
                  <User size={20} class="text-clientes-600" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium text-slate-900">{clienteNome}</p>
                  <p class="text-sm text-slate-500">Cliente cadastrado selecionado</p>
                </div>
                <Button
                  ariaLabel="Remover"
                  variant="ghost"
                  size="sm"
                  type="button"
                  on:click={limparClienteVinculo}
                >
                  <X size={16} />
                </Button>
              </div>
            {:else}
              <div class="relative">
                <FieldInput
                  id="rot-vinculo-cliente"
                  bind:value={vinculoQ}
                  label={null}
                  icon={Search}
                  on:input={() => {
                    showVinculo = true;
                  }}
                  on:focus={() => {
                    showVinculo = true;
                  }}
                  on:blur={() => {
                    setTimeout(() => {
                      showVinculo = false;
                    }, 200);
                  }}
                  placeholder="Buscar para vincular por nome, email ou CPF..."
                  class_name="w-full"
                  autocomplete="off"
                />
                {#if showVinculo && vinculoQ.length >= 2}
                  <div
                    class="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg"
                  >
                    {#if vinculoLoading}
                      <div class="px-4 py-3 text-sm text-slate-500">Buscando...</div>
                    {:else if vinculoResults.length > 0}
                      {#each vinculoResults as cliente}
                        <Button
                          type="button"
                          variant="unstyled"
                          size="sm"
                          on:click={() => selecionarClienteVinculo(cliente)}
                          class_name="block w-full rounded-none border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                        >
                          <p class="font-medium text-slate-900">{cliente.nome}</p>
                          <p class="text-sm text-slate-500">
                            {cliente.email || 'Sem email'}{cliente.whatsapp
                              ? ` • ${cliente.whatsapp}`
                              : ''}
                          </p>
                        </Button>
                      {/each}
                    {:else}
                      <div class="px-4 py-3 text-sm text-slate-500">
                        Nenhum cliente encontrado. Você pode preencher os dados manualmente acima.
                      </div>
                    {/if}
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </Card>
  </div>

  <!-- ─── Abas ──────────────────────────────────────────────────────────── -->
  <div data-tour="roteiro-abas">
    <Tabs
      className="vtur-tabs--wrap mb-4"
      mobileDropdown
      activeKey={abaAtiva}
      onSelect={selecionarAba}
      items={ABAS.map((aba) => ({
        key: aba.id,
        label: aba.label,
        badge: tabCounts[aba.id] > 0 ? tabCounts[aba.id] : null,
        status: completudeAbas[aba.id]?.status ?? null,
        statusTitle: completudeAbas[aba.id]?.motivo ?? null
      }))}
    />
  </div>

  {#if !editandoDadosRoteiro}
    <p
      class="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600"
      role="note"
    >
      <Pencil size={14} class="shrink-0" />
      Modo leitura: para alterar dias, hotéis, valores ou usar o “Gerar com IA”, clique em
      <strong>Editar</strong> no topo da página.
    </p>
  {/if}

  <fieldset
    disabled={!editandoDadosRoteiro}
    aria-label="Dados detalhados do roteiro"
    class="min-w-0 border-0 p-0"
  >
    <legend class="sr-only">Dados detalhados do roteiro</legend>
    <!-- ──────────────────── ABA: ITINERÁRIO ───────────────────────────────── -->
    {#if abaAtiva === 'itinerario'}
      <AbaItinerario
        bind:dias
        bind:diasImportError
        bind:diasImportMsg
        bind:showDiasBusca
        bind:showDiasImport
        {sugestoes}
        buscarDescricoes={abrirDescricoes}
        {abrirBuscaDias}
        abrirGeracaoIA={iaLiberada ? () => (showGerarIA = true) : undefined}
      />

      <!-- ──────────────────── ABA: HOTÉIS ──────────────────────────────────── -->
    {:else if abaAtiva === 'hoteis'}
      <AbaHoteis
        {HOTEL_CATEGORIA_OPTIONS}
        {HOTEL_REGIME_OPTIONS}
        {handleImportHotelText}
        bind:hoteis
        {hotelImportError}
        {hotelImportMsg}
        bind:hotelImportText
        {onHotelDateChange}
        {sugestoes}
      />

      <!-- ──────────────────── ABA: PASSEIOS ────────────────────────────────── -->
    {:else if abaAtiva === 'opcionais'}
      <AbaOpcionais
        bind:opcionais
        cidadesItinerario={dias.map((dia) => ({ cidade: dia.cidade, cidade_id: dia.cidade_id }))}
        passeiosIncorporados={passeios}
      />
    {:else if abaAtiva === 'aluguel-carro'}
      <AbaPasseios
        tituloCard="Aluguel de Carro"
        rotuloAdicionar="Adicionar aluguel de carro"
        PASSEIO_TIPO_OPTIONS={['Aluguel de Carro']}
        apenasTipos={['Aluguel de Carro']}
        {handleImportPasseioText}
        {passeioImportError}
        {passeioImportMsg}
        bind:passeioImportText
        bind:passeios
        {sugestoes}
      />
    {:else if abaAtiva === 'trem'}
      <AbaPasseios
        tituloCard="Trem"
        rotuloAdicionar="Adicionar trem"
        PASSEIO_TIPO_OPTIONS={['Trem']}
        apenasTipos={['Trem']}
        {handleImportPasseioText}
        {passeioImportError}
        {passeioImportMsg}
        bind:passeioImportText
        bind:passeios
        {sugestoes}
      />
    {:else if abaAtiva === 'seguro-viagem'}
      <AbaPasseios
        tituloCard="Seguro Viagem"
        rotuloAdicionar="Adicionar seguro viagem"
        PASSEIO_TIPO_OPTIONS={['Seguro Viagem']}
        apenasTipos={['Seguro Viagem']}
        {handleImportPasseioText}
        {passeioImportError}
        {passeioImportMsg}
        bind:passeioImportText
        bind:passeios
        {sugestoes}
      />
    {:else if abaAtiva === 'ingressos'}
      <AbaPasseios
        tituloCard="Ingressos"
        rotuloAdicionar="Adicionar ingresso"
        rotuloVazio="Nenhum ingresso adicionado."
        fonteCatalogo="ingressos"
        PASSEIO_TIPO_OPTIONS={['Ingresso']}
        apenasTipos={['Ingresso']}
        {handleImportPasseioText}
        {passeioImportError}
        {passeioImportMsg}
        bind:passeioImportText
        bind:passeios
        {sugestoes}
      />
    {:else if abaAtiva === 'passeios'}
      <AbaPasseios
        PASSEIO_TIPO_OPTIONS={PASSEIO_TIPO_OPTIONS.filter((tipo) => tipo !== 'Ingresso')}
        excetoTipos={['Trem', 'Aluguel de Carro', 'Seguro Viagem', 'Ingresso']}
        {handleImportPasseioText}
        {passeioImportError}
        {passeioImportMsg}
        bind:passeioImportText
        bind:passeios
        {sugestoes}
      />

      <!-- ──────────────────── ABA: AÉREO ───────────────────────────────────── -->
    {:else if abaAtiva === 'transporte'}
      <AbaTransporte
        {TRANSPORTE_TIPO_OPTIONS}
        {TRANSPORTE_TIPO_VOO_OPTIONS}
        {aereoImportError}
        {aereoImportMsg}
        bind:aereoImportText
        {handleImportAereoText}
        {onAereoValorChange}
        bind:transportes
      />

      <!-- ──────────────────── ABA: INVESTIMENTO ────────────────────────────── -->
    {:else if abaAtiva === 'investimento'}
      <AbaInvestimento
        {INVESTIMENTO_TIPO_OPTIONS}
        bind:investimentos
        {onInvestimentoChange}
        {totalInvestimento}
      />

      <!-- ──────────────────── ABA: PAGAMENTO ───────────────────────────────── -->
    {:else if abaAtiva === 'pagamento'}
      <AbaPagamento
        {PAGAMENTO_SERVICO_OPTIONS}
        bind:mostrarInformacoesPdf
        bind:mostrarPagamentoPdf
        bind:mostrarRodapePdf
        bind:pagamentos
        {sugestoes}
        {totalPagamento}
      />

      <!-- ──────────────────── ABA: INCLUSÕES ───────────────────────────────── -->
    {:else if abaAtiva === 'inclusoes'}
      <Card title="Inclusões / Não inclusões" color="clientes">
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <label class="vtur-label" for="inclui">O roteiro inclui</label>
            <FieldTextarea
              id="inclui"
              bind:value={incluiTexto}
              rows={12}
              class_name="w-full"
              monospace={true}
              placeholder="Uma inclusão por linha&#10;Ex: Passagem aérea&#10;Hotel com café da manhã&#10;Transfer aeroporto/hotel"
            />
            <p class="mt-1 text-xs text-slate-400">
              {incluiTexto.split('\n').filter((l) => l.trim()).length} linha(s)
            </p>
          </div>
          <div>
            <label class="vtur-label" for="nao-inclui">O roteiro NÃO inclui</label>
            <FieldTextarea
              id="nao-inclui"
              bind:value={naoIncluiTexto}
              rows={12}
              class_name="w-full"
              monospace={true}
              placeholder="Uma exclusão por linha&#10;Ex: Despesas pessoais&#10;Passeios opcionais&#10;Vistos"
            />
            <p class="mt-1 text-xs text-slate-400">
              {naoIncluiTexto.split('\n').filter((l) => l.trim()).length} linha(s)
            </p>
          </div>
        </div>
      </Card>

      <!-- ──────────────────── ABA: INFORMAÇÕES ─────────────────────────────── -->
    {:else if abaAtiva === 'informacoes'}
      <Card title="Informações importantes" color="clientes">
        <label class="vtur-label" for="info-imp">Informações importantes</label>
        <FieldTextarea
          id="info-imp"
          bind:value={informacoesImportantes}
          rows={20}
          class_name="w-full"
          monospace={true}
          placeholder="Documentos necessários, dicas, políticas de cancelamento, informações de bagagem, etc."
        />
        <p class="mt-1 text-xs text-slate-400">
          {informacoesImportantes.split('\n').filter((l) => l.trim()).length} linha(s)
        </p>
      </Card>
    {/if}
  </fieldset>

  <!-- ─── Ações do roteiro ─────────────────────────────────────────────── -->
  <div
    data-tour="roteiro-acoes"
    use:iconesComTooltip
    class="mt-6 flex flex-col gap-3 sm:sticky sm:bottom-0 sm:z-20 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white/95 sm:px-4 sm:py-3 sm:shadow-lg sm:backdrop-blur [&>*]:w-full sm:[&>*]:w-auto"
  >
    {#if abasPendentes.length > 0}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        class_name="text-amber-700 hover:bg-amber-50! sm:mr-auto"
        title={abasPendentes.map((aba) => `${aba.label}: ${aba.motivo}`).join('\n')}
        on:click={() => selecionarAba(abasPendentes[0].id)}
      >
        ⚠ {abasPendentes.length === 1
          ? `Pendência em ${abasPendentes[0].label}`
          : `${abasPendentes.length} pendências: ${abasPendentes.map((aba) => aba.label).join(', ')}`}
      </Button>
    {:else}
      <span class="text-sm text-emerald-700 sm:mr-auto">✓ Roteiro pronto para orçamento</span>
    {/if}
    <!-- Mobile: rótulo e seletor na mesma linha, ocupando a largura dos botões abaixo. -->
    <label
      class="flex w-full items-center gap-3 text-sm font-medium whitespace-nowrap text-slate-600 sm:w-auto sm:gap-2 sm:font-normal"
    >
      Modelo PDF
      <select
        bind:value={modeloPdfRoteiro}
        class="vtur-select-acao min-h-[2.75rem] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-700 sm:min-h-0 sm:flex-none sm:rounded-lg sm:px-2 sm:py-2"
      >
        <option value="completo">Padrão</option>
        <option value="moderno">Moderno</option>
      </select>
    </label>
    <Button type="button" variant="secondary" loading={previewingPdf} on:click={handlePreviewPdf}>
      <FileText size={16} class="mr-2" />
      Visualizar PDF
    </Button>
    <Button type="button" variant="ghost" loading={duplicating} on:click={duplicateRoteiro}>
      <Copy size={16} class="mr-2" />
      Duplicar roteiro
    </Button>
    <!-- Um único botão principal (Gerar Orçamento); Salvar fica sempre à vista como secundário. -->
    <Button type="button" variant="secondary" loading={saving} on:click={save}>
      <Save size={16} class="mr-2" />
      Salvar roteiro
    </Button>
    <Button type="button" variant="primary" color="orcamentos" on:click={abrirGerarOrcamento}>
      <DollarSign size={16} class="mr-2" />
      Gerar Orçamento
    </Button>
  </div>
{/if}

<Dialog
  bind:open={showGerarModal}
  title="Gerar Orçamento"
  description="Informe o cliente para criar o orçamento a partir deste roteiro."
  color="orcamentos"
  cancelText="Cancelar"
  confirmText="Gerar Orçamento"
  showConfirm={true}
  loading={gerarLoading}
  onCancel={() => {
    showGerarModal = false;
    gerarLoading = false;
  }}
  onConfirm={handleGerarOrcamento}
>
  <div class="space-y-4">
    <div>
      <FieldInput
        id="gerar-q"
        label="Buscar cliente"
        bind:value={gerarClienteQ}
        placeholder="Digite o nome..."
      />
      {#if gerarClienteLoading}
        <p class="mt-1 text-xs text-slate-400">Buscando...</p>
      {:else if gerarClienteResults.length > 0}
        <ul class="mt-1 rounded-lg border border-slate-200 bg-white shadow-sm">
          {#each gerarClienteResults as cliente}
            <li>
              <Button
                type="button"
                variant="ghost"
                class_name={`w-full justify-start rounded-none px-3 py-2 text-left text-sm hover:bg-slate-50! ${gerarClienteSel?.id === cliente.id ? 'bg-clientes-50 font-medium text-clientes-700 hover:bg-clientes-50!' : ''}`}
                on:click={() => {
                  gerarClienteSel = cliente;
                  gerarClienteQ = cliente.nome;
                  gerarClienteResults = [];
                }}
              >
                {cliente.nome}
                {#if cliente.email}<span class="ml-2 text-xs text-slate-400">{cliente.email}</span
                  >{/if}
              </Button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    {#if !gerarClienteSel}
      <FieldInput
        label="Ou informe o nome do cliente"
        bind:value={gerarClienteNome}
        placeholder="Nome do cliente"
        id="gerar-nome"
      />
    {:else}
      <div class="bg-clientes-50 text-clientes-700 rounded-lg px-3 py-2 text-sm">
        Cliente selecionado: <strong>{gerarClienteSel.nome}</strong>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          class_name="ml-2 px-0! py-0! text-xs text-slate-400 underline hover:bg-transparent! hover:text-slate-500!"
          on:click={() => {
            gerarClienteSel = null;
            gerarClienteQ = '';
          }}
        >
          <Trash2 size={14} class="mr-1" />
          Remover
        </Button>
      </div>
    {/if}
  </div>
</Dialog>

<Dialog
  bind:open={showDiasBusca}
  title="Buscar dias no banco"
  description="Reutilize descrições de dias de outros roteiros."
  color="orcamentos"
  size="lg"
  cancelText="Fechar"
  onCancel={() => {
    showDiasBusca = false;
    diasBuscaController?.abort();
  }}
>
  <div class="space-y-3">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <FieldInput label="Texto" bind:value={diasBuscaQ} placeholder="Palavra-chave..." id="db-q" />
      {#if diaBuscaAlvo}
        <p class="self-end pb-2 text-sm text-slate-600">Cidade: {diasBuscaDestino.cidade}</p>
      {:else}
        <CidadeRoteiro bind:destino={diasBuscaDestino} fieldId="db-cidade" />
      {/if}
    </div>

    <Button
      type="button"
      variant="primary"
      color="clientes"
      size="sm"
      loading={diasBuscaLoading}
      on:click={() => buscarDias(0)}
    >
      <Search size={14} class="mr-1" />
      Buscar
    </Button>

    {#if diasBuscaChave === chaveDestinoBusca() && diasBuscaResults.length > 0}
      <div class="max-h-72 overflow-y-auto rounded-lg border border-slate-200">
        {#each diasBuscaResults as dia}
          <div
            class="flex items-start justify-between gap-3 border-b border-slate-100 px-3 py-2 last:border-0"
          >
            <div class="text-sm">
              <span class="font-medium text-slate-700">{dia.cidade || '-'}</span>
              {#if dia.data}<span class="ml-2 text-xs text-slate-400">{dia.data}</span>{/if}
              {#if dia.percurso}<p class="mt-0.5 text-xs text-slate-500">{dia.percurso}</p>{/if}
              {#if dia.descricao}<p class="mt-0.5 text-xs whitespace-pre-wrap text-slate-600">
                  {dia.descricao}
                </p>{/if}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              class_name="shrink-0 border border-clientes-200 bg-clientes-100 px-2.5! py-1! text-xs font-medium text-clientes-700 hover:!bg-clientes-200"
              on:click={() => addDiaBanco(dia)}
            >
              <Plus size={16} class="mr-2" />{diaBuscaAlvo ? 'Incluir descrição' : 'Adicionar dia'}
            </Button>
          </div>
        {/each}
      </div>
      <div class="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={diasBuscaOffset === 0 || diasBuscaLoading}
          on:click={() => buscarDias(Math.max(0, diasBuscaOffset - 20))}>Anterior</Button
        >
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!diasBuscaTemMais || diasBuscaLoading}
          on:click={() => buscarDias(diasBuscaOffset + 20)}>Próxima</Button
        >
      </div>
    {:else if !diasBuscaLoading && diasBuscaRealizada && diasBuscaChave === chaveDestinoBusca()}
      <EmptyState size="sm" title="Nenhuma descrição encontrada para esta cidade" />
    {/if}
  </div>
</Dialog>

<Dialog
  bind:open={showDiasImport}
  title="Importar dia a dia do circuito"
  description="Cole o texto do circuito e o sistema monta os dias automaticamente."
  color="orcamentos"
  size="xl"
  cancelText="Cancelar"
  confirmText="Importar dias"
  showConfirm={true}
  onCancel={() => {
    showDiasImport = false;
    diasImportError = null;
    diasImportMsg = null;
  }}
  onConfirm={handleImportDiasText}
>
  <div class="space-y-3">
    <FieldTextarea
      bind:value={diasImportText}
      rows={12}
      class_name="w-full"
      monospace={true}
      placeholder={'Dia 1 - Chegada em Lisboa\nRecepcao no aeroporto e traslado ao hotel.\n\nDia 2 - Lisboa\nCity tour e tarde livre.'}
    />
    <p class="text-xs text-slate-500">
      Formatos aceitos: <strong>Dia 1 - Título</strong>, <strong>1º Dia - Título</strong> ou blocos separados
      por linha em branco.
    </p>
    {#if diasImportMsg}<p class="text-xs text-green-600">{diasImportMsg}</p>{/if}
    {#if diasImportError}<p class="text-xs text-red-600">{diasImportError}</p>{/if}
  </div>
</Dialog>

<GerarRoteiroIA
  bind:open={showGerarIA}
  inicial={inicialIA}
  {hoteis}
  {transportes}
  {passeios}
  onAplicar={aplicarRascunhoIA}
/>

<style lang="postcss">
  @reference "tailwindcss";
  :global(.vtur-label) {
    @apply mb-1 block text-sm font-medium text-slate-700;
  }
  :global(.vtur-label-xs) {
    @apply mb-1 block text-xs font-medium text-slate-600;
  }
</style>
