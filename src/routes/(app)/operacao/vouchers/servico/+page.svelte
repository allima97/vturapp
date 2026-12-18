<script lang="ts">
  // Formulário dos vouchers de serviço (Hotel, Trem, Passeios, Ingressos e Seguro Viagem).
  // Segue o formulário de Passagem: dados gerais, itens recolhíveis e passageiros.
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import AddItemMenuButton from '$lib/components/ui/AddItemMenuButton.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import FieldTextarea from '$lib/components/ui/form/FieldTextarea.svelte';
  import CampoServicoInput from './_components/CampoServicoInput.svelte';
  import { toast } from '$lib/stores/ui';
  import { confirmAction } from '$lib/stores/confirm';
  import { apiDelete, apiGet, apiPatch, apiPost } from '$lib/services/api';
  import { toUserMessage } from '$lib/utils/errors';
  import { ArrowLeft, ChevronDown, ChevronUp, Pencil, Save, Trash2 } from '$lib/icons';
  import type { VoucherRecord } from '$lib/vouchers/types';
  import {
    CONFIG_SERVICOS,
    camposPendentes,
    detalheDoTitulo,
    isTipoServico,
    normalizarServico,
    noitesEntre,
    payloadServico,
    registroVazio,
    servicoVazio,
    type Registro,
    type ServicoDados,
    type TipoServico
  } from '$lib/vouchers/servicos';
  import { preencherServicoDaVenda, vendaDaUrl } from '$lib/vouchers/venda';

  type VendaResumo = {
    numero_venda?: string | null;
    cliente?: { nome?: string | null } | null;
    destino_cidade?: { nome?: string | null } | null;
    recibos?: Array<{
      id?: string | null;
      numero_reserva?: string | null;
      data_inicio?: string | null;
      data_fim?: string | null;
      destino_cidade?: { nome?: string | null } | null;
      produto_resolvido?: { nome?: string | null } | null;
      produto?: { nome?: string | null } | null;
    }> | null;
  };

  const params = $page.url.searchParams;
  const tipoInicial = params.get('tipo');
  const viagemId = params.get('viagem_id') || null;
  // Emitido a partir de uma venda (botão "Emitir voucher" da venda).
  const { vendaId, reciboId } = vendaDaUrl($page.url);
  let numeroVenda = '';

  let id = params.get('id') || '';
  let tipo: TipoServico | null = isTipoServico(tipoInicial) ? tipoInicial : null;
  let dados: ServicoDados | null = tipo && !id ? servicoVazio(tipo) : null;
  let extraOriginal: Record<string, unknown> = {};
  let ativo = true;
  let modoEdicao = !id;
  let saving = false;
  let excluindo = false;
  let erro = '';

  $: config = tipo ? CONFIG_SERVICOS[tipo] : null;
  $: noites =
    tipo === 'hotel' && dados ? noitesEntre(dados.campos.check_in, dados.campos.check_out) : null;

  async function preencherPelaVenda() {
    if (!vendaId || !tipo || !dados) return;
    try {
      const venda = await apiGet<VendaResumo>(`/api/v1/vendas/${encodeURIComponent(vendaId)}`);
      const recibo = (venda.recibos || []).find((r) => r.id === reciboId) || null;
      numeroVenda = venda.numero_venda || '';
      dados = preencherServicoDaVenda(tipo, dados, {
        cliente: venda.cliente?.nome,
        produto: recibo?.produto_resolvido?.nome || recibo?.produto?.nome,
        numeroReserva: recibo?.numero_reserva,
        inicio: recibo?.data_inicio,
        fim: recibo?.data_fim,
        cidade: recibo?.destino_cidade?.nome || venda.destino_cidade?.nome
      });
    } catch {
      // Sem os dados da venda o voucher segue em branco; o vínculo é gravado mesmo assim.
    }
  }

  onMount(async () => {
    if (!id) {
      if (!tipo) erro = 'Tipo de voucher não informado.';
      else await preencherPelaVenda();
      return;
    }
    try {
      const { item } = await apiGet<{ item: VoucherRecord }>(
        `/api/v1/vouchers/${encodeURIComponent(id)}`
      );
      if (!isTipoServico(item?.provider)) {
        await goto(`/operacao/vouchers/${encodeURIComponent(id)}`, { replaceState: true });
        return;
      }
      tipo = item.provider;
      extraOriginal = { ...((item.extra_data || {}) as Record<string, unknown>) };
      const lidos = normalizarServico(tipo, extraOriginal.servico);
      const vazio = servicoVazio(tipo);
      dados = {
        ...lidos,
        itens: lidos.itens.length ? lidos.itens : vazio.itens,
        passageiros: lidos.passageiros.length ? lidos.passageiros : vazio.passageiros
      };
      ativo = item.ativo !== false;
      modoEdicao = params.get('origem') === 'comprovante';
    } catch (err) {
      erro = toUserMessage(err, 'Não foi possível abrir o voucher.');
    }
  });

  function mover<T>(lista: T[], indice: number, deslocamento: -1 | 1) {
    const destino = indice + deslocamento;
    if (destino < 0 || destino >= lista.length) return lista;
    const nova = [...lista];
    [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
    return nova;
  }

  function adicionarItem(posicao: 'inicio' | 'fim' = 'fim') {
    if (!dados || !config) return;
    const novo = registroVazio(config.item.campos, true);
    dados.itens = posicao === 'inicio' ? [novo, ...dados.itens] : [...dados.itens, novo];
  }

  function adicionarPassageiro(posicao: 'inicio' | 'fim' = 'fim') {
    if (!dados || !config) return;
    const novo = registroVazio(config.passageiros.campos);
    dados.passageiros =
      posicao === 'inicio' ? [novo, ...dados.passageiros] : [...dados.passageiros, novo];
  }

  function tituloItem(item: Registro, indice: number) {
    if (!config || !dados) return '';
    // O título do comprovante começa com o nome do item ("QUARTO 1 — Duplo"); aqui fica só o detalhe.
    const detalhe = detalheDoTitulo(config.item.titulo(item, indice, dados.itens));
    return `${config.item.singular} ${indice + 1}${detalhe ? ` — ${detalhe}` : ''}`;
  }

  async function salvar() {
    if (!tipo || !dados || saving) return;
    const faltas = camposPendentes(tipo, dados);
    if (faltas.length) {
      toast.error(`Preencha: ${faltas.join(', ')}.`);
      return;
    }
    saving = true;
    const novo = !id;
    try {
      const body = payloadServico(tipo, dados, {
        ativo,
        viagem_id: novo ? viagemId : null,
        extra_data: extraOriginal
      });
      if (novo && vendaId) Object.assign(body, { venda_id: vendaId, venda_recibo_id: reciboId });
      if (novo) {
        const result = await apiPost<{ item?: { id?: string } }>('/api/v1/vouchers', body);
        if (!result?.item?.id) throw new Error('Não foi possível obter o voucher salvo.');
        id = result.item.id;
      } else {
        await apiPatch(`/api/v1/vouchers/${encodeURIComponent(id)}`, body);
      }
      toast.success('Voucher salvo.');
      modoEdicao = false;
      if (novo)
        await goto(`/operacao/vouchers/servico?id=${encodeURIComponent(id)}`, {
          replaceState: true
        });
    } catch (err) {
      toast.error(toUserMessage(err, 'Não foi possível salvar o voucher.'));
    } finally {
      saving = false;
    }
  }

  async function excluir() {
    if (!id || excluindo) return;
    excluindo = true;
    try {
      if (!(await confirmAction('Deseja excluir este voucher?'))) return;
      await apiDelete(`/api/v1/vouchers/${encodeURIComponent(id)}`);
      toast.success('Voucher excluído.');
      await goto('/operacao/vouchers');
    } catch (err) {
      toast.error(toUserMessage(err, 'Não foi possível excluir o voucher.'));
    } finally {
      excluindo = false;
    }
  }
</script>

<svelte:head>
  <title>{config ? config.rotulo : 'Voucher'} | Vouchers | VTUR</title>
</svelte:head>

<PageHeader
  title={config ? `Voucher — ${config.rotulo}` : 'Voucher'}
  subtitle={config?.descricao || ''}
  color="operacao"
  breadcrumbs={[
    { label: 'Vouchers', href: '/operacao/vouchers' },
    { label: config?.rotulo || 'Voucher' }
  ]}
/>

<div class="space-y-5">
  {#if erro}
    <Card title="Voucher" color="operacao">
      <p role="alert" class="mb-4 text-sm text-red-700">{erro}</p>
      <Button variant="secondary" href="/operacao/vouchers"
        ><ArrowLeft size={16} class="mr-2" /> Voltar</Button
      >
    </Card>
  {:else if !dados || !config}
    <Card title="Voucher" color="operacao">
      <p role="status" class="text-sm text-slate-500">Carregando voucher...</p>
    </Card>
  {:else}
    <Card
      title={id
        ? modoEdicao
          ? `Editar voucher de ${config.rotulo.toLowerCase()}`
          : `Dados do voucher de ${config.rotulo.toLowerCase()}`
        : `Novo voucher de ${config.rotulo.toLowerCase()}`}
      color="operacao"
    >
      <svelte:fragment slot="actions">
        <Button
          variant="secondary"
          href={params.get('origem') === 'comprovante' && id
            ? `/operacao/vouchers/servico/comprovante?id=${encodeURIComponent(id)}`
            : '/operacao/vouchers'}
          disabled={saving}><ArrowLeft size={16} class="mr-2" /> Voltar</Button
        >
      </svelte:fragment>
      <div class="space-y-6">
        {#if vendaId && !id}
          <div
            role="status"
            class="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900"
          >
            Este voucher ficará ligado à venda{numeroVenda ? ` nº ${numeroVenda}` : ''}. Os dados da
            venda já foram trazidos; confira e complete.
          </div>
        {/if}
        <section class="space-y-3">
          <h3 class="font-semibold text-slate-900">
            {config.tituloDados.charAt(0) + config.tituloDados.slice(1).toLowerCase()}
          </h3>
          <fieldset
            disabled={!modoEdicao || saving}
            class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {#each config.campos as campo (campo.chave)}
              <CampoServicoInput
                {campo}
                id={`servico-${campo.chave}`}
                bind:value={dados.campos[campo.chave]}
                maiusculas={campo.chave === 'localizador'}
              />
            {/each}
          </fieldset>
          {#if noites}
            <p class="text-sm text-slate-600">
              Hospedagem de {noites}
              {noites === 1 ? 'noite' : 'noites'}.
            </p>
          {/if}
        </section>

        <section class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h3 class="font-semibold text-slate-900">{config.item.plural}</h3>
            {#if modoEdicao}<AddItemMenuButton
                label={`Adicionar ${config.item.singular.toLowerCase()}`}
                total={dados.itens.length}
                iconSize={16}
                disabled={saving}
                onAdd={adicionarItem}
              />{/if}
          </div>
          {#each dados.itens as item, i (item)}
            <details class="servico-editavel rounded-lg border border-slate-200 p-4" open={!id}>
              <summary class="vtur-item-linha cursor-pointer justify-between gap-2 font-medium">
                <span>{tituloItem(item, i)}</span>
                <span class="servico-toggle" aria-hidden="true"></span>
                {#if modoEdicao}
                  <!-- Ações na linha do título: o clique não abre/fecha o item. -->
                  <span
                    class="vtur-item-acoes"
                    role="presentation"
                    on:click={(event) => event.preventDefault()}
                    on:keydown={(event) => event.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="xs"
                      class_name="text-slate-500 hover:text-slate-700"
                      disabled={saving || i === 0}
                      ariaLabel={`Mover ${config.item.singular.toLowerCase()} ${i + 1} para cima`}
                      title={`Mover ${config.item.singular.toLowerCase()} ${i + 1} para cima`}
                      on:click={() => dados && (dados.itens = mover(dados.itens, i, -1))}
                    >
                      <ChevronUp size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      class_name="text-slate-500 hover:text-slate-700"
                      disabled={saving || i === dados.itens.length - 1}
                      ariaLabel={`Mover ${config.item.singular.toLowerCase()} ${i + 1} para baixo`}
                      title={`Mover ${config.item.singular.toLowerCase()} ${i + 1} para baixo`}
                      on:click={() => dados && (dados.itens = mover(dados.itens, i, 1))}
                    >
                      <ChevronDown size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      class_name="text-slate-500 hover:text-red-600"
                      disabled={saving}
                      ariaLabel={`Remover ${config.item.singular.toLowerCase()}`}
                      title={`Remover ${config.item.singular.toLowerCase()}`}
                      on:click={() =>
                        dados && (dados.itens = dados.itens.filter((_, n) => n !== i))}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </span>
                {/if}
              </summary>
              <fieldset
                disabled={!modoEdicao || saving}
                class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                {#each config.item.campos as campo (campo.chave)}
                  <CampoServicoInput
                    {campo}
                    id={`item-${i}-${campo.chave}`}
                    bind:value={item[campo.chave]}
                  />
                {/each}
              </fieldset>
            </details>
          {/each}
        </section>

        <section class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h3 class="font-semibold text-slate-900">
              {config.passageiros.secao.charAt(0) + config.passageiros.secao.slice(1).toLowerCase()}
            </h3>
            {#if modoEdicao}<AddItemMenuButton
                label={`Adicionar ${config.passageiros.singular.toLowerCase()}`}
                total={dados.passageiros.length}
                iconSize={16}
                disabled={saving}
                onAdd={adicionarPassageiro}
              />{/if}
          </div>
          {#each dados.passageiros as passageiro, i (passageiro)}
            <details class="servico-editavel rounded-lg border border-slate-200 p-4" open={!id}>
              <summary class="vtur-item-linha cursor-pointer justify-between gap-2 font-medium">
                <span
                  >{config.passageiros.singular}
                  {i + 1}{#if passageiro.nome}
                    — {passageiro.nome}{/if}</span
                >
                <span class="servico-toggle" aria-hidden="true"></span>
                {#if modoEdicao}
                  <span
                    class="vtur-item-acoes"
                    role="presentation"
                    on:click={(event) => event.preventDefault()}
                    on:keydown={(event) => event.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="xs"
                      class_name="text-slate-500 hover:text-slate-700"
                      disabled={saving || i === 0}
                      ariaLabel={`Mover ${config.passageiros.singular.toLowerCase()} ${i + 1} para cima`}
                      title={`Mover ${config.passageiros.singular.toLowerCase()} ${i + 1} para cima`}
                      on:click={() =>
                        dados && (dados.passageiros = mover(dados.passageiros, i, -1))}
                    >
                      <ChevronUp size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      class_name="text-slate-500 hover:text-slate-700"
                      disabled={saving || i === dados.passageiros.length - 1}
                      ariaLabel={`Mover ${config.passageiros.singular.toLowerCase()} ${i + 1} para baixo`}
                      title={`Mover ${config.passageiros.singular.toLowerCase()} ${i + 1} para baixo`}
                      on:click={() => dados && (dados.passageiros = mover(dados.passageiros, i, 1))}
                    >
                      <ChevronDown size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      class_name="text-slate-500 hover:text-red-600"
                      disabled={saving}
                      ariaLabel={`Remover ${config.passageiros.singular.toLowerCase()}`}
                      title={`Remover ${config.passageiros.singular.toLowerCase()}`}
                      on:click={() =>
                        dados && (dados.passageiros = dados.passageiros.filter((_, n) => n !== i))}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </span>
                {/if}
              </summary>
              <fieldset
                disabled={!modoEdicao || saving}
                class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                {#each config.passageiros.campos as campo (campo.chave)}
                  <CampoServicoInput
                    {campo}
                    id={`pax-${i}-${campo.chave}`}
                    bind:value={passageiro[campo.chave]}
                    maiusculas={campo.chave === 'nome'}
                  />
                {/each}
              </fieldset>
            </details>
          {/each}
        </section>

        <fieldset disabled={!modoEdicao || saving}>
          <FieldTextarea
            id="servico-observacoes"
            label="Observações para o cliente"
            bind:value={dados.observacoes}
            rows={3}
            helper="Aparece no comprovante, junto das informações importantes."
          />
        </fieldset>

        <div class="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" href="/operacao/vouchers" disabled={saving}>Fechar</Button>
          {#if modoEdicao}<Button color="operacao" on:click={salvar} loading={saving}
              ><Save size={16} class="mr-2" /> Salvar voucher</Button
            >{:else}<Button color="operacao" on:click={() => (modoEdicao = true)}
              ><Pencil size={16} class="mr-2" /> Editar</Button
            >{/if}
          {#if id}<Button
              variant="secondary"
              href={`/operacao/vouchers/servico/comprovante?id=${encodeURIComponent(id)}&origem=edicao`}
              >Gerar comprovante</Button
            ><Button variant="danger" disabled={saving || excluindo} on:click={excluir}
              ><Trash2 size={16} class="mr-2" /> Excluir voucher</Button
            >{/if}
        </div>
      </div>
    </Card>
  {/if}
</div>

<style>
  .servico-editavel summary {
    list-style: none;
  }
  .servico-editavel summary::-webkit-details-marker {
    display: none;
  }
  .servico-toggle::before {
    content: '+';
    font-size: 1.25rem;
  }
  .servico-editavel[open] .servico-toggle::before {
    content: '−';
  }
</style>
