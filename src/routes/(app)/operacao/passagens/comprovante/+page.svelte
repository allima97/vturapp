<script lang="ts">
  import { ArrowLeft, Pencil } from '$lib/icons';
  import { onDestroy, onMount } from 'svelte';
  import { page } from '$app/stores';
  import Button from '$lib/components/ui/Button.svelte';
  import { nomePassageiroMaiusculo } from '$lib/passagens/nome';
  import { formatarDataPassagem as data } from '$lib/passagens/data';
  import { resumoRotas } from '$lib/passagens/rotas';
  import {
    loadAirportCodeCityLookup,
    type AirportCodeCityLookup
  } from '$lib/airportCodeCityLookup';
  import { apiFetch } from '$lib/services/api';
  import { diffDaysISODate } from '$lib/date';
  import { toUserMessage } from '$lib/utils/errors';
  import type {
    PassagemImportada,
    PassageiroPassagem,
    TrechoPassagem
  } from '$lib/passagens/importacao';

  let item: PassagemImportada | null = null;
  let modeloPdf: 'padrao' | 'moderno' = 'padrao';
  let cidades: AirportCodeCityLookup = {};
  let cidadesIndisponiveis = false;
  let error = '';
  let loading = true;
  let tituloAnterior: string | null = null;

  function restaurarTitulo() {
    if (tituloAnterior !== null) {
      document.title = tituloAnterior;
      tituloAnterior = null;
    }
    window.removeEventListener('afterprint', restaurarTitulo);
  }

  function imprimir() {
    if (!item) return;
    if (tituloAnterior === null) tituloAnterior = document.title;
    document.title = item.localizador;
    window.addEventListener('afterprint', restaurarTitulo);
    try {
      window.print();
    } catch (err) {
      restaurarTitulo();
      throw err;
    }
  }

  onDestroy(() => {
    if (tituloAnterior !== null) restaurarTitulo();
  });

  function cidade(codigo: string, informada?: string) {
    return informada?.trim() || cidades[codigo.trim().toUpperCase()] || '';
  }

  function aeroporto(codigo: string, informada?: string) {
    const nome = cidade(codigo, informada);
    return nome ? `${nome} (${codigo})` : codigo;
  }

  function horario(value: string) {
    return value.includes('T') ? value.split('T')[1] : '';
  }

  function avisoChegada(saida: string, chegada: string) {
    const dias = diffDaysISODate(saida, chegada);
    if (dias === null || dias <= 0) return '';
    if (dias === 1) return 'Chegada no dia seguinte (+1)';
    return `Chegada ${dias} dias depois (+${dias})`;
  }

  function tituloTrecho(trechos: TrechoPassagem[], indice: number) {
    if (
      trechos.length === 2 &&
      trechos[0].origem.toUpperCase() === trechos[1].destino.toUpperCase() &&
      trechos[0].destino.toUpperCase() === trechos[1].origem.toUpperCase()
    )
      return indice === 0 ? 'IDA' : 'VOLTA';
    return `TRECHO ${indice + 1}`;
  }

  function assentos(indice: number) {
    return (
      item?.passageiros
        .map((p) => p.assentos[indice])
        .filter(Boolean)
        .join(', ') || 'Não informados'
    );
  }

  function capitalizar(texto: string) {
    return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto;
  }

  function dataHoraCurta(value: string) {
    const h = horario(value);
    return [data(value), h].filter(Boolean).join(' • ');
  }

  function duracaoFormatada(value: string) {
    const v = (value || '').trim();
    const m = /^(\d{1,2})\s*[:h]\s*(\d{2})/i.exec(v);
    return m ? `${m[1].padStart(2, '0')}h${m[2]}` : v;
  }

  function rotaModerno(trechos: TrechoPassagem[]) {
    const primeiro = trechos[0];
    const ultimo = trechos[trechos.length - 1];
    if (!primeiro || !ultimo) return { rota: '', detalhe: '' };
    const idaVolta =
      trechos.length > 1 && ultimo.destino.toUpperCase() === primeiro.origem.toUpperCase();
    const fimIda = idaVolta ? Math.ceil(trechos.length / 2) - 1 : trechos.length - 1;
    const destino = trechos[fimIda];
    const conexoes = [
      ...new Set(trechos.slice(0, fimIda).map((t) => aeroporto(t.destino, t.cidadeDestino)))
    ];
    const rota = `${aeroporto(primeiro.origem, primeiro.cidadeOrigem)} ${idaVolta ? '⇄' : '→'} ${aeroporto(destino.destino, destino.cidadeDestino)}`;
    const detalhe = [
      conexoes.length ? `Conexão via ${conexoes.join(', ')}` : idaVolta ? '' : 'Voo direto',
      idaVolta ? 'Ida e volta' : '',
      capitalizar(data(primeiro.saida, true))
    ]
      .filter(Boolean)
      .join(' • ');
    return { rota, detalhe };
  }

  function resumoPassageiros(passageiros: PassageiroPassagem[]) {
    const categorias = [
      {
        quantidade: passageiros.filter((p) => p.tipo === 'ADT').length,
        singular: 'Adulto',
        plural: 'Adultos'
      },
      {
        quantidade: passageiros.filter((p) => p.tipo === 'CHD').length,
        singular: 'Criança',
        plural: 'Crianças'
      },
      {
        quantidade: passageiros.filter((p) => p.tipo === 'INF').length,
        singular: 'Infant',
        plural: 'Infants'
      },
      {
        quantidade: passageiros.filter((p) => !p.tipo).length,
        singular: 'Não informado',
        plural: 'Não informados'
      }
    ];
    return (
      categorias
        .filter(({ quantidade }) => quantidade > 0)
        .map(
          ({ quantidade, singular, plural }) =>
            `${quantidade} ${quantidade === 1 ? singular : plural}`
        )
        .join(' + ') || '0'
    );
  }

  onMount(async () => {
    try {
      const id = $page.url.searchParams.get('id');
      if (!id) throw new Error('Identificação da passagem não informada.');
      const [response, lookup] = await Promise.all([
        apiFetch<{ item: PassagemImportada }>('/api/v1/passagens', {
          query: { id },
          noCache: true,
          redirectOnForbidden: false
        }),
        loadAirportCodeCityLookup()
      ]);
      cidades = lookup;
      cidadesIndisponiveis = Object.keys(lookup).length === 0;
      item = {
        ...response.item,
        trechos: response.item.trechos.map((trecho) => ({
          ...trecho,
          origem: trecho.origem.toUpperCase(),
          destino: trecho.destino.toUpperCase()
        }))
      };
    } catch (err) {
      error = toUserMessage(err, 'Não foi possível carregar o comprovante.');
    } finally {
      loading = false;
    }
  });
</script>

<div class="comprovante">
  <div class="acoes">
    <Button
      variant="secondary"
      href={$page.url.searchParams.get('origem') === 'edicao' && $page.url.searchParams.get('id')
        ? `/operacao/passagens?editar=${encodeURIComponent($page.url.searchParams.get('id') || '')}`
        : '/operacao/passagens'}><ArrowLeft size={16} class="mr-2" /> Voltar</Button
    >