<script lang="ts">
  /**
   * Painel lateral de ajuda (botão ? do topo ou tecla F1).
   *
   * Abre no artigo do manual que explica a tela atual, já no tópico certo
   * (src/lib/ajuda/rotas.ts), com índice, busca em todo o manual, tour
   * guiado da tela e outros tópicos. O conteúdo vem de Admin → Documentação.
   */
  import { tick, untrack } from 'svelte';
  import { page } from '$app/stores';
  import { HelpCircle, Search, X } from '$lib/icons';
  import { ajudaDaRota } from '$lib/ajuda/rotas';
  import { tourDaRota } from '$lib/ajuda/tours';
  import { ajudaAberta, carregarSecoesAjuda, tourAtivo, type SecaoAjuda } from '$lib/ajuda/estado';
  import { markdownParaHtml, slugTitulo, titulosDoMarkdown } from '$lib/utils/markdown';

  let dialogo: HTMLDialogElement | undefined = $state();
  let corpo: HTMLDivElement | undefined = $state();
  let secoes: SecaoAjuda[] = $state([]);
  let carregando = $state(false);
  let erro = $state('');
  let busca = $state('');
  let selecionada: string | null = $state(null);

  const PREFIXO = 'ajuda-';
  const rotaAtual = $derived(ajudaDaRota($page.url.pathname));
  const tour = $derived(tourDaRota($page.url.pathname));
  const secao = $derived(
    secoes.find((s) => s.module_key === (selecionada ?? rotaAtual.modulo)) ||
      secoes.find((s) => s.module_key === 'visao_geral') ||
      null
  );
  const ehDaTela = $derived(!!secao && secao.module_key === rotaAtual.modulo);
  const indice = $derived(secao ? titulosDoMarkdown(secao.content_markdown) : []);
  const html = $derived(secao ? markdownParaHtml(secao.content_markdown, PREFIXO) : '');
  const outras = $derived(secoes.filter((s) => s.module_key !== secao?.module_key));

  const normalizar = (v: string | null | undefined) =>
    String(v || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();

  /** Resultados da busca: seções e, dentro delas, os tópicos que citam o termo. */
  const resultados = $derived.by(() => {
    const termo = normalizar(busca.trim());
    if (termo.length < 2) return [];
    return secoes
      .map((s) => {
        const topicos = s.content_markdown
          .split(/^(?=#{2,3}\s)/m)
          .filter((bloco) => normalizar(bloco).includes(termo))
          .map((bloco) => {
            const titulo = bloco.match(/^#{2,3}\s+(.+)$/m)?.[1]?.trim() || '';
            const linha =
              bloco
                .split('\n')
                .find((l) => !/^#/.test(l) && normalizar(l).includes(termo))
                ?.replace(/[*`|#>]/g, '')
                .trim() || '';
            return { titulo, linha: linha.length > 140 ? `${linha.slice(0, 140)}…` : linha };
          })
          .slice(0, 3);
        const noTitulo = normalizar(`${s.title} ${s.summary}`).includes(termo);
        return { secao: s, topicos, relevancia: (noTitulo ? 10 : 0) + topicos.length };
      })
      .filter((r) => r.relevancia > 0)
      .sort((a, b) => b.relevancia - a.relevancia);
  });

  async function carregar() {
    if (secoes.length || carregando) return;
    carregando = true;
    erro = '';
    try {
      secoes = await carregarSecoesAjuda();
    } catch {
      erro = 'Não foi possível carregar a ajuda agora. Tente de novo em instantes.';
    } finally {
      carregando = false;
    }
  }

  async function irPara(id: string | null) {
    await tick();
    if (!corpo) return;
    if (!id) {
      corpo.scrollTop = 0;
      return;
    }
    const alvo = corpo.querySelector<HTMLElement>(`#${CSS.escape(PREFIXO + id)}`);
    if (!alvo) return;
    alvo.scrollIntoView({ block: 'start' });
    alvo.classList.add('ajuda-destaque');
    setTimeout(() => alvo.classList.remove('ajuda-destaque'), 1800);
  }

  function abrirSecao(moduleKey: string, topico?: string) {
    selecionada = moduleKey;
    busca = '';
    void irPara(topico ? slugTitulo(topico) : null);
  }

  // Abre/fecha o <dialog> conforme a store; ao abrir, vai ao tópico da tela.
  $effect(() => {
    if (!dialogo) return;
    if ($ajudaAberta && !dialogo.open) {
      const el = dialogo;
      untrack(() => {
        selecionada = null;
        busca = '';
        el.showModal();
        void carregar().then(() => irPara(rotaAtual.topico ? slugTitulo(rotaAtual.topico) : null));
      });
    } else if (!$ajudaAberta && dialogo.open) {
      dialogo.close();
    }
  });

  function iniciarTour() {
    if (!tour) return;
    ajudaAberta.set(false);
    tourAtivo.set(tour.id);
  }
</script>

<dialog
  bind:this={dialogo}
  class="painel-ajuda"
  aria-labelledby="painel-ajuda-titulo"
  onclose={() => ajudaAberta.set(false)}
  onclick={(e) => e.target === dialogo && dialogo?.close()}
>
  <div class="flex h-full flex-col">
    <header class="border-b border-slate-200 bg-blue-50 px-5 py-4">
      <div class="vtur-actions-inline flex items-center justify-between gap-3">
        <h2
          id="painel-ajuda-titulo"
          class="flex items-center gap-2 text-lg font-semibold text-blue-900"
        >
          <HelpCircle size={20} />
          Ajuda
        </h2>
        <button
          type="button"
          class="vtur-button vtur-icon-button h-9 w-9 rounded-lg text-slate-500 hover:bg-white"
          aria-label="Fechar ajuda"
          onclick={() => dialogo?.close()}
        >
          <X size={18} />
        </button>
      </div>
      <label class="relative mt-3 block">
        <span class="sr-only">Buscar na ajuda</span>
        <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400">
          <Search size={16} />
        </span>
        <input
          type="search"
          bind:value={busca}
          placeholder="Buscar na ajuda (ex.: comissão, cancelar venda)"
          class="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-800 focus:border-blue-400 focus:ring-2 focus:ring-blue-200 focus:outline-hidden"
        />
      </label>
      {#if secoes.length && busca.trim().length < 2 && (rotaAtual.topico || tour)}
        <div
          class="vtur-actions-inline mt-3 flex flex-wrap items-center gap-2 text-xs"
          style="flex-wrap: wrap !important"
        >
          <span class="font-semibold tracking-wide text-blue-900 uppercase">Nesta tela</span>
          {#if rotaAtual.topico}
            <button
              type="button"
              class="vtur-button rounded-full border border-blue-200 bg-white px-3 py-1 font-medium text-blue-800 hover:bg-blue-100"
              onclick={() => abrirSecao(rotaAtual.modulo, rotaAtual.topico)}
            >
              {rotaAtual.topico}
            </button>
          {/if}
          {#if tour}
            <button
              type="button"
              class="vtur-button rounded-full bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-700"
              onclick={iniciarTour}
            >
              Fazer o tour guiado
            </button>
          {/if}
        </div>
      {/if}
    </header>

    <div bind:this={corpo} class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
      {#if carregando}
        <p class="text-sm text-slate-500">Carregando a ajuda…</p>
      {:else if erro}
        <p role="alert" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      {:else if !secoes.length}
        <p class="text-sm text-slate-500">
          A ajuda ainda não foi publicada. Peça ao administrador para carregar o manual em Admin →
          Documentação.
        </p>
      {:else if busca.trim().length >= 2}
        <p class="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {resultados.length} resultado(s)
        </p>
        <ul class="space-y-2">
          {#each resultados as r (r.secao.id)}
            <li class="rounded-xl border border-slate-200 p-3">
              <button
                type="button"
                class="text-left text-sm font-semibold text-blue-800 hover:underline"
                onclick={() => abrirSecao(r.secao.module_key)}>{r.secao.title}</button
              >
              {#each r.topicos as t (t.titulo + t.linha)}
                <button
                  type="button"
                  class="mt-1 block w-full rounded-md px-2 py-1 text-left text-xs text-slate-600 hover:bg-slate-50"
                  onclick={() => abrirSecao(r.secao.module_key, t.titulo || undefined)}
                >
                  {#if t.titulo}<span class="font-medium text-slate-800">{t.titulo}</span> ·
                  {/if}{t.linha}
                </button>
              {/each}
            </li>
          {:else}
            <li class="text-sm text-slate-500">
              Nada encontrado. Tente outra palavra, como o nome da tela ou do botão.
            </li>
          {/each}
        </ul>
      {:else if secao}
        {#if ehDaTela}
          <p class="mb-1 text-xs font-semibold tracking-wide text-blue-700 uppercase">
            Ajuda desta tela
          </p>
        {:else}
          <button
            type="button"
            class="mb-2 text-xs font-medium text-blue-700 hover:underline"
            onclick={() => abrirSecao(rotaAtual.modulo, rotaAtual.topico)}
            >← Voltar para a ajuda desta tela</button
          >
        {/if}
        <h3 class="text-xl font-bold text-slate-900">{secao.title}</h3>
        {#if secao.summary}
          <p class="mt-1 text-sm text-slate-600">{secao.summary}</p>
        {/if}

        {#if indice.length > 2}
          <nav aria-label="Índice" class="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p class="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">Índice</p>
            <ul class="space-y-0.5 text-sm">
              {#each indice as t (t.id)}
                <li class={t.nivel === 3 ? 'pl-4' : ''}>
                  <button
                    type="button"
                    class="text-left text-blue-800 hover:underline"
                    onclick={() => irPara(t.id)}>{t.texto}</button
                  >
                </li>
              {/each}
            </ul>
          </nav>
        {/if}

        <!-- HTML gerado por markdownParaHtml: todo o texto vem escapado. -->
        <article class="mt-2 text-sm">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- HTML gerado por markdownParaHtml, com o conteúdo escapado -->
          {@html html}
        </article>

        {#if outras.length}
          <section class="mt-6 border-t border-slate-200 pt-4" aria-labelledby="ajuda-outros">
            <h4 id="ajuda-outros" class="mb-2 text-sm font-semibold text-slate-800">
              Outros tópicos
            </h4>
            <ul class="grid grid-cols-1 gap-1 text-sm">
              {#each outras as s (s.id)}
                <li>
                  <button
                    type="button"
                    class="text-left text-blue-800 hover:underline"
                    onclick={() => abrirSecao(s.module_key)}>{s.title}</button
                  >
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      {/if}
    </div>

    <footer class="border-t border-slate-200 px-5 py-2 text-xs text-slate-500">
      Atalho: <kbd class="rounded border border-slate-300 px-1">F1</kbd> abre esta ajuda em qualquer
      tela. Campos com <span aria-hidden="true">?</span> explicam o que preencher.
    </footer>
  </div>
</dialog>

<style>
  dialog.painel-ajuda {
    margin: 0 0 0 auto;
    width: min(34rem, 100vw);
    height: 100dvh;
    max-height: 100dvh;
    max-width: 100vw;
    padding: 0;
    border: 0;
    border-left: 1px solid var(--vtur-border-subtle, #e2e8f0);
    background: #fff;
    color: #0f172a;
    box-shadow: -24px 0 60px rgb(15 23 42 / 18%);
  }
  dialog.painel-ajuda::backdrop {
    background: rgb(15 23 42 / 35%);
  }
  dialog.painel-ajuda[open] {
    animation: painel-ajuda-entra 160ms ease-out;
  }
  @keyframes painel-ajuda-entra {
    from {
      transform: translateX(24px);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    dialog.painel-ajuda[open] {
      animation: none;
    }
  }
  dialog.painel-ajuda :global(.ajuda-destaque) {
    background: #eff6ff;
    border-radius: 6px;
    box-shadow: 0 0 0 4px #eff6ff;
    transition: background 0.3s;
  }
</style>
