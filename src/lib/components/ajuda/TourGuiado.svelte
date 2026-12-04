<script lang="ts">
  /**
   * Tour guiado: escurece a tela, destaca um elemento por vez e explica para
   * que ele serve. Anterior/Próximo/Pular, setas do teclado e Esc.
   * Passos cujo alvo não está na tela são pulados.
   */
  import { tick, untrack } from 'svelte';
  import { TOURS, marcarTourVisto, type PassoTour } from '$lib/ajuda/tours';
  import { tourAtivo } from '$lib/ajuda/estado';

  const todos = Object.values(TOURS);

  let passos: PassoTour[] = $state([]);
  let indice = $state(0);
  let ret: { top: number; left: number; width: number; height: number } | null = $state(null);
  let popover: HTMLDivElement | undefined = $state();
  let botaoProximo: HTMLButtonElement | undefined = $state();
  let altPopover = $state(180);
  let largura = $state(1024);
  let altura = $state(768);

  const MARGEM = 8;
  const passo = $derived(passos[indice]);
  const ultimo = $derived(indice === passos.length - 1);

  function visivel(el: Element | null): el is HTMLElement {
    if (!(el instanceof HTMLElement)) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  async function medir() {
    largura = window.innerWidth;
    altura = window.innerHeight;
    const el = passo ? document.querySelector(passo.alvo) : null;
    if (!visivel(el)) {
      ret = null;
      return;
    }
    const r = el.getBoundingClientRect();
    ret = {
      top: r.top - MARGEM,
      left: r.left - MARGEM,
      width: r.width + MARGEM * 2,
      height: r.height + MARGEM * 2
    };
    await tick();
    altPopover = popover?.offsetHeight || 180;
  }

  async function mostrar(i: number) {
    indice = i;
    const el = document.querySelector(passos[i]?.alvo || '');
    if (visivel(el)) {
      const r = el.getBoundingClientRect();
      // Rola só se o alvo não couber na tela.
      if (r.top < 70 || r.bottom > window.innerHeight - 40) {
        el.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
      }
    }
    await medir();
    botaoProximo?.focus();
  }

  function encerrar() {
    const id = $tourAtivo;
    if (id) marcarTourVisto(id);
    tourAtivo.set(null);
    passos = [];
    ret = null;
  }

  // Inicia quando a store recebe o id de um tour.
  $effect(() => {
    const id = $tourAtivo;
    if (!id) return;
    // Só o id do tour dispara este efeito; o resto é lido sem criar dependência.
    untrack(() => iniciar(id));
  });

  function iniciar(id: string) {
    const tour = todos.find((t) => t.id === id);
    const disponiveis = (tour?.passos || []).filter((p) => visivel(document.querySelector(p.alvo)));
    if (!disponiveis.length) {
      tourAtivo.set(null);
      return;
    }
    passos = disponiveis;
    void mostrar(0);
  }

  function teclado(e: KeyboardEvent) {
    if (!passos.length) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      encerrar();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (ultimo) encerrar();
      else void mostrar(indice + 1);
    } else if (e.key === 'ArrowLeft' && indice > 0) {
      e.preventDefault();
      void mostrar(indice - 1);
    }
  }

  // Posição do balão: abaixo do alvo; se não couber, acima; sem alvo, no centro.
  const larguraPopover = $derived(Math.min(340, largura - 24));
  const posicao = $derived.by(() => {
    if (!ret) {
      return {
        top: Math.max(12, (altura - altPopover) / 2),
        left: (largura - larguraPopover) / 2
      };
    }
    const abaixo = ret.top + ret.height + 12;
    const top =
      abaixo + altPopover <= altura - 12 ? abaixo : Math.max(12, ret.top - altPopover - 12);
    const left = Math.min(Math.max(12, ret.left), largura - larguraPopover - 12);
    return { top, left };
  });
</script>

<svelte:window onresize={medir} onscroll={medir} onkeydown={teclado} />

{#if passos.length && passo}
  <div
    class="tour-camada"
    class:tour-camada--escura={!ret}
    aria-hidden="true"
    onclick={encerrar}
  ></div>
  {#if ret}
    <div
      class="tour-recorte"
      aria-hidden="true"
      style="top:{ret.top}px;left:{ret.left}px;width:{ret.width}px;height:{ret.height}px"
    ></div>
  {/if}
  <div
    bind:this={popover}
    class="tour-balao"
    role="dialog"
    aria-modal="true"
    aria-labelledby="tour-titulo"
    aria-describedby="tour-texto"
    style="top:{posicao.top}px;left:{posicao.left}px;width:{larguraPopover}px"
  >
    <p class="text-xs font-semibold tracking-wide text-blue-700 uppercase">
      Passo {indice + 1} de {passos.length}
    </p>
    <h2 id="tour-titulo" class="mt-1 text-base font-semibold text-slate-900">{passo.titulo}</h2>
    <p id="tour-texto" class="mt-1 text-sm leading-relaxed text-slate-700">{passo.texto}</p>
    <div class="vtur-actions-inline mt-4 flex items-center justify-between gap-2">
      <button
        type="button"
        class="vtur-button rounded-lg px-2 py-1.5 text-sm text-slate-500 hover:text-slate-800"
        onclick={encerrar}>Pular</button
      >
      <div class="flex gap-2">
        {#if indice > 0}
          <button
            type="button"
            class="vtur-button rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onclick={() => mostrar(indice - 1)}>Anterior</button
          >
        {/if}
        <button
          bind:this={botaoProximo}
          type="button"
          class="vtur-button rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-300 focus:outline-hidden"
          onclick={() => (ultimo ? encerrar() : mostrar(indice + 1))}
          >{ultimo ? 'Concluir' : 'Próximo'}</button
        >
      </div>
    </div>
  </div>
{/if}

<style>
  .tour-camada {
    position: fixed;
    inset: 0;
    z-index: 9990;
  }
  .tour-camada--escura {
    background: rgb(15 23 42 / 55%);
  }
  .tour-recorte {
    position: fixed;
    z-index: 9991;
    border-radius: 12px;
    box-shadow:
      0 0 0 3px #3b82f6,
      0 0 0 9999px rgb(15 23 42 / 55%);
    pointer-events: none;
    transition: all 0.2s ease;
  }
  .tour-balao {
    position: fixed;
    z-index: 9992;
    border-radius: 14px;
    background: #fff;
    padding: 16px;
    box-shadow: 0 20px 50px rgb(15 23 42 / 30%);
  }
  @media (prefers-reduced-motion: reduce) {
    .tour-recorte {
      transition: none;
    }
  }
</style>
