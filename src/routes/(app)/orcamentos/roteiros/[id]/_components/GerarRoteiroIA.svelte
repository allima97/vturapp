<script lang="ts">
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { FieldInput, FieldSelect, FieldTextarea } from '$lib/components/ui';
  import Dialog from '$lib/components/ui/Dialog.svelte';
  import { apiPost } from '$lib/services/api';
  import { toUserMessage } from '$lib/utils/errors';
  import { diaDaData } from '$lib/roteiroIA/itens';
  import { extrairEstadiasDoTexto } from '$lib/roteiroIA/estadias';
  import { diasLivresParaParques, distribuirParques, parquesValidos } from '$lib/roteiroIA/estilos';
  import {
    avaliarItem,
    ddmm,
    estadiasDaTela,
    lerNoitesDoTexto,
    linhasPorNoites,
    noitesDaLinha,
    periodoDaViagem,
    planoDaTela,
    problemasEstadias,
    somarDias,
    type LinhaEstadia
  } from '$lib/roteiroIA/tela';
  import {
    ESTILOS_IA,
    type EstiloRoteiroIA,
    PASSEIOS_IA,
    REGIMES_IA,
    TRASLADOS_IA,
    TRECHOS_IA,
    type ItemRoteiroIA,
    type ModoAplicacaoIA,
    type PasseiosIA,
    type PedidoRoteiroIA,
    type RascunhoRoteiroIA,
    type RegimeIA,
    type TipoTrechoIA,
    type TrasladoIA,
    type TrechoIA
  } from '$lib/roteiroIA/tipos';
  import {
    aplicarEstadiasNosHoteis,
    compararComHoteis,
    itensDoRoteiro,
    linhasDosHoteis,
    type ItemCandidato
  } from './estadias-hoteis';
  import { newHotel, type RotHotel, type RotPasseio, type RotTransporte } from './tipos';

  let {
    open = $bindable(),
    inicial,
    hoteis = [],
    transportes = [],
    passeios = [],
    onAplicar
  }: {
    open: boolean;
    /** Valores sugeridos a partir do que já está no roteiro. */
    inicial: Partial<PedidoRoteiroIA>;
    /** Abas do roteiro: as estadias vêm dos hotéis e os itens contratados das demais. */
    hoteis?: RotHotel[];
    transportes?: RotTransporte[];
    passeios?: RotPasseio[];
    /** hoteisAtualizados: a aba Hotéis com as estadias gravadas (quando o consultor pediu). */
    onAplicar: (
      rascunho: RascunhoRoteiroIA,
      modo: ModoAplicacaoIA,
      hoteisAtualizados: RotHotel[] | null
    ) => void;
  } = $props();

  // ── Estado ────────────────────────────────────────────────────────────
  type Aba = 'estadias' | 'descrever';
  let aba: Aba = $state('estadias');
  let origem = $state('');
  let adultos = $state('2');
  let criancas = $state('0');
  let perfil = $state('');
  let preferencias = $state('');
  let modo: ModoAplicacaoIA = $state('substituir');
  let novaVersao = $state(false);
  let estilo: EstiloRoteiroIA = $state('geral');
  let parquesTexto = $state('');
  // Versão nova é do zero: substitui tudo o que já está preenchido.
  $effect(() => {
    if (novaVersao && modo !== 'substituir') modo = 'substituir';
  });
  let gerando = $state(false);
  let erro = $state('');

  let seq = 0;
  const novoId = () => `e${++seq}`;
  let linhas: LinhaEstadia[] = $state([]);
  let vooNoturno = $state(true);
  let colarAberto = $state(false);
  let textoColado = $state('');
  let salvarHoteis = $state(true);
  let removerExtras: number[] = $state([]);
  let verDiffHoteis = $state(false);

  // Descrever a viagem
  let textoLivre = $state('');
  let embarque = $state('');
  let volta = $state('');
  let destinosTexto = $state('');
  let diasComoNoites = $state(true);
  let leituraFeita = $state(false);

  // Itens já contratados: guarda os desmarcados (o resto vai para a IA).
  let desmarcados: string[] = $state([]);

  let trechos: TrechoIA[] = $state([]);
  // Serviços: tipo vazio = não informar; cidades vazias = em todas as cidades.
  let regime = $state({ tipo: '' as RegimeIA | '', cidades: [] as string[] });
  let traslados = $state({ tipo: '' as TrasladoIA | '', cidades: [] as string[] });
  let servicoPasseios = $state({ tipo: '' as PasseiosIA | '', cidades: [] as string[] });

  // ── Derivados: estadias → período → plano ───────────────────────────
  const estadias = $derived(estadiasDaTela(linhas));
  const problemas = $derived(problemasEstadias(linhas));
  const bloqueia = $derived(problemas.some((p) => p.bloqueia));

  const candidatos: ItemCandidato[] = $derived(itensDoRoteiro(transportes, passeios));
  const usados = $derived(candidatos.filter((c) => !desmarcados.includes(c.chave)));
  const voosUsados = $derived(
    usados
      .filter((c) => c.item.tipo === 'aereo' && c.item.data)
      .map((c) => c.item.data as string)
      .sort()
  );
  // Voos marcados definem embarque e volta; sem eles vale o "voo noturno".
  const embarqueVoo = $derived(
    estadias.length && voosUsados[0] && voosUsados[0] <= estadias[0].data_inicio
      ? voosUsados[0]
      : ''
  );
  const voltaVoo = $derived.by(() => {
    const ultimo = voosUsados[voosUsados.length - 1];
    const fim = estadias.reduce((u, e) => (e.data_fim > u ? e.data_fim : u), '');
    return ultimo && fim && ultimo >= fim ? ultimo : '';
  });
  const periodo = $derived(
    periodoDaViagem(estadias, {
      vooNoturno,
      embarque: embarqueVoo || undefined,
      volta: voltaVoo || undefined
    })
  );
  const plano = $derived(planoDaTela(origem, estadias, periodo));
  const totalNoites = $derived(
    linhas.reduce((s, l) => s + (l.cidade.trim() ? noitesDaLinha(l) || 0 : 0), 0)
  );

  const CORES = [
    '#2563eb',
    '#0d9488',
    '#c2410c',
    '#7c3aed',
    '#be185d',
    '#0369a1',
    '#4d7c0f',
    '#b45309'
  ];
  const ordemCidades = $derived(
    estadias
      .map((e) => e.cidade.toLocaleLowerCase('pt-BR'))
      .filter((c, i, arr) => arr.indexOf(c) === i)
  );
  const corDaCidade = (c: string) => {
    const i = ordemCidades.indexOf(c.toLocaleLowerCase('pt-BR'));
    return i < 0 ? '#94a3b8' : CORES[i % CORES.length];
  };
  const corDaLinha = (l: LinhaEstadia) =>
    l.cidade.trim() ? corDaCidade(l.cidade.trim()) : '#cbd5e1';

  const faixas = $derived.by(() => {
    const lista: { rotulo: string; peso: number; cor: string }[] = [];
    for (const p of plano) {
      const chave =
        p.tipo === 'saida'
          ? 'voo'
          : p.tipo === 'retorno' && !p.percurso
            ? 'volta'
            : p.cidade || '?';
      const ultima = lista[lista.length - 1];
      if (ultima && ultima.rotulo === chave) ultima.peso++;
      else
        lista.push({
          rotulo: chave,
          peso: 1,
          cor:
            chave === 'voo' || chave === 'volta'
              ? '#94a3b8'
              : p.cidade
                ? corDaCidade(p.cidade)
                : '#f59e0b'
        });
    }
    return lista;
  });

  const TIPO_DIA: Record<string, string> = {
    saida: 'embarque',
    chegada: 'chegada e check-in',
    estadia: 'dia na cidade',
    troca: 'troca de cidade',
    retorno: 'retorno',
    livre: 'sem hotel: a IA decide'
  };

  // ── Itens já contratados ────────────────────────────────────────────
  function avaliacao(c: ItemCandidato) {
    if (!periodo || !plano.length) return { dia: null, aviso: null };
    return avaliarItem(c.item, plano, periodo.inicio);
  }

  function usoDoItem(c: ItemCandidato): string {
    const it = c.item;
    if (it.tipo === 'seguro') return 'Entra em “O que inclui”.';
    if (!periodo || !plano.length) return 'Informe as estadias para ver o dia.';
    const n = diaDaData(it.data, periodo.inicio, plano.length);
    const m = diaDaData(it.data_fim, periodo.inicio, plano.length);
    if (!n) return it.tipo === 'traslado' ? 'Entra em “O que inclui”.' : '';
    switch (it.tipo) {
      case 'aereo':
        return m && m !== n ? `Dia ${n}: embarque · dia ${m}: chegada` : `Dia ${n}: voo`;
      case 'carro':
        return m && m !== n
          ? `Dias ${n} a ${m} de carro (retirada e devolução)`
          : `Dia ${n}: retirada do carro`;
      case 'passeio':
        return m && m > n
          ? `Dias ${n} a ${m}, como passeio incluído`
          : `Dia ${n}, como passeio incluído`;
      case 'ingresso':
        return `Fixo no dia ${n}; a IA monta o resto do dia em volta`;
      default:
        return `Dia ${n}`;
    }
  }

  function alternarItem(chave: string) {
    desmarcados = desmarcados.includes(chave)
      ? desmarcados.filter((c) => c !== chave)
      : [...desmarcados, chave];
  }

  const etiquetasPorDia = $derived.by(() => {
    const mapa = new Map<number, string[]>();
    if (!periodo || !plano.length) return mapa;
    const add = (dia: number | null, t: string) => {
      if (!dia) return;
      mapa.set(dia, [...(mapa.get(dia) || []), t]);
    };
    for (const c of usados) {
      const it = c.item;
      const n = diaDaData(it.data, periodo.inicio, plano.length);
      const m = diaDaData(it.data_fim, periodo.inicio, plano.length);
      if (it.tipo === 'aereo') {
        add(n, 'voo');
        if (m !== n) add(m, 'chegada voo');
      } else if (it.tipo === 'carro') {
        add(n, 'retirada carro');
        if (m !== n) add(m, 'devolução carro');
      } else if (it.tipo === 'trem') add(n, 'trem');
      else if (it.tipo !== 'seguro')
        add(n, it.nome.length > 18 ? `${it.nome.slice(0, 17)}…` : it.nome);
    }
    return mapa;
  });

  const GRUPOS: { chave: ItemCandidato['grupo']; titulo: string }[] = [
    { chave: 'deslocamentos', titulo: 'Deslocamentos' },
    { chave: 'programacao', titulo: 'Programação com data' },
    { chave: 'inclui', titulo: 'Vão para “O que inclui”' }
  ];
  const ROTULO_TIPO: Record<string, { texto: string; classe: string }> = {
    aereo: { texto: 'Aéreo', classe: 'bg-blue-100 text-blue-800' },
    trem: { texto: 'Trem', classe: 'bg-sky-100 text-sky-800' },
    transporte: { texto: 'Transp.', classe: 'bg-sky-100 text-sky-800' },
    carro: { texto: 'Carro', classe: 'bg-violet-100 text-violet-800' },
    ingresso: { texto: 'Ingresso', classe: 'bg-orange-100 text-orange-800' },
    passeio: { texto: 'Passeio', classe: 'bg-green-100 text-green-800' },
    seguro: { texto: 'Seguro', classe: 'bg-slate-200 text-slate-700' },
    traslado: { texto: 'Traslado', classe: 'bg-slate-200 text-slate-700' }
  };

  // ── Ao abrir: preenche com o que o roteiro já tem ───────────────────
  let preenchido = false;
  $effect(() => {
    if (!open) {
      preenchido = false;
      return;
    }
    if (preenchido) return;
    preenchido = true;
    if (!origem && inicial.origem) origem = inicial.origem;
    if (!linhas.length) linhas = linhasDosHoteis(hoteis, novoId);
    if (!linhas.length) {
      aba = 'descrever';
      if (!destinosTexto && inicial.destinos?.length) destinosTexto = inicial.destinos.join(', ');
      if (!embarque && inicial.data_inicio) embarque = inicial.data_inicio;
      if (!volta && inicial.data_fim) volta = inicial.data_fim;
    }
    // Itens que não batem com as estadias começam desmarcados.
    desmarcados = candidatos.filter((c) => avaliacao(c).aviso).map((c) => c.chave);
  });

  // ── Aba Hotéis ──────────────────────────────────────────────────────
  const comparacao = $derived(compararComHoteis(linhas, hoteis));
  const resumoHoteis = $derived.by(() => {
    const conta = (a: string) => comparacao.linhas.filter((l) => l.acao === a).length;
    const partes = [
      conta('novo') && `${conta('novo')} novo(s)`,
      conta('atualiza') && `${conta('atualiza')} atualizado(s)`,
      conta('igual') && `${conta('igual')} sem mudança`,
      removerExtras.length && `${removerExtras.length} removido(s)`
    ].filter(Boolean);
    return partes.join(' · ') || 'nada a mudar';
  });
  const hotelMudaAlgo = $derived(
    comparacao.linhas.some((l) => l.acao !== 'igual') || removerExtras.length > 0
  );

  function alternarExtra(i: number) {
    removerExtras = removerExtras.includes(i)
      ? removerExtras.filter((x) => x !== i)
      : [...removerExtras, i];
  }

  // ── Ações da tabela ─────────────────────────────────────────────────
  function adicionarLinha() {
    const ultima = linhas[linhas.length - 1];
    const ci = ultima?.data_fim || '';
    linhas = [
      ...linhas,
      { id: novoId(), cidade: '', hotel: '', data_inicio: ci, data_fim: ci ? somarDias(ci, 1) : '' }
    ];
  }
  function removerLinha(id: string) {
    linhas = linhas.filter((l) => l.id !== id);
  }
  function importarHoteis() {
    linhas = linhasDosHoteis(hoteis, novoId);
    removerExtras = [];
  }

  const leituraColada = $derived(colarAberto && textoColado.trim() ? lerColado(textoColado) : null);
  function lerColado(texto: string) {
    // Mesmo leitor do servidor: "em Lisboa, período de 10 fev a 17 fev 2027…".
    const ref = linhas[0]?.data_inicio || embarque || new Date().toISOString().slice(0, 10);
    return extrairEstadiasDoTexto(texto, ref);
  }
  function usarColado() {
    if (!leituraColada?.length) return;
    linhas = leituraColada.map((e) => ({ id: novoId(), hotel: '', ...e }));
    colarAberto = false;
    textoColado = '';
  }

  // ── Descrever a viagem ──────────────────────────────────────────────
  const leitura = $derived(lerNoitesDoTexto(textoLivre, diasComoNoites));
  const primeiroCheckinDescrito = $derived(
    embarque ? (vooNoturno ? somarDias(embarque, 1) : embarque) : ''
  );
  const linhasDescritas = $derived(
    leitura.cidades.length && primeiroCheckinDescrito
      ? linhasPorNoites(leitura.cidades, primeiroCheckinDescrito, () => 'pre')
      : []
  );
  const listaDescrita = $derived(
    linhasDescritas.length
      ? linhasDescritas
      : leitura.cidades.map((c) => ({ cidade: c.cidade, data_inicio: '', data_fim: '' }))
  );
  function confirmarDescritas() {
    linhas = linhasDescritas.map((l) => ({ ...l, id: novoId() }));
    leituraFeita = false;
    aba = 'estadias';
  }
  const destinosDescritos = $derived(
    destinosTexto
      .split(/[,;\n]|→|->/)
      .map((d) => d.trim())
      .filter(Boolean)
  );

  // ── Serviços (mesmo formulário de antes, agora recolhido) ───────────
  const cidadesDoPedido = $derived(
    aba === 'estadias' ? ordemCidadesOriginais() : destinosDescritos
  );
  function ordemCidadesOriginais() {
    const vistas = new Set<string>();
    return estadias
      .map((e) => e.cidade)
      .filter((c) => {
        const k = c.toLocaleLowerCase('pt-BR');
        if (vistas.has(k)) return false;
        vistas.add(k);
        return true;
      });
  }
  const cidadesSugeridas = $derived([origem.trim(), ...cidadesDoPedido].filter(Boolean));

  // Cidade removida dos destinos sai também da abrangência dos serviços.
  $effect(() => {
    const validas = new Set(cidadesDoPedido);
    for (const s of [regime, traslados, servicoPasseios])
      if (s.cidades.some((c) => !validas.has(c)))
        s.cidades = s.cidades.filter((c) => validas.has(c));
  });

  function adicionarTrecho(tipo: TipoTrechoIA) {
    const primeiro = cidadesDoPedido[0] || '';
    const ultimo = cidadesDoPedido[cidadesDoPedido.length - 1] || '';
    if (tipo === 'aereo_ida')
      trechos = [
        ...trechos,
        { tipo: 'aereo_ida', de: origem.trim(), para: primeiro },
        { tipo: 'aereo_volta', de: ultimo, para: origem.trim() }
      ];
    else trechos = [...trechos, { tipo, de: '', para: '' }];
  }

  function alternarCidade(s: { cidades: string[] }, cidade: string | null) {
    if (cidade === null) s.cidades = [];
    else
      s.cidades = s.cidades.includes(cidade)
        ? s.cidades.filter((c) => c !== cidade)
        : [...s.cidades, cidade];
  }

  const servico = <T extends string>(s: { tipo: T | ''; cidades: string[] }) =>
    s.tipo ? { tipo: s.tipo as T, cidades: [...s.cidades] } : undefined;

  // ── Gerar ───────────────────────────────────────────────────────────
  const podeGerar = $derived(
    aba === 'estadias'
      ? Boolean(origem.trim() && estadias.length && periodo && !bloqueia)
      : Boolean(
          origem.trim() &&
          (linhasDescritas.length ||
            (destinosDescritos.length && embarque && volta && volta >= embarque))
        )
  );
  // ── Estilo ──────────────────────────────────────────────────────────
  const parques = $derived(parquesValidos(parquesTexto));
  const temCarro = $derived(usados.some((c) => c.item.tipo === 'carro'));
  const totalDiasDescrito = $derived(
    embarque && volta && volta >= embarque
      ? Math.round((Date.parse(volta) - Date.parse(embarque)) / 864e5) + 1
      : 0
  );
  const contaParques = $derived.by(() => {
    const livres =
      aba === 'estadias' && plano.length
        ? diasLivresParaParques(plano, plano.length, cidadesDoPedido.length)
        : totalDiasDescrito
          ? diasLivresParaParques(null, totalDiasDescrito, Math.max(1, destinosDescritos.length))
          : null;
    if (livres === null) return '';
    if (!parques.length) return `${livres} dia(s) livre(s) para parques. A IA escolhe os parques.`;
    const d = distribuirParques(parques.length, livres);
    if (!d.cabem) return 'Não há dia inteiro livre para parques.';
    return [
      `${livres} dia(s) livre(s) · ${d.cabem} parque(s)`,
      d.descansos ? `${d.descansos} descanso(s) entre parques` : '',
      d.seguidos ? `${d.seguidos} vez(es) parques seguidos (os mais leves)` : '',
      d.sobram ? `${d.sobram} não cabe(m) e vira(m) opcional` : ''
    ]
      .filter(Boolean)
      .join(' · ');
  });
  const ESTILOS = Object.entries(ESTILOS_IA) as [
    EstiloRoteiroIA,
    { rotulo: string; resumo: string }
  ][];

  const textoBotao = $derived(
    gerando
      ? 'Gerando… pode levar até 2 minutos'
      : aba === 'estadias' && bloqueia
        ? 'Corrija as estadias para gerar'
        : aba === 'estadias' && plano.length
          ? `Gerar roteiro · ${plano.length} dias`
          : 'Gerar roteiro'
  );

  async function gerar() {
    erro = '';
    // Texto já lido em estadias: confirma e gera pelo plano (mais preciso).
    if (aba === 'descrever' && linhasDescritas.length) confirmarDescritas();
    if (!podeGerar) {
      erro =
        aba === 'estadias'
          ? bloqueia
            ? 'Corrija as estadias marcadas na prévia antes de gerar.'
            : 'Informe a origem e ao menos uma estadia com cidade, check-in e check-out.'
          : embarque && volta && volta < embarque
            ? 'A data de volta está antes do embarque. Confira o ano.'
            : 'Preencha origem, destinos, embarque e volta (ou use “Montar estadias”).';
      return;
    }
    const itens: ItemRoteiroIA[] = usados.map((c) => c.item);
    const base = {
      origem: origem.trim(),
      adultos: Number(adultos) || 0,
      criancas: Number(criancas) || 0,
      perfil: perfil.trim(),
      ...(novaVersao ? { nova_versao: true } : {}),
      trechos: trechos
        .map((t) => ({ ...t, de: t.de.trim(), para: t.para.trim() }))
        .filter((t) => t.de || t.para),
      regime: servico(regime),
      traslados: servico(traslados),
      passeios: servico(servicoPasseios),
      ...(itens.length ? { itens } : {}),
      ...(estilo !== 'geral' ? { estilo } : {}),
      ...(estilo === 'parques' && parques.length ? { parques } : {})
    };
    const pedido: PedidoRoteiroIA =
      aba === 'estadias' && periodo
        ? {
            ...base,
            destinos: cidadesDoPedido,
            data_inicio: periodo.inicio,
            data_fim: periodo.fim,
            observacoes: preferencias.trim(),
            estadias
          }
        : {
            ...base,
            destinos: destinosDescritos,
            data_inicio: embarque,
            data_fim: volta,
            observacoes: [textoLivre.trim(), preferencias.trim()].filter(Boolean).join('\n')
          };
    gerando = true;
    try {
      // A geração pode levar até ~2 minutos em roteiros longos.
      const rascunho = await apiPost<RascunhoRoteiroIA>(
        '/api/v1/roteiros/gerar-ia',
        pedido,
        undefined,
        180_000
      );
      const hoteisAtualizados =
        aba === 'estadias' && salvarHoteis && hotelMudaAlgo
          ? aplicarEstadiasNosHoteis(hoteis, comparacao, new Set(removerExtras), newHotel)
          : null;
      onAplicar(rascunho, modo, hoteisAtualizados);
      novaVersao = false;
      open = false;
    } catch (err) {
      erro = toUserMessage(err, 'Não foi possível gerar o roteiro.');
    } finally {
      gerando = false;
    }
  }

  const inputMini =
    'w-full min-w-0 rounded-lg border border-slate-300 bg-gray-50 px-2 py-1.5 text-sm text-slate-800 focus:border-blue-400 focus:outline-hidden';
  const selectMini =
    'w-full rounded-lg border border-slate-300 bg-gray-50 px-2 py-1.5 text-sm text-slate-800 focus:border-blue-400 focus:outline-hidden';
  const chip = (ativo: boolean) =>
    `rounded-full border px-2 py-0.5 text-xs ${ativo ? 'border-blue-400 bg-blue-50 text-blue-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`;
  const botaoChip =
    'rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50';
  const gradeEstadias =
    'grid grid-cols-[1.5rem_1fr_1fr] gap-1.5 sm:grid-cols-[1.5rem_1.1fr_1.5fr_8.5rem_8.5rem_3rem_2rem] sm:items-center';
</script>

{#snippet abrangencia(s: { tipo: string; cidades: string[] }, rotulo: string)}
  {#if s.tipo && s.tipo !== 'sem' && cidadesDoPedido.length > 1}
    <div class="mt-1.5 flex flex-wrap gap-1" role="group" aria-label={`Onde: ${rotulo}`}>
      <button
        type="button"
        class={chip(!s.cidades.length)}
        aria-pressed={!s.cidades.length}
        onclick={() => alternarCidade(s, null)}>Todas</button
      >
      {#each cidadesDoPedido as cidade (cidade)}
        <button
          type="button"
          class={chip(s.cidades.includes(cidade))}
          aria-pressed={s.cidades.includes(cidade)}
          onclick={() => alternarCidade(s, cidade)}>{cidade}</button
        >
      {/each}
    </div>
  {/if}
{/snippet}

<Dialog
  bind:open
  title="Gerar roteiro com IA"
  description="A IA escreve o dia a dia, os opcionais e as inclusões. As cidades e as noites de cada dia vêm das estadias. Valores, voos e nomes de hotel nunca vão para o texto. Nada é salvo até você clicar em Salvar."
  size="xl"
  color="clientes"
  showConfirm
  confirmText={textoBotao}
  loading={gerando}
  confirmDisabled={gerando}
  onConfirm={gerar}
>
  <datalist id="ia-cidades">
    {#each cidadesSugeridas as cidade (cidade)}<option value={cidade}></option>{/each}
  </datalist>

  <div class="space-y-4">
    <!-- Como informar a viagem -->
    <div
      class="flex w-fit gap-1 rounded-xl bg-slate-100 p-1"
      role="tablist"
      aria-label="Como informar a viagem"
    >
      {#each [{ k: 'estadias', t: 'Tenho as datas e hotéis' }, { k: 'descrever', t: 'Descrever a viagem' }] as opcao (opcao.k)}
        <button
          type="button"
          role="tab"
          aria-selected={aba === opcao.k}
          class={`rounded-lg px-3 py-1.5 text-sm ${aba === opcao.k ? 'bg-white font-semibold text-blue-800 shadow-sm' : 'font-medium text-slate-600 hover:text-slate-800'}`}
          onclick={() => (aba = opcao.k as Aba)}>{opcao.t}</button
        >
      {/each}
    </div>

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="col-span-2">
        <FieldInput
          label="Cidade de origem"
          ajuda="De onde o cliente sai. Entra no primeiro e no último dia do roteiro."
          required
          bind:value={origem}
          placeholder="São Paulo"
        />
      </div>
      <FieldInput label="Adultos" type="number" min="1" bind:value={adultos} />
      <FieldInput label="Crianças" type="number" min="0" bind:value={criancas} />
    </div>

    <!-- ── Objetivo da viagem ─────────────────────────────────────── -->
    <fieldset id="ia-estilo">
      <legend class="mb-1.5 text-sm font-medium text-slate-700">Objetivo da viagem</legend>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {#each ESTILOS as [valor, e] (valor)}
          <label
            class={`flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 ${estilo === valor ? 'border-blue-400 bg-blue-50 ring-1 ring-blue-200' : 'border-slate-200 hover:bg-slate-50'}`}
          >
            <input type="radio" name="ia-estilo" class="mt-1" value={valor} bind:group={estilo} />
            <span>
              <span class="block text-sm font-semibold text-slate-800">{e.rotulo}</span>
              <span class="block text-xs text-slate-500">{e.resumo}</span>
            </span>
          </label>
        {/each}
      </div>
      {#if estilo === 'geral' && temCarro}
        <p class="mt-2 text-xs text-slate-600">
          Há aluguel de carro nos itens do roteiro.
          <a
            href="#ia-estilo"
            class="font-medium text-blue-700 underline"
            onclick={(e) => {
              e.preventDefault();
              estilo = 'fly_drive';
            }}>Usar Fly &amp; Drive</a
          >
        </p>
      {/if}
      {#if estilo === 'fly_drive'}
        <p class="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          O dia a dia sai como sugestão (o viajante pode adaptar), com distância em km, tempo e rota
          em cada trajeto de carro.
          {#if !temCarro}
            Sem aluguel de carro nos itens: a IA considera a retirada no aeroporto de chegada e a
            devolução no de partida.
          {/if}
        </p>
      {:else if estilo === 'parques'}
        <div class="mt-2 space-y-1">
          <FieldInput
            label="Parques desejados (opcional, na ordem de preferência)"
            bind:value={parquesTexto}
            placeholder="Ex.: Magic Kingdom, Epcot, Universal Studios, SeaWorld, Busch Gardens"
          />
          {#if contaParques}
            <p class="text-xs text-slate-600">{contaParques}</p>
          {/if}
        </div>
      {/if}
    </fieldset>

    {#if aba === 'estadias'}
      <!-- ── Estadias ─────────────────────────────────────────────── -->
      <fieldset class="rounded-xl border border-blue-200 p-3">
        <legend class="px-1 text-sm font-medium text-slate-700"
          >Estadias — noites em cada cidade</legend
        >
        <div class="mb-2 flex flex-wrap items-start justify-between gap-2">
          <p class="text-xs text-slate-500">
            Definem a cidade de cada dia. A IA não muda essas datas.
          </p>
          <div class="flex flex-wrap gap-1.5">
            {#if hoteis.some((h) => h.cidade && h.data_inicio && h.data_fim)}
              <button type="button" class={botaoChip} onclick={importarHoteis}>
                Importar da aba Hotéis ({hoteis.filter(
                  (h) => h.cidade && h.data_inicio && h.data_fim
                ).length})
              </button>
            {/if}
            <button
              type="button"
              class={botaoChip}
              aria-expanded={colarAberto}
              onclick={() => (colarAberto = !colarAberto)}>Colar texto</button
            >
          </div>
        </div>

        {#if colarAberto}
          <div
            class="mb-3 space-y-2 rounded-lg border border-dashed border-blue-300 bg-blue-50/40 p-3"
          >
            <FieldTextarea
              label="Cole o itinerário (e-mail do fornecedor, mensagem do cliente…)"
              bind:value={textoColado}
              rows={3}
              placeholder="Ex.: em Lisboa, período de 10 fev a 17 fev 2027; em Porto, período de 17 fev a 20 fev 2027"
            />
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs text-slate-600">
                {#if !textoColado.trim()}
                  Use “em &lt;cidade&gt;, período de &lt;data&gt; a &lt;data&gt;”.
                {:else if leituraColada?.length}
                  {leituraColada.length} estadia(s) encontrada(s):
                  {leituraColada
                    .map((e) => `${e.cidade} ${ddmm(e.data_inicio)}–${ddmm(e.data_fim)}`)
                    .join(', ')}.
                {:else}
                  Nenhuma estadia com período encontrada no texto.
                {/if}
              </span>
              <button
                type="button"
                class="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                disabled={!leituraColada?.length}
                onclick={usarColado}>Usar estas estadias</button
              >
            </div>
          </div>
        {/if}

        <div
          class={`${gradeEstadias} hidden px-0.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase sm:grid`}
          aria-hidden="true"
        >
          <span></span><span>Cidade</span><span>Hotel (opcional)</span><span>Check-in</span><span
            >Check-out</span
          ><span class="text-center">Noites</span><span></span>
        </div>
        <div class="mt-1 space-y-2 sm:space-y-1.5">
          {#each linhas as linha, i (linha.id)}
            <div
              class={`${gradeEstadias} rounded-lg border border-slate-200 p-2 sm:border-0 sm:p-0`}
            >
              <span
                class="flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={`background:${corDaLinha(linha)}`}
                aria-hidden="true">{i + 1}</span
              >
              <input
                class={`${inputMini} col-span-5 sm:col-span-1`}
                list="ia-cidades"
                bind:value={linha.cidade}
                placeholder="Cidade"
                aria-label="Cidade da estadia {i + 1}"
              />
              <input
                class={`${inputMini} col-span-6 sm:col-span-1`}
                bind:value={linha.hotel}
                placeholder="Nome do hotel"
                aria-label="Hotel da estadia {i + 1}"
              />
              <input
                class={`${inputMini} col-span-3 sm:col-span-1`}
                type="date"
                bind:value={linha.data_inicio}
                aria-label="Check-in da estadia {i + 1}"
              />
              <input
                class={`${inputMini} col-span-3 sm:col-span-1`}
                type="date"
                bind:value={linha.data_fim}
                min={linha.data_inicio || null}
                aria-label="Check-out da estadia {i + 1}"
              />
              <span
                class="col-span-4 text-sm font-semibold text-slate-800 sm:col-span-1 sm:text-center"
              >
                {noitesDaLinha(linha) ?? '–'}
                <span class="font-normal text-slate-500 sm:hidden">noite(s)</span>
              </span>
              <!-- Botão dois níveis abaixo da linha: a regra mobile de botões em
                   largura total não desmonta a grade da estadia. -->
              <div class="col-span-2 flex justify-end sm:col-span-1">
                <div>
                  <button
                    type="button"
                    class="rounded-md px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Remover estadia {i + 1}"
                    onclick={() => removerLinha(linha.id)}>×</button
                  >
                </div>
              </div>
            </div>
          {:else}
            <EmptyState
              size="sm"
              title="Nenhuma estadia"
              message="Adicione as cidades com check-in e check-out, importe da aba Hotéis ou descreva a viagem."
            />
          {/each}
        </div>

        <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
          <button type="button" class={botaoChip} onclick={adicionarLinha}
            >+ Adicionar cidade</button
          >
          {#if embarqueVoo}
            <span class="text-xs text-slate-600">Embarque pelo voo de {ddmm(embarqueVoo)}.</span>
          {:else}
            <label class="flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" bind:checked={vooNoturno} />
              Voo noturno: embarque 1 dia antes do 1º check-in
            </label>
          {/if}
        </div>

        {#if linhas.length}
          <div class="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="flex items-center gap-2 text-sm font-medium text-green-900">
                <input type="checkbox" bind:checked={salvarHoteis} />
                Ao aplicar, salvar estadias na aba Hotéis
              </label>
              {#if salvarHoteis}
                <button
                  type="button"
                  class="text-xs text-green-800 underline"
                  aria-expanded={verDiffHoteis}
                  onclick={() => (verDiffHoteis = !verDiffHoteis)}
                  >{resumoHoteis} · {verDiffHoteis ? 'ocultar' : 'ver detalhes'}</button
                >
              {:else}
                <span class="text-xs text-slate-600">A aba Hotéis não será alterada.</span>
              {/if}
            </div>
            {#if salvarHoteis && verDiffHoteis}
              <ul class="mt-2 space-y-1 text-xs text-slate-700">
                {#each comparacao.linhas as c (c.linha.id)}
                  <li class="flex flex-wrap items-center gap-2">
                    <span
                      class={`rounded-full px-2 py-0.5 font-semibold ${c.acao === 'novo' ? 'bg-green-100 text-green-800' : c.acao === 'atualiza' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}
                      >{c.acao === 'novo'
                        ? 'Novo hotel'
                        : c.acao === 'atualiza'
                          ? 'Atualiza'
                          : 'Sem mudança'}</span
                    >
                    <strong>{c.linha.cidade}</strong>
                    <span>{c.linha.hotel || c.antes?.hotel || 'hotel a definir'}</span>
                    <span class="text-slate-500">
                      {ddmm(c.linha.data_inicio)} → {ddmm(c.linha.data_fim)}
                      {#if c.acao === 'atualiza' && c.antes}
                        (antes {ddmm(String(c.antes.data_inicio).slice(0, 10))} →
                        {ddmm(String(c.antes.data_fim).slice(0, 10))})
                      {/if}
                    </span>
                  </li>
                {/each}
                {#each comparacao.extras as i (i)}
                  <li class="flex flex-wrap items-center gap-2">
                    <span class="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600"
                      >Fora das estadias</span
                    >
                    <strong>{String(hoteis[i].cidade || '').split(',')[0]}</strong>
                    <span>{hoteis[i].hotel || 'sem nome'}</span>
                    <label class="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={removerExtras.includes(i)}
                        onchange={() => alternarExtra(i)}
                      />
                      Remover da aba Hotéis
                    </label>
                  </li>
                {/each}
                <li class="pt-1 text-slate-500">
                  Só cidade, nome e datas mudam: apartamento, regime e valores ficam como estão.
                  Nome em branco nunca apaga o nome salvo.
                </li>
              </ul>
            {/if}
          </div>
        {/if}

        {#if periodo}
          <p class="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
            Viagem: <strong
              >{ddmm(periodo.inicio)} a {ddmm(periodo.fim)}/{periodo.fim.slice(0, 4)}</strong
            >
            · {plano.length} dias · {totalNoites} noites
          </p>
        {/if}
      </fieldset>

      <!-- ── Prévia ───────────────────────────────────────────────── -->
      {#if plano.length || problemas.length}
        <section class="rounded-xl border border-slate-200 p-3" aria-labelledby="ia-previa">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 id="ia-previa" class="text-sm font-semibold text-slate-800">
                Prévia do dia a dia
              </h4>
              <p class="text-xs text-slate-500">
                É exatamente isto que a IA vai preencher. Sem custo: nada foi enviado ainda.
              </p>
            </div>
            {#if !problemas.length && plano.length}
              <span
                class="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800"
                >Sem buracos nem sobreposições</span
              >
            {/if}
          </div>
          {#if problemas.length}
            <ul class="mt-2 space-y-1">
              {#each problemas as p (p.texto)}
                <li
                  class={`rounded-lg border px-3 py-1.5 text-xs ${p.bloqueia ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}
                >
                  {p.bloqueia ? 'Impede a geração: ' : 'Aviso: '}{p.texto}
                </li>
              {/each}
            </ul>
          {/if}
          {#if plano.length}
            <div class="mt-3 flex h-7 gap-0.5 overflow-hidden rounded-lg" aria-hidden="true">
              {#each faixas as f, i (i)}
                <div
                  class="flex items-center justify-center overflow-hidden px-1 text-[11px] font-semibold whitespace-nowrap text-white"
                  style={`flex:${f.peso};background:${f.cor}`}
                >
                  {f.peso > 1 ? `${f.rotulo} · ${f.peso}` : f.rotulo.slice(0, 4)}
                </div>
              {/each}
            </div>
            <ol class="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {#each plano as p (p.dia)}
                <li
                  class={`rounded-md border border-l-4 border-slate-200 px-2 py-1.5 ${p.tipo === 'livre' ? 'bg-amber-50' : p.percurso ? 'bg-slate-50' : 'bg-white'}`}
                  style={`border-left-color:${p.cidade ? corDaCidade(p.cidade) : '#f59e0b'}`}
                >
                  <div class="flex justify-between text-[11px] text-slate-500">
                    <span class="font-semibold text-slate-800">Dia {p.dia}</span>
                    {#if periodo}<span>{ddmm(somarDias(periodo.inicio, p.dia - 1))}</span>{/if}
                  </div>
                  <div class="truncate text-sm font-medium text-slate-800">
                    {p.percurso || p.cidade || 'sem hotel'}
                  </div>
                  <div class="text-[11px] text-slate-500">{TIPO_DIA[p.tipo]}</div>
                  {#each etiquetasPorDia.get(p.dia) || [] as t (t)}
                    <span
                      class="mt-0.5 mr-1 inline-block rounded bg-blue-50 px-1.5 text-[10px] font-semibold text-blue-800"
                      >{t}</span
                    >
                  {/each}
                </li>
              {/each}
            </ol>
          {/if}
        </section>
      {/if}
    {:else}
      <!-- ── Descrever a viagem ───────────────────────────────────── -->
      <div
        class="flex gap-2 rounded-xl border border-blue-300 bg-blue-50 px-3 py-2.5 text-sm text-blue-900"
      >
        <svg
          class="mt-0.5 h-4 w-4 flex-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
          ><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4M12 8h.01"></path></svg
        >
        <p>
          <strong>Para maior precisão, informe as datas de cada cidade</strong> (aba “Tenho as datas e
          hotéis”). Aqui as noites são deduzidas do texto e podem precisar de ajuste.
        </p>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <FieldInput label="Embarque" type="date" required bind:value={embarque} />
        <FieldInput label="Volta" type="date" bind:value={volta} min={embarque || null} />
      </div>
      <FieldTextarea
        label="Como é a viagem?"
        ajuda="Descreva a viagem com suas palavras. Para mais precisão, informe as datas em cada cidade."
        bind:value={textoLivre}
        rows={3}
        placeholder="Ex.: 7 noites em Lisboa, 3 em Fátima e 4 no Porto. Casal, ritmo tranquilo."
      />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs text-slate-500"
          >Ex.: “5 noites em Roma, 3 em Florença e 4 em Veneza” ou “Lisboa (3 noites), Porto (2
          noites)”.</span
        >
        <button
          type="button"
          class="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          disabled={!textoLivre.trim()}
          onclick={() => (leituraFeita = true)}>Montar estadias</button
        >
      </div>

      {#if leituraFeita}
        <section class="rounded-xl border border-blue-200 p-3" aria-labelledby="ia-entendemos">
          <h4 id="ia-entendemos" class="text-sm font-semibold text-slate-800">
            {leitura.cidades.length
              ? 'Entendemos assim — confira'
              : 'Não encontramos noites no texto'}
          </h4>
          {#if leitura.cidades.length}
            {#if !embarque}
              <p class="mt-1 text-xs text-red-700">
                Informe a data de embarque para calcular as datas.
              </p>
            {/if}
            <ul class="mt-2 space-y-1 text-sm">
              {#each listaDescrita as l, i (i)}
                <li class="flex flex-wrap items-center gap-3">
                  <span
                    class="flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold text-white"
                    style={`background:${CORES[i % CORES.length]}`}
                    aria-hidden="true">{i + 1}</span
                  >
                  <strong class="min-w-28">{l.cidade}</strong>
                  <span>{leitura.cidades[i].noites} noite(s)</span>
                  {#if l.data_inicio}
                    <span class="text-slate-500">{ddmm(l.data_inicio)} → {ddmm(l.data_fim)}</span>
                  {/if}
                </li>
              {/each}
            </ul>
            <div class="mt-2 space-y-1">
              {#if leitura.leuDias}
                <p
                  class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800"
                >
                  Lemos “dias” como <strong
                    >{diasComoNoites ? 'noites' : 'dias (noites = dias − 1)'}</strong
                  >.
                  <button
                    type="button"
                    class="ml-1 underline"
                    onclick={() => (diasComoNoites = !diasComoNoites)}
                    >{diasComoNoites ? 'Contar como dias' : 'Contar como noites'}</button
                  >
                </p>
              {/if}
              {#if leitura.temEtc}
                <p
                  class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800"
                >
                  O texto cita outras cidades (“etc.”). Adicione-as na tabela de estadias ou deixe
                  só as encontradas.
                </p>
              {/if}
              <p
                class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800"
              >
                Sem datas por cidade: confira o check-in e o check-out de cada uma na próxima tela.
              </p>
            </div>
            <div class="mt-3 flex justify-end">
              <button
                type="button"
                class="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                disabled={!linhasDescritas.length}
                onclick={confirmarDescritas}>Confirmar estadias →</button
              >
            </div>
          {:else}
            <p class="mt-1 text-xs text-slate-600">
              Sem “N noites em cidade” no texto. Você pode informar os destinos abaixo e a IA
              distribui as noites entre o embarque e a volta (menos preciso).
            </p>
          {/if}
        </section>
      {/if}

      {#if leituraFeita && !leitura.cidades.length}
        <FieldInput
          label="Destinos, na ordem"
          bind:value={destinosTexto}
          placeholder="Lisboa, Fátima, Porto"
          list="ia-cidades"
        />
      {/if}
    {/if}

    <!-- ── Itens já salvos no roteiro ─────────────────────────────── -->
    {#if candidatos.length}
      <details class="rounded-xl border border-blue-200 bg-blue-50/40" open>
        <summary class="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-800">
          Itens do roteiro
          <span class="font-normal text-slate-600"
            >· {usados.length} de {candidatos.length} serão usados</span
          >
          {#if candidatos.some((c) => avaliacao(c).aviso)}
            <span
              class="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
              >{candidatos.filter((c) => avaliacao(c).aviso).length} para conferir</span
            >
          {/if}
        </summary>
        <div class="space-y-3 border-t border-blue-100 bg-white px-3 pt-2 pb-3">
          <p class="text-xs text-slate-500">
            Marque o que a IA deve citar. Datas e cidades viram regras; horários, valores e
            localizadores nunca vão para o texto.
          </p>
          {#each GRUPOS as g (g.chave)}
            {@const doGrupo = candidatos.filter((c) => c.grupo === g.chave)}
            {#if doGrupo.length}
              <div>
                <h5 class="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  {g.titulo}
                </h5>
                <ul class="space-y-1.5">
                  {#each doGrupo as c (c.chave)}
                    {@const av = avaliacao(c)}
                    <li>
                      <label
                        class={`grid grid-cols-[1.25rem_4.5rem_1fr] items-start gap-2 rounded-lg border px-2.5 py-2 text-sm sm:grid-cols-[1.25rem_4.5rem_1.2fr_1.4fr] ${av.aviso ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}`}
                      >
                        <input
                          type="checkbox"
                          class="mt-0.5"
                          checked={!desmarcados.includes(c.chave)}
                          onchange={() => alternarItem(c.chave)}
                        />
                        <span
                          class={`rounded px-1.5 py-0.5 text-center text-[10px] font-semibold uppercase ${ROTULO_TIPO[c.item.tipo].classe}`}
                          >{ROTULO_TIPO[c.item.tipo].texto}</span
                        >
                        <span class="text-slate-800">{c.resumo}</span>
                        <span
                          class={`col-span-3 text-xs sm:col-span-1 ${av.aviso ? 'text-amber-800' : 'text-slate-500'}`}
                          >{av.aviso || usoDoItem(c)}</span
                        >
                      </label>
                    </li>
                  {/each}
                </ul>
              </div>
            {/if}
          {/each}
        </div>
      </details>
    {/if}

    <!-- ── Outros trechos (o que não está nas abas) ───────────────── -->
    <details class="rounded-xl border border-slate-200">
      <summary class="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-800">
        Outros trechos
        <span class="font-normal text-slate-500"
          >· {trechos.length
            ? `${trechos.length} informado(s)`
            : 'não cadastrados nas abas: a IA sugere o meio usual'}</span
        >
      </summary>
      <div class="border-t border-slate-100 px-3 pt-2 pb-3">
        {#if trechos.length}
          <div class="mb-2 space-y-1.5">
            {#each trechos as trecho, i (i)}
              <div class="grid grid-cols-[7.5rem_1fr_auto_1fr_auto] items-center gap-1.5">
                <select
                  class={selectMini}
                  bind:value={trecho.tipo}
                  aria-label="Tipo do trecho {i + 1}"
                >
                  {#each Object.entries(TRECHOS_IA) as [valor, t] (valor)}
                    <option value={valor}>{t.rotulo}</option>
                  {/each}
                </select>
                <input
                  class={inputMini}
                  list="ia-cidades"
                  bind:value={trecho.de}
                  placeholder={TRECHOS_IA[trecho.tipo].de}
                  aria-label="{TRECHOS_IA[trecho.tipo].de} do trecho {i + 1}"
                />
                <span class="text-slate-400" aria-hidden="true">→</span>
                <input
                  class={inputMini}
                  list="ia-cidades"
                  bind:value={trecho.para}
                  placeholder={TRECHOS_IA[trecho.tipo].para}
                  aria-label="{TRECHOS_IA[trecho.tipo].para} do trecho {i + 1}"
                />
                <button
                  type="button"
                  class="rounded-md px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Remover trecho {i + 1}"
                  onclick={() => (trechos = trechos.filter((_, j) => j !== i))}>×</button
                >
              </div>
            {/each}
          </div>
        {/if}
        <div class="flex flex-wrap gap-1.5">
          <button type="button" class={chip(false)} onclick={() => adicionarTrecho('aereo_ida')}
            >+ Aéreo ida e volta</button
          >
          <button type="button" class={chip(false)} onclick={() => adicionarTrecho('voo_interno')}
            >+ Voo interno</button
          >
          <button type="button" class={chip(false)} onclick={() => adicionarTrecho('trem')}
            >+ Trem</button
          >
          <button type="button" class={chip(false)} onclick={() => adicionarTrecho('carro')}
            >+ Aluguel de carro</button
          >
        </div>
      </div>
    </details>

    <!-- ── Serviços que a IA deve citar ───────────────────────────── -->
    <details class="rounded-xl border border-slate-200">
      <summary class="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-800">
        Incluir na descrição
        <span class="font-normal text-slate-500"
          >· {[
            regime.tipo && REGIMES_IA[regime.tipo],
            traslados.tipo && TRASLADOS_IA[traslados.tipo],
            servicoPasseios.tipo &&
              (servicoPasseios.tipo === 'sugerir'
                ? 'Passeios sugeridos'
                : `Passeios ${PASSEIOS_IA[servicoPasseios.tipo].toLowerCase()}`)
          ]
            .filter(Boolean)
            .join(' · ') || 'alimentação, traslados e passeios'}</span
        >
      </summary>
      <div class="grid grid-cols-1 gap-3 border-t border-slate-100 px-3 pt-2 pb-3 sm:grid-cols-3">
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-600" for="ia-regime"
            >Alimentação</label
          >
          <select id="ia-regime" class={selectMini} bind:value={regime.tipo}>
            <option value="">Não informar</option>
            {#each Object.entries(REGIMES_IA) as [valor, rotulo] (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
          {@render abrangencia(regime, 'alimentação')}
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-600" for="ia-traslados"
            >Traslados</label
          >
          <select id="ia-traslados" class={selectMini} bind:value={traslados.tipo}>
            <option value="">Não informar</option>
            {#each Object.entries(TRASLADOS_IA) as [valor, rotulo] (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
          {@render abrangencia(traslados, 'traslados')}
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-600" for="ia-passeios"
            >Passeios</label
          >
          <select id="ia-passeios" class={selectMini} bind:value={servicoPasseios.tipo}>
            <option value="">Não informar</option>
            {#each Object.entries(PASSEIOS_IA) as [valor, rotulo] (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
          {@render abrangencia(servicoPasseios, 'passeios')}
        </div>
      </div>
    </details>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <FieldInput
        label="Perfil da viagem"
        ajuda="Quem viaja e em que situação. A IA ajusta ritmo e sugestões a esse perfil."
        bind:value={perfil}
        placeholder="Ex.: casal, primeira vez na Europa"
      />
      <FieldTextarea
        label="Preferências para a IA"
        ajuda="Interesses, ritmo e restrições (ex.: sem trilhas longas, gosta de vinícolas). Cidades e datas vão em Estadias, não aqui."
        bind:value={preferencias}
        rows={2}
        placeholder="Ritmo, interesses, restrições. Cidades e datas vão em Estadias."
      />
    </div>

    <div class="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
      <FieldSelect
        label="O que já está preenchido"
        ajuda="Substituir troca os dias atuais pelos gerados. Juntar mantém os dias existentes e acrescenta os novos."
        bind:value={modo}
        disabled={novaVersao}
        options={[
          { value: 'substituir', label: 'Substituir' },
          { value: 'juntar', label: 'Juntar ao que já existe' }
        ]}
      />
      <label
        class="flex items-start gap-2 text-sm text-slate-700"
        title="Marcado: cria do zero (sem cache, sem dias e opcionais da biblioteca) e substitui o que está preenchido. Sem marcar, um roteiro igual já gerado é reaproveitado na hora, sem custo de IA."
      >
        <input type="checkbox" class="mt-0.5" bind:checked={novaVersao} />
        <span>
          Gerar uma versão nova
          <span class="block text-xs text-slate-500">
            {#if novaVersao}
              Do zero: limpa o dia a dia, os opcionais e as inclusões e não reaproveita nada de
              gerações anteriores.
            {:else}
              Sem marcar, reaproveita um roteiro igual.
            {/if}
          </span>
        </span>
      </label>
    </div>
  </div>
  {#if erro}
    <p role="alert" class="mt-3 text-sm text-red-700">{erro}</p>
  {/if}
</Dialog>
