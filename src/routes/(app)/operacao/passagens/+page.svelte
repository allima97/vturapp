<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import FieldInput from '$lib/components/ui/form/FieldInput.svelte';
  import FieldSelect from '$lib/components/ui/form/FieldSelect.svelte';
  import FieldDatalistInput from '$lib/components/ui/form/FieldDatalistInput.svelte';
  import FieldTextarea from '$lib/components/ui/form/FieldTextarea.svelte';
  import { toast } from '$lib/stores/ui';
  import { confirmAction } from '$lib/stores/confirm';
  import { apiFetch, ApiError } from '$lib/services/api';
  import { toUserMessage } from '$lib/utils/errors';
  import { nomePassageiroMaiusculo } from '$lib/passagens/nome';
  import { ArrowLeft, ChevronDown, ChevronUp, Pencil, Plus, Save, Trash2 } from '$lib/icons';
  import { resumoRotas, type TrechoRota } from '$lib/passagens/rotas';
  import {
    loadAirportCodeCityLookup,
    type AirportCodeCityLookup
  } from '$lib/airportCodeCityLookup';
  import {
    importarTextoPassagem,
    type PassagemImportada,
    type TrechoPassagem,
    type PassageiroPassagem
  } from '$lib/passagens/importacao';

  type ListaItem = {
    id: string;
    localizador: string;
    updated_at: string;
    primeiroPassageiro: string;
    quantidadePassageiros: number;
    dataVoo: string;
    rota: TrechoRota[];
  };
  type PassagemSalva = PassagemImportada & { id: string };
  const vazio = (): PassagemImportada => ({
    localizador: '',
    emissao: '',
    trechos: [],
    passageiros: []
  });
  const trechoVazio = (): TrechoPassagem => ({
    companhia: '',
    voo: '',
    origem: '',
    destino: '',
    cidadeOrigem: '',
    cidadeDestino: '',
    saida: '',
    chegada: '',
    status: '',
    duracao: '',
    classe: '',
    tarifa: ''
  });
  const passageiroVazio = (): PassageiroPassagem => ({
    nome: '',
    tipo: '',
    bilhete: '',
    status: '',
    assentos: form.trechos.map(() => '')
  });

  let items: ListaItem[] = [];
  let pagina = 1;
  let hasMore = false;
  let form = vazio();
  let id = '';
  let texto = '';
  let avisos: string[] = [];
  let arquivo: File | null = null;
  let processandoArquivo = false;
  let progressoArquivo = '';
  let erroArquivo = '';
  let textoDeArquivo = false;
  let revisaoArquivoPendente = false;
  let revisaoConfirmada = false;
  let editando = false;
  let modoEdicao = false;
  let montado = false;
  let pedidoAbertura = 0;
  let loading = true;
  let saving = false;
  let excluindo = false;
  let error = '';
  let erroAbertura = '';
  let cidades: AirportCodeCityLookup = {};
  let cidadesIndisponiveis = false;
  const classes = ['Econômica', 'Econômica Premium', 'Executiva', 'Primeira Classe'];
  const tarifas = ['Light', 'Standard', 'FULL', 'Classic'];

  async function carregar() {
    loading = true;
    error = '';
    try {
      const result = await apiFetch<{ items: ListaItem[]; hasMore: boolean }>('/api/v1/passagens', {
        query: { pagina },
        noCache: true,
        redirectOnForbidden: false
      });
      items = result.items;
      hasMore = result.hasMore;
    } catch (err) {
      error =
        err instanceof ApiError && err.status === 403
          ? 'Sem acesso a passagens. Verifique sua permissão e, se aplicável, o vínculo com uma empresa.'
          : toUserMessage(err, 'Não foi possível carregar passagens.');
    } finally {
      loading = false;
    }
  }
  onMount(() => {
    void carregar();
    montado = true;
    void loadAirportCodeCityLookup().then((lookup) => {
      cidades = lookup;
      cidadesIndisponiveis = Object.keys(lookup).length === 0;
    });
  });

  $: if (montado) sincronizarPagina($page.url);

  function sincronizarPagina(url: URL) {
    const pedido = ++pedidoAbertura;
    editando = false;
    modoEdicao = false;
    id = '';
    form = vazio();
    texto = '';
    avisos = [];
    arquivo = null;
    textoDeArquivo = false;
    revisaoArquivoPendente = false;
    revisaoConfirmada = false;
    erroArquivo = '';
    progressoArquivo = '';
    erroAbertura = '';
    const editarId = url.searchParams.get('editar');
    if (editarId) void abrir(editarId, pedido);
    else if (url.searchParams.get('nova') === '1') novo();
  }

  function cidadeSugerida(codigo: string) {
    return cidades[codigo.trim().toUpperCase()] || '';
  }

  function dadosLista(item: ListaItem) {
    const nome = item.primeiroPassageiro
      ? nomePassageiroMaiusculo(item.primeiroPassageiro)
      : 'Passageiro não informado';
    const quantidade = String(item.quantidadePassageiros ?? 0).padStart(2, '0');
    const data = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(item.dataVoo || '');
    const civil = data
      ? new Date(Date.UTC(Number(data[1]), Number(data[2]) - 1, Number(data[3])))
      : null;
    const dataFormatada =
      data &&
      civil &&
      civil.getUTCFullYear() === Number(data[1]) &&
      civil.getUTCMonth() === Number(data[2]) - 1 &&
      civil.getUTCDate() === Number(data[3])
        ? `${data[3]}/${data[2]}/${data[1]}`
        : 'Data não informada';
    const rota = resumoRotas(
      item.rota || [],
      (codigo, informada) =>
        informada?.trim() || cidadeSugerida(codigo) || codigo || 'Não informado'
    );
    return { nome, quantidade, data: dataFormatada, rota: rota || 'Rota não informada' };
  }

  function abrirPassagem(itemId: string) {
    void goto(`/operacao/passagens?editar=${encodeURIComponent(itemId)}`);
  }

  function formatarAeroporto(event: Event, trecho: TrechoPassagem, campo: 'origem' | 'destino') {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const inicio = input.selectionStart;
    const fim = input.selectionEnd;
    input.value = input.value.toUpperCase();
    trecho[campo] = input.value;
    if (inicio !== null && fim !== null) input.setSelectionRange(inicio, fim);
  }

  function formatarNomePassageiro(event: Event, passageiro: PassageiroPassagem) {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const valor = input.value;
    const inicio = input.selectionStart;
    const fim = input.selectionEnd;
    const formatado = nomePassageiroMaiusculo(valor);
    input.value = formatado;
    passageiro.nome = formatado;
    if (inicio !== null && fim !== null) {
      input.setSelectionRange(
        nomePassageiroMaiusculo(valor.slice(0, inicio)).length,
        nomePassageiroMaiusculo(valor.slice(0, fim)).length
      );
    }
  }

  function formatarDuracao(event: Event, trecho: TrechoPassagem) {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const valor = input.value.replace(/[^\d:]/g, '');
    const partes = valor.split(':');
    const formatado =
      partes.length > 1
        ? `${partes[0].slice(0, 2)}:${partes.slice(1).join('').slice(0, 2)}`
        : valor.length > 2
          ? `${valor.slice(0, 2)}:${valor.slice(2, 4)}`
          : valor;
    input.value = formatado;
    trecho.duracao = formatado;
  }

  function novo() {
    id = '';
    form = vazio();
    texto = '';
    avisos = [];
    arquivo = null;
    textoDeArquivo = false;
    revisaoArquivoPendente = false;
    revisaoConfirmada = false;
    erroArquivo = '';
    progressoArquivo = '';
    editando = true;
    modoEdicao = true;
  }
  function iniciarNovaPassagem() {
    if ($page.url.searchParams.get('nova') === '1' && !$page.url.searchParams.has('editar')) {
      pedidoAbertura++;
      novo();
    } else {
      void goto('/operacao/passagens?nova=1');
    }
  }
  async function analisar() {
    if (!texto.trim()) {
      toast.error('Cole o texto da reserva para analisar.');
      return;
    }
    if (
      (form.localizador || form.trechos.length || form.passageiros.length) &&
      !(await confirmAction('A análise substituirá os dados em revisão. Deseja continuar?'))
    )
      return;
    const resultado = importarTextoPassagem(texto);
    form = {
      ...resultado.dados,
      passageiros: resultado.dados.passageiros.map((passageiro) => ({
        ...passageiro,
        nome: nomePassageiroMaiusculo(passageiro.nome),
        assentos: resultado.dados.trechos.map((_, indice) => passageiro.assentos[indice] || '')
      }))
    };
    avisos = resultado.avisos;
    if (textoDeArquivo) {
      avisos = [
        'O reconhecimento pode omitir ou alterar dados. Compare todos os trechos, passageiros, datas e assentos com o arquivo original antes de confirmar.',
        `Foram reconhecidos ${resultado.dados.trechos.length} trecho(s) e ${resultado.dados.passageiros.length} passageiro(s). Confira se não faltou nenhum.`,
        ...avisos
      ];
    }
    revisaoArquivoPendente = textoDeArquivo;
    revisaoConfirmada = false;
  }
  async function lerArquivo() {
    if (!arquivo) {
      erroArquivo = 'Selecione um PDF ou uma imagem para importar.';
      return;
    }
    if (
      texto.trim() &&
      !(await confirmAction('A extração substituirá o texto atual. Deseja continuar?'))
    )
      return;
    const pedido = pedidoAbertura;
    processandoArquivo = true;
    erroArquivo = '';
    try {
      const { extrairTextoArquivo } = await import('$lib/passagens/arquivo');
      const extraido = await extrairTextoArquivo(arquivo, (mensagem) => {
        if (pedido === pedidoAbertura) progressoArquivo = mensagem;
      });
      if (pedido !== pedidoAbertura) return;
      if (!extraido.trim())
        throw new Error('Nenhum texto foi reconhecido. Tente outra imagem ou PDF.');
      texto = extraido;
      textoDeArquivo = true;
      progressoArquivo = 'Texto extraído. Confira e corrija o texto antes de analisar.';
    } catch (err) {
      if (pedido === pedidoAbertura)
        erroArquivo = toUserMessage(err, 'Não foi possível ler o arquivo.');
    } finally {
      processandoArquivo = false;
    }
  }
  function adicionarTrecho() {
    form.trechos = [...form.trechos, trechoVazio()];
    form.passageiros = form.passageiros.map((passageiro) => ({
      ...passageiro,
      assentos: [...passageiro.assentos, '']
    }));
  }
  function removerTrecho(indice: number) {
    form.trechos = form.trechos.filter((_, n) => n !== indice);
    form.passageiros = form.passageiros.map((passageiro) => ({
      ...passageiro,
      assentos: passageiro.assentos.filter((_, n) => n !== indice)
    }));
  }
  function moverTrecho(indice: number, deslocamento: -1 | 1) {
    const destino = indice + deslocamento;
    if (destino < 0 || destino >= form.trechos.length) return;
    const trechos = [...form.trechos];
    [trechos[indice], trechos[destino]] = [trechos[destino], trechos[indice]];
    form.trechos = trechos;
    form.passageiros = form.passageiros.map((passageiro) => {
      const assentos = form.trechos.map((_, n) => passageiro.assentos[n] || '');
      [assentos[indice], assentos[destino]] = [assentos[destino], assentos[indice]];
      return { ...passageiro, assentos };
    });
  }
  function moverPassageiro(indice: number, deslocamento: -1 | 1) {
    const destino = indice + deslocamento;
    if (destino < 0 || destino >= form.passageiros.length) return;
    const passageiros = [...form.passageiros];
    [passageiros[indice], passageiros[destino]] = [passageiros[destino], passageiros[indice]];
    form.passageiros = passageiros;
  }
  async function abrir(itemId: string, pedido: number) {
    try {
      const result = await apiFetch<{ item: PassagemSalva }>('/api/v1/passagens', {
        query: { id: itemId },
        noCache: true,
        redirectOnForbidden: false
      });
      if (pedido !== pedidoAbertura) return;
      id = result.item.id;
      form = {
        localizador: result.item.localizador,
        emissao: result.item.emissao,
        trechos: result.item.trechos.map((trecho) => ({
          ...trecho,
          origem: trecho.origem.toUpperCase(),
          destino: trecho.destino.toUpperCase(),
          cidadeOrigem: trecho.cidadeOrigem || '',
          cidadeDestino: trecho.cidadeDestino || '',
          tarifa: trecho.tarifa || ''
        })),
        passageiros: result.item.passageiros.map((passageiro) => ({
          ...passageiro,
          nome: nomePassageiroMaiusculo(passageiro.nome),
          tipo: passageiro.tipo || '',
          assentos: result.item.trechos.map((_, indice) => passageiro.assentos[indice] || '')
        }))
      };
      avisos = [];
      texto = '';
      editando = true;
      modoEdicao = $page.url.searchParams.get('origem') === 'comprovante';
    } catch (err) {
      if (pedido === pedidoAbertura)
        erroAbertura = toUserMessage(err, 'Não foi possível abrir a passagem.');
    }
  }
  async function salvar() {
    if (!modoEdicao || saving) return;
    if (revisaoArquivoPendente && !revisaoConfirmada) {
      toast.error('Confirme a revisão dos dados importados antes de salvar.');
      return;
    }
    if (
      form.trechos.some((trecho) => trecho.duracao && !/^\d{1,2}:[0-5]\d$/.test(trecho.duracao))
    ) {
      toast.error('Informe a duração no formato horas:minutos, por exemplo 10:19.');
      return;
    }
    saving = true;
    const pedido = pedidoAbertura;
    const novaPassagem = !id;
    try {
      const result = await apiFetch<{ id: string }>('/api/v1/passagens', {
        method: 'POST',
        body: { ...form, id },
        redirectOnForbidden: false
      });
      toast.success('Passagem salva.');
      if (pedido !== pedidoAbertura) return;
      id = result.id;
      modoEdicao = false;
      avisos = [];
      revisaoArquivoPendente = false;
      if (novaPassagem) {
        await goto(`/operacao/passagens?editar=${encodeURIComponent(result.id)}`, {
          replaceState: true
        });
      }
      await carregar();
    } catch (err) {
      toast.error(toUserMessage(err, 'Não foi possível salvar a passagem.'));
    } finally {
      saving = false;
    }
  }
  async function excluir(itemId: string) {
    if (excluindo) return;
    excluindo = true;
    try {
      if (!(await confirmAction('Deseja excluir esta passagem?'))) return;
      await apiFetch('/api/v1/passagens', {
        method: 'DELETE',
        query: { id: itemId },
        redirectOnForbidden: false
      });
      toast.success('Passagem excluída.');
      await carregar();
      if (id === itemId) {
        try {
          await goto('/operacao/passagens');
        } catch (err) {
          toast.error(
            toUserMessage(err, 'Passagem excluída, mas não foi possível retornar à lista.')
          );
        }
      }
    } catch (err) {
      toast.error(toUserMessage(err, 'Não foi possível excluir a passagem.'));
    } finally {
      excluindo = false;
    }
  }
</script>

<PageHeader
  title="Passagem"
  subtitle="Importe e revise os dados da reserva antes de gerar o comprovante."
  color="operacao"
/>

<div class="space-y-5">
  {#if !$page.url.searchParams.has('editar') && $page.url.searchParams.get('nova') !== '1'}
    <Card title="Passagens salvas" color="operacao">
      <svelte:fragment slot="actions">
        <Button color="operacao" on:click={iniciarNovaPassagem} disabled={loading || !!error}
          ><Plus size={16} class="mr-1.5" />Nova passagem</Button
        >
      </svelte:fragment>
      {#if loading}
        <p class="text-sm text-slate-500">Carregando passagens...</p>
      {:else if error}
        <p role="alert" class="text-sm text-red-700">{error}</p>
      {:else if !items.length}
        <p class="text-sm text-slate-500">Nenhuma passagem salva.</p>
      {:else}
        <div class="vtur-table-shell">
          <table class="table-mobile-cards vtur-table w-full text-sm">
            <caption class="sr-only">Passagens salvas</caption>
            <thead class="vtur-table__head">
              <tr>
                <th class="px-6 py-3 text-left">Localizador</th>
                <th class="px-6 py-3 text-left">Passageiro</th>
                <th class="px-6 py-3 text-left">Passageiros</th>
                <th class="px-6 py-3 text-left">Data do voo</th>
                <th class="px-6 py-3 text-left">Rota</th>
              </tr>
            </thead>
            <tbody class="vtur-table__body">
              {#each items as item (item.id)}
                {@const dados = dadosLista(item)}
                <tr
                  class="cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500"
                  tabindex="0"
                  on:click={() => abrirPassagem(item.id)}
                  on:keydown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      abrirPassagem(item.id);
                    }
                  }}
                >
                  <td class="px-6 py-3" data-label="Localizador">{item.localizador}</td>
                  <td class="px-6 py-3" data-label="Passageiro">{dados.nome}</td>
                  <td class="px-6 py-3" data-label="Passageiros">{dados.quantidade}</td>
                  <td class="px-6 py-3" data-label="Data do voo">{dados.data}</td>
                  <td class="px-6 py-3" data-label="Rota">{dados.rota}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
      {#if !loading && !error && (pagina > 1 || hasMore)}
        <div class="vtur-inline-pagination mt-4 flex flex-wrap items-center justify-end gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={pagina === 1}
            on:click={() => {
              pagina -= 1;
              void carregar();
            }}>Anterior</Button
          >
          <span class="text-sm text-slate-600">Página {pagina}</span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!hasMore}
            on:click={() => {
              pagina += 1;
              void carregar();
            }}>Próxima</Button
          >
        </div>
      {/if}
    </Card>
  {:else if erroAbertura}
    <Card title="Passagem" color="operacao">
      <p role="alert" class="mb-4 text-sm text-red-700">{erroAbertura}</p>
      <Button variant="secondary" href="/operacao/passagens"><ArrowLeft size={16} class="mr-2" /> Voltar</Button>