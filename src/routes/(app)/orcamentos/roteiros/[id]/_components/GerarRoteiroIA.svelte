<script lang="ts">
  import { FieldInput, FieldSelect, FieldTextarea } from '$lib/components/ui';
  import Dialog from '$lib/components/ui/Dialog.svelte';
  import { apiPost } from '$lib/services/api';
  import { toUserMessage } from '$lib/utils/errors';
  import {
    PASSEIOS_IA,
    REGIMES_IA,
    TRASLADOS_IA,
    TRECHOS_IA,
    type ModoAplicacaoIA,
    type PasseiosIA,
    type PedidoRoteiroIA,
    type RascunhoRoteiroIA,
    type RegimeIA,
    type TipoTrechoIA,
    type TrasladoIA,
    type TrechoIA
  } from '$lib/roteiroIA/tipos';

  let {
    open = $bindable(),
    inicial,
    onAplicar
  }: {
    open: boolean;
    /** Valores sugeridos a partir do que já está no roteiro. */
    inicial: Partial<PedidoRoteiroIA>;
    onAplicar: (rascunho: RascunhoRoteiroIA, modo: ModoAplicacaoIA) => void;
  } = $props();

  let origem = $state('');
  let destinos = $state('');
  let ordemFixa = $state(true);
  let dataInicio = $state('');
  let dataFim = $state('');
  let adultos = $state('2');
  let criancas = $state('0');
  let perfil = $state('');
  let observacoes = $state('');
  let modo: ModoAplicacaoIA = $state('substituir');
  let novaVersao = $state(false);
  let gerando = $state(false);
  let erro = $state('');

  let trechos: TrechoIA[] = $state([]);
  // Serviços: tipo vazio = não informar; cidades vazias = em todas as cidades.
  let regime = $state({ tipo: '' as RegimeIA | '', cidades: [] as string[] });
  let traslados = $state({ tipo: '' as TrasladoIA | '', cidades: [] as string[] });
  let passeios = $state({ tipo: '' as PasseiosIA | '', cidades: [] as string[] });

  const listaDestinos = $derived(
    destinos
      .split(/[,;\n]|→|->/)
      .map((d) => d.trim())
      .filter(Boolean)
  );
  const cidadesSugeridas = $derived([origem.trim(), ...listaDestinos].filter(Boolean));

  // Ao abrir, preenche com o que o roteiro já tem (sem sobrescrever o digitado).
  $effect(() => {
    if (!open) return;
    if (!origem && inicial.origem) origem = inicial.origem;
    if (!destinos && inicial.destinos?.length) destinos = inicial.destinos.join(', ');
    if (!dataInicio && inicial.data_inicio) dataInicio = inicial.data_inicio;
    if (!dataFim && inicial.data_fim) dataFim = inicial.data_fim;
  });

  // Cidade removida dos destinos sai também da abrangência dos serviços.
  $effect(() => {
    const validas = new Set(listaDestinos);
    for (const s of [regime, traslados, passeios])
      if (s.cidades.some((c) => !validas.has(c)))
        s.cidades = s.cidades.filter((c) => validas.has(c));
  });

  function adicionarTrecho(tipo: TipoTrechoIA) {
    const primeiro = listaDestinos[0] || '';
    const ultimo = listaDestinos[listaDestinos.length - 1] || '';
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

  async function gerar() {
    erro = '';
    const pedido: PedidoRoteiroIA = {
      origem: origem.trim(),
      destinos: listaDestinos,
      data_inicio: dataInicio,
      data_fim: dataFim,
      adultos: Number(adultos) || 0,
      criancas: Number(criancas) || 0,
      perfil: perfil.trim(),
      observacoes: observacoes.trim(),
      ...(novaVersao ? { nova_versao: true } : {}),
      ...(ordemFixa ? {} : { ordem_fixa: false }),
      trechos: trechos
        .map((t) => ({ ...t, de: t.de.trim(), para: t.para.trim() }))
        .filter((t) => t.de || t.para),
      regime: servico(regime),
      traslados: servico(traslados),
      passeios: servico(passeios)
    };
    if (!pedido.origem || !pedido.destinos.length || !pedido.data_inicio || !pedido.data_fim) {
      erro = 'Preencha origem, destinos e as datas de início e fim.';
      return;
    }
    if (pedido.data_fim < pedido.data_inicio) {
      erro = 'A data de fim está antes da data de início. Confira o ano.';
      return;
    }
    gerando = true;
    try {
      // A geração pode levar até ~2 minutos em roteiros longos.
      const rascunho = await apiPost<RascunhoRoteiroIA>(
        '/api/v1/roteiros/gerar-ia',
        pedido,
        undefined,
        180_000
      );
      onAplicar(rascunho, modo);
      novaVersao = false;
      open = false;
    } catch (err) {
      erro = toUserMessage(err, 'Não foi possível gerar o roteiro com IA.');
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
</script>

{#snippet abrangencia(s: { tipo: string; cidades: string[] }, rotulo: string)}
  {#if s.tipo && s.tipo !== 'sem' && listaDestinos.length > 1}
    <div class="mt-1.5 flex flex-wrap gap-1" role="group" aria-label={`Onde: ${rotulo}`}>
      <button
        type="button"
        class={chip(!s.cidades.length)}
        aria-pressed={!s.cidades.length}
        onclick={() => alternarCidade(s, null)}>Todas</button
      >
      {#each listaDestinos as cidade (cidade)}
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
  description="A IA preenche o dia a dia, os passeios opcionais e as inclusões. Valores, voos e nomes de hotel ficam para você. Nada é salvo até você clicar em Salvar."
  size="lg"
  color="clientes"
  showConfirm
  confirmText={gerando ? 'Gerando… pode levar até 2 minutos' : 'Gerar roteiro'}
  loading={gerando}
  confirmDisabled={gerando}
  onConfirm={gerar}
>
  <datalist id="ia-cidades">
    {#each cidadesSugeridas as cidade (cidade)}<option value={cidade}></option>{/each}
  </datalist>

  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <FieldInput label="Cidade de origem" required bind:value={origem} placeholder="São Paulo" />
      <div>
        <FieldInput
          label="Destinos, na ordem"
          required
          bind:value={destinos}
          placeholder="Lima, Cusco, Vale Sagrado, Águas Calientes"
        />
        <label class="mt-1 flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" bind:checked={ordemFixa} />
          Obedecer a ordem das cidades
        </label>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <FieldInput label="Início" type="date" required bind:value={dataInicio} />
      <FieldInput label="Fim" type="date" required bind:value={dataFim} min={dataInicio || null} />
      <FieldInput label="Adultos" type="number" min="1" bind:value={adultos} />
      <FieldInput label="Crianças" type="number" min="0" bind:value={criancas} />
    </div>

    <!-- Transporte: só o que o consultor quiser fixar; o resto a IA sugere. -->
    <fieldset class="rounded-xl border border-slate-200 p-3">
      <legend class="px-1 text-sm font-medium text-slate-700">Transporte</legend>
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
      {:else}
        <p class="mb-2 text-xs text-slate-500">
          Nenhum trecho informado: a IA sugere o meio usual entre as cidades.
        </p>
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
    </fieldset>

    <!-- Serviços que a IA deve citar no dia a dia (e em "o que está incluído"). -->
    <fieldset class="rounded-xl border border-slate-200 p-3">
      <legend class="px-1 text-sm font-medium text-slate-700">Incluir na descrição</legend>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
          <select id="ia-passeios" class={selectMini} bind:value={passeios.tipo}>
            <option value="">Não informar</option>
            {#each Object.entries(PASSEIOS_IA) as [valor, rotulo] (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
          {@render abrangencia(passeios, 'passeios')}
        </div>
      </div>
    </fieldset>

    <FieldInput
      label="Perfil da viagem"
      bind:value={perfil}
      placeholder="Ex.: casal em lua de mel, família com crianças pequenas, primeira vez na Europa"
    />
    <FieldTextarea
      label="Observações para a IA"
      bind:value={observacoes}
      rows={2}
      placeholder="Ex.: 2 noites em Lima, 1 no Vale Sagrado; ritmo tranquilo; incluir um dia livre."
    />

    <div class="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
      <FieldSelect
        label="O que já está preenchido"
        bind:value={modo}
        options={[
          { value: 'substituir', label: 'Substituir' },
          { value: 'juntar', label: 'Juntar ao que já existe' }
        ]}
      />
      <label
        class="flex items-start gap-2 text-sm text-slate-700"
        title="Sem marcar, um roteiro igual já gerado é reaproveitado na hora, sem custo de IA."
      >
        <input type="checkbox" class="mt-0.5" bind:checked={novaVersao} />
        <span>
          Gerar uma versão nova
          <span class="block text-xs text-slate-500">Sem marcar, reaproveita um roteiro igual.</span
          >
        </span>
      </label>
    </div>
  </div>
  {#if erro}
    <p role="alert" class="mt-3 text-sm text-red-700">{erro}</p>
  {/if}
</Dialog>
