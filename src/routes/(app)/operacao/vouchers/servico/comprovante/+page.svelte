<script lang="ts">
  import ContatoIcone from '../_components/ContatoIcone.svelte';
  import { ArrowLeft, Pencil } from '$lib/icons';
  import { onDestroy, onMount } from 'svelte';
  import { page } from '$app/stores';
  import Button from '$lib/components/ui/Button.svelte';
  import { apiGet } from '$lib/services/api';
  import { toUserMessage } from '$lib/utils/errors';
  import { nomePassageiroMaiusculo } from '$lib/passagens/nome';
  import '$lib/styles/comprovante.css';
  import type { VoucherRecord } from '$lib/vouchers/types';
  import {
    CONFIG_SERVICOS,
    SECOES_PADRAO,
    colunasGrade,
    detalheDoTitulo,
    formatarDataCurta,
    listaOpcoes,
    isTipoServico,
    limparServico,
    normalizarServico,
    valorExibicao,
    type CampoServico,
    type ConfigServico,
    type Registro,
    type ServicoDados
  } from '$lib/vouchers/servicos';

  let config: ConfigServico | null = null;
  let dados: ServicoDados | null = null;
  let modeloPdf: 'padrao' | 'moderno' = 'padrao';
  let error = '';
  let loading = true;
  let tituloAnterior: string | null = null;

  $: id = $page.url.searchParams.get('id') || '';

  function restaurarTitulo() {
    if (tituloAnterior !== null) {
      document.title = tituloAnterior;
      tituloAnterior = null;
    }
    window.removeEventListener('afterprint', restaurarTitulo);
  }

  function imprimir() {
    if (!dados || !config) return;
    if (tituloAnterior === null) tituloAnterior = document.title;
    document.title = dados.campos.localizador || config.rotulo;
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

  /** Campos preenchidos, já no formato de leitura. */
  function preenchidos(campos: CampoServico[], registro: Registro, ocultar: string[] = []) {
    return campos
      .filter((campo) => !ocultar.includes(campo.chave))
      .map((campo) => ({ campo, valor: valorExibicao(campo, registro[campo.chave]) }))
      .filter((linha) => linha.valor);
  }

  /** Campos do item, sem o primeiro quando ele já está no título do cartão. */
  function camposDoItem(c: ConfigServico, item: Registro, i: number, todos: Registro[]) {
    if (c.item.trajeto)
      return preenchidos(c.item.campos, item, [
        'estacao_origem',
        'cidade_origem',
        'estacao_destino',
        'cidade_destino',
        'partida',
        'chegada'
      ]);
    const titulo = c.item.titulo(item, i, todos);
    const detalhe = detalheDoTitulo(titulo);
    const primeiro = c.item.campos[0];
    // Não repete no corpo o que já está no título do cartão.
    const ocultar = c.item.campos
      .filter(
        (campo) =>
          (item[campo.chave] && item[campo.chave] === detalhe) ||
          (campo === primeiro && item[campo.chave] && titulo.includes(item[campo.chave]))
      )
      .map((campo) => campo.chave);
    return preenchidos(c.item.campos, item, ocultar);
  }

  /** "A pagar pelo hóspede": mostra só o valor com o símbolo da moeda (ex.: R$ 344,22). */
  function comValorAproximado<T extends { campo: CampoServico; valor: string }>(
    linhas: T[],
    item: Registro
  ) {
    const moeda = (item.a_pagar_moeda || '').trim();
    const simbolo = moeda.match(/\(([^)]+)\)/)?.[1] || moeda;
    return linhas
      .filter((l) => l.campo.chave !== 'a_pagar_moeda')
      .map((l) =>
        l.campo.chave === 'a_pagar'
          ? { ...l, valor: `${simbolo && !l.valor.startsWith(simbolo) ? `${simbolo} ` : ''}${l.valor} *` }
          : l
      );
  }

  /** Linhas abaixo da marca no cabeçalho (endereço, telefone e e-mail do hotel). */
  function contatoDe(c: ConfigServico, d: ServicoDados) {
    const linhas: { tipo: 'endereco' | 'telefone' | 'email'; texto: string }[] = [];
    for (const chave of c.contatoMarca || []) {
      const valor = d.campos[chave];
      if (!valor) continue;
      // A cidade vai na linha do endereço, quando o endereço ainda não a menciona.
      if (chave === 'cidade' && d.campos.endereco) {
        if (!d.campos.endereco.toLowerCase().includes(valor.toLowerCase()) && linhas[0])
          linhas[0].texto = `${linhas[0].texto} — ${valor}`;
        continue;
      }
      const tipo = chave === 'telefone' ? 'telefone' : chave === 'email' ? 'email' : 'endereco';
      linhas.push({ tipo, texto: valor });
    }
    return linhas;
  }

  /** Campos do quadro de dados, na ordem da configuração, com as observações quando couber. */
  function dadosDe(c: ConfigServico, d: ServicoDados) {
    const campos = c.ordemDados
      ? c.ordemDados
          .map((chave) => c.campos.find((campo) => campo.chave === chave))
          .filter((campo): campo is CampoServico => Boolean(campo))
      : c.campos.filter(
          (campo) =>
            campo.chave !== 'localizador' && !(c.ocultarNosDados || []).includes(campo.chave)
        );
    const linhas = preenchidos(campos, d.campos);
    if (c.observacoesNosDados && d.observacoes)
      linhas.push({
        campo: { chave: 'observacoes', rotulo: 'Observações', tipo: 'textarea', cheia: true },
        valor: d.observacoes
      });
    return linhas;
  }

  /** Colunas para a quantidade de campos (os de linha inteira ficam de fora da conta). */
  function estiloGrade(linhas: Array<{ campo: CampoServico }>) {
    const colunas = colunasGrade(linhas.filter((l) => !l.campo.cheia).length);
    return `grid-template-columns: repeat(${colunas}, auto);`;
  }

  /** Campos de múltipla escolha preenchidos (ex.: comodidades do hotel). */
  function listasDe(c: ConfigServico, d: ServicoDados) {
    return c.campos
      .filter((campo) => campo.tipo === 'opcoes' && listaOpcoes(d.campos[campo.chave]).length)
      .map((campo) => ({ campo, opcoes: listaOpcoes(d.campos[campo.chave]) }));
  }

  function periodoTexto(c: ConfigServico, d: ServicoDados) {
    const { inicio, fim } = c.periodo(d);
    if (!inicio) return '';
    return fim && fim !== inicio
      ? `${formatarDataCurta(inicio)} a ${formatarDataCurta(fim)}`
      : formatarDataCurta(inicio);
  }

  function principal(c: ConfigServico, d: ServicoDados) {
    return c.nome(d) || c.rotulo;
  }

  onMount(async () => {
    try {
      if (!id) throw new Error('Identificação do voucher não informada.');
      const { item } = await apiGet<{ item: VoucherRecord }>(
        `/api/v1/vouchers/${encodeURIComponent(id)}`
      );
      if (!isTipoServico(item?.provider)) throw new Error('Este voucher não é de serviço.');
      config = CONFIG_SERVICOS[item.provider];
      const extra = (item.extra_data || {}) as Record<string, unknown>;
      dados = limparServico(normalizarServico(item.provider, extra.servico));
    } catch (err) {
      error = toUserMessage(err, 'Não foi possível carregar o voucher.');
    } finally {
      loading = false;
    }
  });
</script>

<svelte:head>
  <title>{config ? `${config.rotulo} | Voucher` : 'Voucher'} | VTUR</title>
</svelte:head>

<div class="comprovante">
  <div class="acoes">
    <Button
      variant="secondary"
      href={$page.url.searchParams.get('origem') === 'edicao' && id
        ? `/operacao/vouchers/servico?id=${encodeURIComponent(id)}`
        : '/operacao/vouchers'}><ArrowLeft size={16} class="mr-2" /> Voltar</Button
    >
    {#if dados}
      <Button
        variant="secondary"
        href={`/operacao/vouchers/servico?id=${encodeURIComponent(id)}&origem=comprovante`}
        ><Pencil size={16} class="mr-2" /> Editar</Button
      >
      <Button color="operacao" on:click={imprimir}>Imprimir / Salvar em PDF</Button>
      <label class="modelo-select"
        >Modelo
        <select bind:value={modeloPdf}>
          <option value="padrao">Padrão</option>
          <option value="moderno">Moderno</option>
        </select>
      </label>
    {/if}
  </div>
  {#if loading}
    <p>Carregando voucher...</p>
  {:else if error}
    <p role="alert">{error}</p>
  {:else if dados && config}
    {@const fornecedor =
      dados.campos[config.campoMarca] || dados.campos.fornecedor || config.rotulo}
    {@const periodo = periodoTexto(config, dados)}
    {@const destaque = config.destaque?.(dados) || null}
    {@const dadosGerais = dadosDe(config, dados)}
    {@const ordemSecoes = config.secoes || SECOES_PADRAO}
    {@const avisos = config.avisos(dados)}
    {@const contato = contatoDe(config, dados)}
    {@const listas = listasDe(config, dados)}
    {@const colunasPax = config.passageiros.campos}
    {#if modeloPdf === 'padrao'}
      <header class="cabecalho">
        <div>
          <strong>{fornecedor}</strong>
          {#if contato.length}
            <div class="cabecalho-contato">
              {#each contato as linha}<p><ContatoIcone tipo={linha.tipo} />{linha.texto}</p>{/each}
            </div>
          {/if}
        </div>
        <span>{config.tituloDocumento}</span>
      </header>
      <div class="reserva">
        <div>
          <span class="rotulo"
            >{(
              config.campos.find((c) => c.chave === 'localizador')?.rotulo || 'Reserva'
            ).toUpperCase()}</span
          >
          <strong class="localizador">{dados.campos.localizador || '—'}</strong>
        </div>
        <div class="resumo">
          <p><strong>{config.rotulo}:</strong> {principal(config, dados)}</p>
          {#if periodo}<p><strong>Período:</strong> {periodo}</p>{/if}
          <p>
            <strong
              >{config.passageiros.secao.charAt(0) +
                config.passageiros.secao.slice(1).toLowerCase()}:</strong
            >
            {dados.passageiros.length}
          </p>
          {#if dados.campos.emissao}<p>
              <strong>Emissão:</strong>
              {formatarDataCurta(dados.campos.emissao)}
            </p>{/if}
        </div>
      </div>
      {#if destaque}
        <section class="trecho" style="margin-top: 16px;">
          <div class="trecho-corpo">
            <div class="trajeto">
              <div class="local">
                <strong class="codigo" class:codigo--texto={destaque.origem.codigo.length > 12}
                  >{destaque.origem.codigo}</strong
                >
                <strong>{destaque.origem.nome}</strong>
                {#if destaque.origem.quando}<p>{destaque.origem.quando}</p>{/if}
              </div>
              <div class="duracao">
                <strong>{destaque.centro}</strong><span>{destaque.centroIcone}</span>
              </div>
              <div class="local destino">
                <strong class="codigo" class:codigo--texto={destaque.destino.codigo.length > 12}
                  >{destaque.destino.codigo}</strong
                >
                <strong>{destaque.destino.nome}</strong>
                {#if destaque.destino.quando}<p>{destaque.destino.quando}</p>{/if}
              </div>
            </div>
          </div>
        </section>
      {/if}
      {#each ordemSecoes as secao (secao)}
        {#if secao === 'dados'}
          {#if dadosGerais.length}
            <h2>{config.tituloDados}</h2>
            <section class="trecho">
              <div class="trecho-corpo">
                <div
                  class="detalhes grade-distribuida"
                  style={`border-top: 0; margin-top: 0; padding-top: 0; ${estiloGrade(dadosGerais)}`}
                >
                  {#each dadosGerais as { campo, valor }}
                    <div class:campo-cheio={campo.cheia}>
                      <span class="rotulo">{campo.rotulo.toUpperCase()}</span><strong
                        class:texto-livre={campo.tipo === 'textarea'}>{valor}</strong
                      >
                    </div>
                  {/each}
                </div>
              </div>
            </section>
          {/if}
        {:else if secao === 'listas'}
          {#each listas as { campo, opcoes }}
            <h2>{campo.rotulo.toUpperCase()}</h2>
            <ul class="comodidades">
              {#each opcoes as opcao}<li>✓ {opcao}</li>{/each}
            </ul>
          {/each}
        {:else if secao === 'itens'}
          {#if dados.itens.length}
            <h2>{config.item.secao}</h2>
            {#each dados.itens as item, i}
              {@const trajeto = config.item.trajeto?.(item) || null}
              {@const campos = comValorAproximado(camposDoItem(config, item, i, dados.itens), item)}
              <section class="trecho">
                <div class="trecho-cabecalho">
                  <strong>{config.item.titulo(item, i, dados.itens)}</strong>
                </div>
                <div class="trecho-corpo">
                  {#if trajeto}
                    <div class="trajeto">
                      <div class="local">
                        <strong
                          class="codigo"
                          class:codigo--texto={trajeto.origem.codigo.length > 12}
                          >{trajeto.origem.codigo}</strong
                        >
                        {#if trajeto.origem.nome}<strong>{trajeto.origem.nome}</strong>{/if}
                        {#if trajeto.origem.quando}<p>{trajeto.origem.quando}</p>{/if}
                      </div>
                      <div class="duracao">
                        <strong>{trajeto.centro}</strong><span>{trajeto.centroIcone}</span>
                      </div>
                      <div class="local destino">
                        <strong
                          class="codigo"
                          class:codigo--texto={trajeto.destino.codigo.length > 12}
                          >{trajeto.destino.codigo}</strong
                        >
                        {#if trajeto.destino.nome}<strong>{trajeto.destino.nome}</strong>{/if}
                        {#if trajeto.destino.quando}<p>{trajeto.destino.quando}</p>{/if}
                      </div>
                    </div>
                  {/if}
                  {#if campos.length}
                    <div
                      class="detalhes grade-distribuida"
                      style={`${trajeto ? '' : 'border-top: 0; margin-top: 0; padding-top: 0;'} ${estiloGrade(campos)}`}
                    >
                      {#each campos as { campo, valor }}
                        <div class:campo-cheio={campo.cheia}>
                          <span class="rotulo">{campo.rotulo.toUpperCase()}</span><strong
                            class:texto-livre={campo.tipo === 'textarea'}>{valor}</strong
                          >
                        </div>
                      {/each}
                    </div>
                  {/if}
                </div>
              </section>
            {/each}
            {#if dados.itens.some((it) => (it.a_pagar || '').trim())}
              <p class="nota-aproximado" style="margin: 4px 2px 0; font-size: 8pt; color: #6b7280;">
                * Valores aproximados, sujeitos a variação cambial.
              </p>
            {/if}
          {/if}
        {:else if secao === 'passageiros'}
          {#if dados.passageiros.length}
            <h2>{config.passageiros.secao}</h2>
            <table>
              <thead>
                <tr>
                  {#each colunasPax as campo}<th>{campo.rotulo}</th>{/each}
                </tr>
              </thead>
              <tbody>
                {#each dados.passageiros as passageiro}
                  <tr>
                    {#each colunasPax as campo, j}
                      <td
                        >{#if j === 0}<strong
                            >{nomePassageiroMaiusculo(passageiro[campo.chave])}</strong
                          >{:else}{valorExibicao(campo, passageiro[campo.chave]) || '—'}{/if}</td
                      >
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        {/if}
      {/each}
      <aside class="aviso-embarque" aria-label="Informações importantes">
        <strong>Informações importantes</strong>
        {#each avisos as aviso}<p>{aviso}</p>{/each}
        {#if dados.observacoes && !config.observacoesNosDados}<p class="texto-livre">
            <strong>{dados.observacoes}</strong>
          </p>{/if}
      </aside>
      <footer>
        {fornecedor} — {config.rotulo}{dados.campos.localizador
          ? ` — Reserva: ${dados.campos.localizador}`
          : ''}
      </footer>
    {:else}
      <div class="mod-doc">
        <div class="mod-kicker-bar"><span></span><span></span><span></span></div>
        <header class="mod-cabecalho">
          <div class="mod-cia-linha">{fornecedor} • {config.rotulo}</div>
          <h1 class="mod-titulo">{config.tituloDocumento}</h1>
          <div class="mod-meta-linha">
            <span>
              <svg class="mod-ico" viewBox="0 0 24 24" aria-hidden="true"
                ><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle
                  cx="9"
                  cy="7"
                  r="4"
                /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg
              >
              <b
                >{config.passageiros.secao.charAt(0) +
                  config.passageiros.secao.slice(1).toLowerCase()}:</b
              >
              {dados.passageiros.length}
            </span>
            {#if periodo}
              <span>
                <svg class="mod-ico" viewBox="0 0 24 24" aria-hidden="true"
                  ><rect x="3" y="4" width="18" height="18" rx="2" /><line
                    x1="16"
                    y1="2"
                    x2="16"
                    y2="6"
                  /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg
                >
                <b>Período:</b>
                {periodo}
              </span>
            {/if}
          </div>
        </header>
        <section class="mod-resumo">
          <div class="mod-resumo-rota">
            <div class="mod-card-label">{config.rotulo}</div>
            <div class="mod-rota-valor">{principal(config, dados)}</div>
            {#if contato.length}
              <div class="mod-rota-data">
                {#each contato as linha}<div><ContatoIcone tipo={linha.tipo} />{linha.texto}</div>{/each}
              </div>
            {:else if config.resumo(dados) && config.resumo(dados) !== principal(config, dados)}
              <div class="mod-rota-data">{config.resumo(dados)}</div>
            {/if}
          </div>
          <div class="mod-pnr-card">
            <div class="mod-card-label">
              {config.campos.find((c) => c.chave === 'localizador')?.rotulo || 'Reserva'}
            </div>
            <strong class="mod-pnr-codigo">{dados.campos.localizador || '—'}</strong>
          </div>
        </section>
        {#if destaque}
          <section class="mod-trecho">
            <div class="mod-trajeto">
              <div class="mod-local">
                <strong class="mod-iata" class:mod-iata--texto={destaque.origem.codigo.length > 4}
                  >{destaque.origem.codigo}</strong
                >
                <span class="mod-cidade-nome">{destaque.origem.nome}</span>
                {#if destaque.origem.quando}<span class="mod-horario">{destaque.origem.quando}</span
                  >{/if}
              </div>
              <div class="mod-centro">
                {#if destaque.centro}<span class="mod-voo-pill">{destaque.centro}</span>{/if}
              </div>
              <div class="mod-local mod-local-destino">
                <strong class="mod-iata" class:mod-iata--texto={destaque.destino.codigo.length > 4}
                  >{destaque.destino.codigo}</strong
                >
                <span class="mod-cidade-nome">{destaque.destino.nome}</span>
                {#if destaque.destino.quando}<span class="mod-horario"
                    >{destaque.destino.quando}</span
                  >{/if}
              </div>
            </div>
          </section>
        {/if}
        {#each ordemSecoes as secao (secao)}
          {#if secao === 'dados'}
            {#if dadosGerais.length}
              <h2 class="mod-sec-titulo">{config.tituloDados}</h2>
              <section class="mod-trecho">
                <div
                  class="mod-grade mod-grade--auto grade-distribuida"
                  style={`border-top: 0; ${estiloGrade(dadosGerais)}`}
                >
                  {#each dadosGerais as { campo, valor }}
                    <div class="mod-campo" class:mod-campo--cheio={campo.cheia}>
                      <span class="mod-rotulo">{campo.rotulo}</span><strong
                        class:texto-livre={campo.tipo === 'textarea'}>{valor}</strong
                      >
                    </div>
                  {/each}
                </div>
              </section>
            {/if}
          {:else if secao === 'listas'}
            {#each listas as { campo, opcoes }}
              <h2 class="mod-sec-titulo">{campo.rotulo}</h2>
              <ul class="comodidades comodidades--moderno">
                {#each opcoes as opcao}<li>✓ {opcao}</li>{/each}
              </ul>
            {/each}
          {:else if secao === 'itens'}
            {#if dados.itens.length}
              <h2 class="mod-sec-titulo">{config.item.secao}</h2>
              {#each dados.itens as item, i}
                {@const trajeto = config.item.trajeto?.(item) || null}
                {@const campos = comValorAproximado(camposDoItem(config, item, i, dados.itens), item)}
                <section class="mod-trecho">
                  <div class="mod-trecho-header">
                    <span class="mod-trecho-badge">{config.item.singular} {i + 1}</span>
                    <span class="mod-trecho-data"
                      >{detalheDoTitulo(config.item.titulo(item, i, dados.itens))}</span
                    >
                  </div>
                  {#if trajeto}
                    <div class="mod-trajeto">
                      <div class="mod-local">
                        <strong
                          class="mod-iata"
                          class:mod-iata--texto={trajeto.origem.codigo.length > 4}
                          >{trajeto.origem.codigo}</strong
                        >
                        {#if trajeto.origem.nome}<span class="mod-cidade-nome"
                            >{trajeto.origem.nome}</span
                          >{/if}
                        {#if trajeto.origem.quando}<span class="mod-horario"
                            >{trajeto.origem.quando}</span
                          >{/if}
                      </div>
                      <div class="mod-centro">
                        {#if trajeto.centro}<span class="mod-voo-pill">{trajeto.centro}</span>{/if}
                      </div>
                      <div class="mod-local mod-local-destino">
                        <strong
                          class="mod-iata"
                          class:mod-iata--texto={trajeto.destino.codigo.length > 4}
                          >{trajeto.destino.codigo}</strong
                        >
                        {#if trajeto.destino.nome}<span class="mod-cidade-nome"
                            >{trajeto.destino.nome}</span
                          >{/if}
                        {#if trajeto.destino.quando}<span class="mod-horario"
                            >{trajeto.destino.quando}</span
                          >{/if}
                      </div>
                    </div>
                  {/if}
                  {#if campos.length}
                    <div
                      class="mod-grade mod-grade--auto grade-distribuida"
                      style={`${trajeto ? '' : 'border-top: 0;'} ${estiloGrade(campos)}`}
                    >
                      {#each campos as { campo, valor }}
                        <div class="mod-campo" class:mod-campo--cheio={campo.cheia}>
                          <span class="mod-rotulo">{campo.rotulo}</span><strong
                            class:texto-livre={campo.tipo === 'textarea'}>{valor}</strong
                          >
                        </div>
                      {/each}
                    </div>
                  {/if}
                </section>
              {/each}
              {#if dados.itens.some((it) => (it.a_pagar || '').trim())}
              <p class="nota-aproximado" style="margin: 4px 2px 0; font-size: 8pt; color: #6b7280;">
                * Valores aproximados, sujeitos a variação cambial.
              </p>
            {/if}
            {/if}
          {:else if secao === 'passageiros'}
            {#if dados.passageiros.length}
              <h2 class="mod-sec-titulo">{config.passageiros.secao}</h2>
              <table class="mod-tabela">
                <thead>
                  <tr>
                    {#each colunasPax as campo}<th>{campo.rotulo}</th>{/each}
                  </tr>
                </thead>
                <tbody>
                  {#each dados.passageiros as passageiro}
                    <tr>
                      {#each colunasPax as campo, j}
                        {#if j === 0}
                          <td class="mod-pax-nome"
                            >{nomePassageiroMaiusculo(passageiro[campo.chave])}</td
                          >
                        {:else}
                          <td>{valorExibicao(campo, passageiro[campo.chave]) || '—'}</td>
                        {/if}
                      {/each}
                    </tr>
                  {/each}
                </tbody>
              </table>
            {/if}
          {/if}
        {/each}
        <aside class="mod-atencao">
          <div class="mod-atencao-titulo">
            <svg class="mod-ico" viewBox="0 0 24 24" aria-hidden="true"
              ><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line
                x1="12"
                y1="16"
                x2="12.01"
                y2="16"
              /></svg
            >
            Informações importantes
          </div>
          <ul>
            {#each avisos as aviso}<li>{aviso}</li>{/each}
            {#if dados.observacoes && !config.observacoesNosDados}<li class="texto-livre">
                <b>{dados.observacoes}</b>
              </li>{/if}
          </ul>
        </aside>
        <footer class="mod-rodape">
          <span
            >{fornecedor.toUpperCase()} • {config.rotulo}{dados.campos.localizador
              ? ` • Reserva: ${dados.campos.localizador}`
              : ''}</span
          >
        </footer>
      </div>
    {/if}
  {/if}
</div>
