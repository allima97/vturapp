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
  import '$lib/styles/comprovante.css';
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
    {#if item}
      <Button
        variant="secondary"
        href={`/operacao/passagens?editar=${encodeURIComponent($page.url.searchParams.get('id') || '')}&origem=comprovante`}
        ><Pencil size={16} class="mr-2" /> Editar</Button
      >
      <Button color="operacao" on:click={imprimir}>Imprimir / Salvar em PDF</Button>
      {#if item}
        <label class="modelo-select"
          >Modelo
          <select bind:value={modeloPdf}>
            <option value="padrao">Padrão</option>
            <option value="moderno">Moderno</option>
          </select>
        </label>
      {/if}
    {/if}
  </div>
  {#if loading}
    <p>Carregando comprovante...</p>
  {:else if error}
    <p role="alert">{error}</p>
  {:else if item}
    <div class="acoes">
      {#if cidadesIndisponiveis}
        <p role="status">
          Não foi possível consultar as cidades dos aeroportos. Você pode informá-las ao editar a
          passagem.
        </p>
      {/if}
    </div>
    {#if modeloPdf === 'padrao'}
      <header class="cabecalho">
        <strong>{[...new Set(item.trechos.map((trecho) => trecho.companhia))].join(' / ')}</strong>
        <span>COMPROVANTE DE VIAGEM</span>
      </header>
      <div class="reserva">
        <div>
          <span class="rotulo">CÓDIGO DE RESERVA (PNR)</span>
          <strong class="localizador">{item.localizador}</strong>
        </div>
        <div class="resumo">
          <p>
            <strong>Rota:</strong>
            {resumoRotas(item.trechos, aeroporto)}
          </p>
          <p>
            <strong>Passageiros:</strong>
            {resumoPassageiros(item.passageiros)}
          </p>
          {#if item.emissao}<p><strong>Emissão:</strong> {data(item.emissao, true)}</p>{/if}
        </div>
      </div>
      <h2>ITINERÁRIO DE VOO</h2>
      {#each item.trechos as trecho, i}
        <section class="trecho">
          <div class="trecho-cabecalho">
            <strong>{tituloTrecho(item.trechos, i)} — {data(trecho.saida, true)}</strong>
            <strong>Voo {trecho.voo}</strong>
          </div>
          <div class="trecho-corpo">
            <div class="trajeto">
              <div class="local">
                <strong class="codigo">{trecho.origem}</strong>
                <strong
                  >{cidade(trecho.origem, trecho.cidadeOrigem) || 'Cidade não informada'}</strong
                >
                <p>{data(trecho.saida)} — <strong>{horario(trecho.saida)}</strong></p>
              </div>
              <div class="duracao">
                <strong>DURAÇÃO: {trecho.duracao || 'Não informada'}</strong><span>✈</span>
                {#if avisoChegada(trecho.saida, trecho.chegada)}
                  <small class="aviso-chegada">{avisoChegada(trecho.saida, trecho.chegada)}</small>
                {/if}
              </div>
              <div class="local destino">
                <strong class="codigo">{trecho.destino}</strong>
                <strong
                  >{cidade(trecho.destino, trecho.cidadeDestino) || 'Cidade não informada'}</strong
                >
                <p>{data(trecho.chegada)} — <strong>{horario(trecho.chegada)}</strong></p>
              </div>
            </div>
            <div class="detalhes">
              <div><span class="rotulo">COMPANHIA</span><strong>{trecho.companhia}</strong></div>
              <div>
                <span class="rotulo">CLASSE</span><strong>{trecho.classe || 'Não informada'}</strong
                >
              </div>
              <div>
                <span class="rotulo">TARIFA</span><strong>{trecho.tarifa?.trim() || '-'}</strong>
              </div>
              <div><span class="rotulo">ASSENTOS</span><strong>{assentos(i)}</strong></div>
              <div>
                <span class="rotulo">STATUS DO VOO</span><strong
                  >{trecho.status || 'Não informado'}</strong
                >
              </div>
            </div>
          </div>
        </section>
      {/each}
      <h2>PASSAGEIROS E BILHETES ELETRÔNICOS</h2>
      <table>
        <thead
          ><tr
            ><th>Nome do passageiro</th><th>Tipo</th><th>Número do bilhete</th><th
              >Status do bilhete</th
            ></tr
          ></thead
        >
        <tbody>
          {#each item.passageiros as passageiro}
            <tr
              ><td><strong>{nomePassageiroMaiusculo(passageiro.nome)}</strong></td><td
                >{passageiro.tipo === 'ADT'
                  ? 'Adulto'
                  : passageiro.tipo === 'CHD'
                    ? 'Criança'
                    : passageiro.tipo === 'INF'
                      ? 'Infant'
                      : 'Não informado'}</td
              ><td>{passageiro.bilhete || 'Não informado'}</td><td
                >{passageiro.status || 'Não informado'}</td
              ></tr
            >
          {/each}
        </tbody>
      </table>
      <aside class="aviso-embarque" aria-label="Orientações de embarque">
        <strong>Atenção ao horário de seu embarque!</strong>
        <p>
          Apresente-se no aeroporto indicado com pelo menos 3 horas de antecedência para voos
          internacionais e 2 horas de antecedência para voos nacionais.
        </p>
        <p>
          <strong>
            Para um maior controle, baixe o aplicativo da companhia aérea e acompanhe a situação de
            seu voo.
          </strong>
        </p>
      </aside>
      <footer>
        {[...new Set(item.trechos.map((trecho) => trecho.companhia))].join(' / ')} — Reserva: {item.localizador}
      </footer>
    {:else if modeloPdf === 'moderno'}
      {@const cias = [...new Set(item.trechos.map((trecho) => trecho.companhia))].join(' / ')}
      {@const rotaInfo = rotaModerno(item.trechos)}
      <div class="mod-doc">
        <div class="mod-kicker-bar"><span></span><span></span><span></span></div>
        <header class="mod-cabecalho">
          <div class="mod-cia-linha">{cias} • Bilhete Eletrônico</div>
          <h1 class="mod-titulo">COMPROVANTE DE VIAGEM</h1>
          <div class="mod-meta-linha">
            <span>
              <svg class="mod-ico" viewBox="0 0 24 24" aria-hidden="true"
                ><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle
                  cx="9"
                  cy="7"
                  r="4"
                /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg
              >
              <b>Passageiros:</b>
              {resumoPassageiros(item.passageiros)}
            </span>
            {#if item.emissao}
              <span>
                <svg class="mod-ico" viewBox="0 0 24 24" aria-hidden="true"
                  ><rect x="3" y="4" width="18" height="18" rx="2" /><line
                    x1="16"
                    y1="2"
                    x2="16"
                    y2="6"
                  /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg
                >
                <b>Emissão:</b>
                {data(item.emissao, true)}
              </span>
            {/if}
          </div>
        </header>
        <section class="mod-resumo">
          <div class="mod-resumo-rota">
            <div class="mod-card-label">Rota da Viagem</div>
            <div class="mod-rota-valor">{rotaInfo.rota}</div>
            {#if rotaInfo.detalhe}<div class="mod-rota-data">{rotaInfo.detalhe}</div>{/if}
          </div>
          <div class="mod-pnr-card">
            <div class="mod-card-label">Código de Reserva (PNR)</div>
            <strong class="mod-pnr-codigo">{item.localizador}</strong>
          </div>
        </section>
        <h2 class="mod-sec-titulo">Itinerário de Voo</h2>
        {#each item.trechos as trecho, i}
          <section class="mod-trecho">
            <div class="mod-trecho-header">
              <span class="mod-trecho-badge">{tituloTrecho(item.trechos, i)}</span>
              <span class="mod-trecho-data">{capitalizar(data(trecho.saida, true))}</span>
              <span class="mod-trecho-cia">{trecho.companhia} • Voo {trecho.voo}</span>
            </div>
            <div class="mod-trajeto">
              <div class="mod-local">
                <strong class="mod-iata">{trecho.origem}</strong>
                <span class="mod-cidade-nome"
                  >{cidade(trecho.origem, trecho.cidadeOrigem) || 'Cidade não informada'}</span
                >
                <span class="mod-horario">{dataHoraCurta(trecho.saida)}</span>
              </div>
              <div class="mod-centro">
                <span class="mod-voo-pill">Voo {trecho.voo}</span>
                <span class="mod-duracao"
                  >Duração: {duracaoFormatada(trecho.duracao) || 'Não informada'}</span
                >
              </div>
              <div class="mod-local mod-local-destino">
                <strong class="mod-iata">{trecho.destino}</strong>
                <span class="mod-cidade-nome"
                  >{cidade(trecho.destino, trecho.cidadeDestino) || 'Cidade não informada'}</span
                >
                <span class="mod-horario">{dataHoraCurta(trecho.chegada)}</span>
                {#if avisoChegada(trecho.saida, trecho.chegada)}
                  <small class="aviso-chegada">{avisoChegada(trecho.saida, trecho.chegada)}</small>
                {/if}
              </div>
            </div>
            <div class="mod-grade">
              <div class="mod-campo">
                <span class="mod-rotulo">Companhia</span><strong
                  >{trecho.companhia.toUpperCase()}</strong
                >
              </div>
              <div class="mod-campo">
                <span class="mod-rotulo">Classe</span><strong>{trecho.classe || '—'}</strong>
              </div>
              <div class="mod-campo">
                <span class="mod-rotulo">Tarifa</span><strong>{trecho.tarifa || '—'}</strong>
              </div>
              <div class="mod-campo">
                <span class="mod-rotulo">Assentos</span><strong>{assentos(i) || '—'}</strong>
              </div>
              <div class="mod-campo">
                <span class="mod-rotulo">Status do Voo</span><strong
                  >{trecho.status ? `✓ ${trecho.status}` : '—'}</strong
                >
              </div>
            </div>
          </section>
        {/each}
        <h2 class="mod-sec-titulo">Passageiros e Bilhetes Eletrônicos</h2>
        <table class="mod-tabela">
          <thead>
            <tr>
              <th>Nome do passageiro</th><th>Tipo</th><th>Número do bilhete</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {#each item.passageiros as passageiro}
              <tr>
                <td class="mod-pax-nome">{nomePassageiroMaiusculo(passageiro.nome)}</td>
                <td
                  >{passageiro.tipo === 'ADT'
                    ? 'Adulto'
                    : passageiro.tipo === 'CHD'
                      ? 'Criança'
                      : passageiro.tipo === 'INF'
                        ? 'Infant'
                        : 'Não informado'}</td
                >
                <td class="mod-bilhete">{passageiro.bilhete || 'Não informado'}</td>
                <td class="mod-pax-status"
                  >{passageiro.status ? `✓ ${passageiro.status}` : 'Não informado'}</td
                >
              </tr>
            {/each}
          </tbody>
        </table>
        <aside class="mod-atencao">
          <div class="mod-atencao-titulo">
            <svg class="mod-ico" viewBox="0 0 24 24" aria-hidden="true"
              ><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg
            >
            Atenção ao horário de seu embarque!
          </div>
          <ul>
            <li>
              Apresente-se no aeroporto indicado com pelo menos <b>3 horas de antecedência</b> para
              voos internacionais e <b>2 horas de antecedência</b> para voos nacionais.
            </li>
            <li>
              Para um maior controle, baixe o aplicativo da companhia aérea (<b>{cias}</b>) e
              acompanhe a situação de seu voo utilizando o código de reserva
              <b>{item.localizador}</b>.
            </li>
          </ul>
        </aside>
        <footer class="mod-rodape">
          <span>{cias.toUpperCase()} • Reserva: {item.localizador}</span>
        </footer>
      </div>
    {/if}
  {/if}
</div>
