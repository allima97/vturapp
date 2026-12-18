<script lang="ts">
  // Primeiro passo do Novo Voucher: qual tipo emitir. Mesmo visual da escolha do fornecedor.
  import type { ComponentType } from 'svelte';
  import { Button } from '$lib/components/ui';
  import { Compass, Globe, Hotel, Route, ShieldCheck, Ticket, TicketsPlane } from '$lib/icons';
  import {
    CONFIG_SERVICOS,
    isTipoServico,
    TIPOS_VOUCHER,
    type TipoVoucher
  } from '$lib/vouchers/servicos';

  export let tipo: TipoVoucher | null = null;
  export let escolher: (tipo: TipoVoucher) => void;

  const ICONES: Record<TipoVoucher, ComponentType> = {
    hotel: Hotel,
    circuito: Globe,
    passagem: TicketsPlane,
    trem: Route,
    passeio: Compass,
    ingresso: Ticket,
    seguro: ShieldCheck
  };

  const DESCRICOES: Record<'circuito' | 'passagem', { rotulo: string; descricao: string }> = {
    circuito: {
      rotulo: 'Circuito',
      descricao: 'Special Tours, Europamundo e Sato Tours'
    },
    passagem: {
      rotulo: 'Passagem Aérea',
      descricao: 'Comprovante de voo com trechos e bilhetes'
    }
  };

  const opcoes = TIPOS_VOUCHER.map((valor) => ({
    valor,
    icone: ICONES[valor],
    ...(isTipoServico(valor)
      ? { rotulo: CONFIG_SERVICOS[valor].rotulo, descricao: CONFIG_SERVICOS[valor].descricao }
      : DESCRICOES[valor])
  }));
</script>

<section class="border-clientes-100 mb-6 rounded-xl border bg-white p-5 shadow-xs">
  <div class="mb-4">
    <p class="text-clientes-600 text-sm font-medium">Primeiro passo</p>
    <h2 class="text-xl font-bold text-slate-900">Qual voucher você vai emitir?</h2>
    <p class="text-sm text-slate-500">
      Cada tipo tem o próprio formulário e o próprio modelo de comprovante.
    </p>
  </div>

  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {#each opcoes as opcao (opcao.valor)}
      <Button
        type="button"
        variant={tipo === opcao.valor ? 'primary' : 'outline'}
        size="lg"
        class_name={`min-h-[72px]! justify-start! rounded-xl! border-2! px-5! py-4! text-left! ${
          tipo === opcao.valor ? 'shadow-md!' : 'bg-white! hover:bg-slate-50!'
        }`}
        on:click={() => escolher(opcao.valor)}
      >
        <svelte:component this={opcao.icone} size={22} class="mr-3 shrink-0" />
        <span>
          <span class="block font-semibold">{opcao.rotulo}</span>
          <span class="block text-xs whitespace-normal opacity-75">{opcao.descricao}</span>
        </span>
      </Button>
    {/each}
  </div>
</section>
