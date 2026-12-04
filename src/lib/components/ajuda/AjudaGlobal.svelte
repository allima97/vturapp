<script lang="ts">
  /**
   * Ajuda do sistema, montada uma vez no layout do app:
   * painel da tela (F1 ou ?), tour guiado e o convite do tour na primeira visita.
   */
  import { page } from '$app/stores';
  import PainelAjuda from './PainelAjuda.svelte';
  import TourGuiado from './TourGuiado.svelte';
  import { ajudaAberta, tourAtivo } from '$lib/ajuda/estado';
  import { marcarTourVisto, tourDaRota, tourVisto, type Tour } from '$lib/ajuda/tours';

  let convite: Tour | null = $state(null);

  function digitando(alvo: EventTarget | null) {
    const el = alvo as HTMLElement | null;
    if (!el) return false;
    return (
      el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName.toUpperCase())
    );
  }

  function teclado(e: KeyboardEvent) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'F1' || (e.key === '?' && !digitando(e.target))) {
      e.preventDefault();
      ajudaAberta.set(true);
    }
  }

  // Na primeira visita a uma tela com tour, oferece o tour (sem abrir sozinho).
  $effect(() => {
    const tour = tourDaRota($page.url.pathname);
    convite = null;
    if (!tour || tourVisto(tour.id)) return;
    const t = setTimeout(() => {
      if (!$tourAtivo && !$ajudaAberta) convite = tour;
    }, 1200);
    return () => clearTimeout(t);
  });

  function aceitar() {
    if (!convite) return;
    tourAtivo.set(convite.id);
    convite = null;
  }

  function dispensar() {
    if (convite) marcarTourVisto(convite.id);
    convite = null;
  }
</script>

<svelte:window onkeydown={teclado} />

<PainelAjuda />
<TourGuiado />

{#if convite && !$tourAtivo}
  <div
    class="fixed right-4 bottom-20 z-[60] w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-blue-100 bg-white p-4 shadow-xl md:bottom-6"
    role="status"
  >
    <p class="text-sm font-semibold text-slate-900">Primeira vez aqui?</p>
    <p class="mt-1 text-sm text-slate-600">
      {convite.nome}: um passo a passo rápido mostra cada parte desta tela.
    </p>
    <div class="vtur-actions-inline mt-3 flex justify-end gap-2">
      <button
        type="button"
        class="vtur-button rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
        onclick={dispensar}>Agora não</button
      >
      <button
        type="button"
        class="vtur-button rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
        onclick={aceitar}>Fazer o tour</button
      >
    </div>
  </div>
{/if}
