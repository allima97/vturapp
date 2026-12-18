<script lang="ts">
  // Vouchers da venda: cada serviço (recibo) mostra o voucher emitido ou o botão "Emitir voucher".
  // A venda não exige voucher para existir, mas todo serviço vendido deve ter o seu.
  import { onMount } from 'svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { Plus, Ticket } from '$lib/icons';
  import { apiGet, isCanceledApiError } from '$lib/services/api';
  import { ROTULO_TIPO_VOUCHER } from '$lib/vouchers/servicos';
  import {
    hrefEmitirVoucher,
    tipoVoucherDoProduto,
    type VoucherDaVenda
  } from '$lib/vouchers/venda';
  import type { VendaDetalheView, VendaReciboResumo } from './tipos';

  export let venda: VendaDetalheView;
  export let vendaId: string;
  export let getReciboProdutoNome: (recibo: VendaReciboResumo) => string;

  let vouchers: VoucherDaVenda[] = [];
  let carregando = true;
  let erro = '';

  onMount(async () => {
    try {
      const data = await apiGet<{ items?: VoucherDaVenda[] }>(
        `/api/v1/vendas/${encodeURIComponent(vendaId)}/vouchers`
      );
      vouchers = data.items || [];
    } catch (err) {
      if (!isCanceledApiError(err)) erro = 'Não foi possível consultar os vouchers desta venda.';
    } finally {
      carregando = false;
    }
  });

  $: recibos = (venda.recibos || []).filter((recibo) => recibo.id);
  $: linhas = recibos.map((recibo) => {
    const produto = getReciboProdutoNome(recibo);
    const tipo = tipoVoucherDoProduto(
      recibo.tipo_produtos?.nome,
      recibo.tipo_produtos?.tipo,
      produto
    );
    return {
      recibo,
      produto,
      tipo,
      emitidos: vouchers.filter((v) => v.venda_recibo_id === recibo.id),
      href: hrefEmitirVoucher({ tipo, vendaId, reciboId: recibo.id })
    };
  });
  // Vouchers ligados à venda sem um serviço específico.
  $: avulsos = vouchers.filter(
    (v) => !v.venda_recibo_id || !recibos.some((r) => r.id === v.venda_recibo_id)
  );
  $: pendentes = linhas.filter((l) => !l.emitidos.length).length;
</script>

<Card header="Vouchers" color="vendas">
  {#if carregando}
    <p role="status" class="text-sm text-slate-500">Consultando vouchers...</p>
  {:else if erro}
    <p role="alert" class="text-sm text-red-700">{erro}</p>
  {:else}
    {#if pendentes > 0 && !venda.cancelada}
      <div
        role="status"
        class="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
      >
        {pendentes === 1
          ? '1 serviço desta venda ainda não tem voucher.'
          : `${pendentes} serviços desta venda ainda não têm voucher.`}
      </div>
    {/if}
    {#if linhas.length || avulsos.length}
      <ul class="divide-y divide-slate-100">
        {#each linhas as linha (linha.recibo.id)}
          <li class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <p class="font-medium text-slate-900">
                {linha.produto}{#if linha.recibo.numero_recibo}
                  <span class="text-slate-500"> · Recibo {linha.recibo.numero_recibo}</span>{/if}
              </p>
              <p class="text-sm text-slate-500">
                {linha.tipo ? `Voucher de ${ROTULO_TIPO_VOUCHER[linha.tipo]}` : 'Tipo a escolher'}
              </p>
              {#each linha.emitidos as voucher (voucher.id)}
                <a
                  class="text-vendas-700 mt-1 flex items-center gap-1 text-sm font-medium hover:underline"
                  href={voucher.href}><Ticket size={14} /> {voucher.nome}</a
                >
              {/each}
            </div>
            {#if !venda.cancelada}
              <Button
                variant={linha.emitidos.length ? 'secondary' : 'primary'}
                size="sm"
                href={linha.href}
                ><Plus size={14} class="mr-1" />
                {linha.emitidos.length ? 'Emitir outro' : 'Emitir voucher'}</Button
              >
            {/if}
          </li>
        {/each}
        {#each avulsos as voucher (voucher.id)}
          <li class="py-3">
            <a
              class="text-vendas-700 flex items-center gap-1 text-sm font-medium hover:underline"
              href={voucher.href}><Ticket size={14} /> {voucher.nome}</a
            >
          </li>
        {/each}
      </ul>
    {:else}
      <p class="text-sm text-slate-500">Esta venda ainda não tem serviços para emitir voucher.</p>
    {/if}
  {/if}
</Card>
