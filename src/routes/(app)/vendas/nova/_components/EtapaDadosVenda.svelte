<script lang="ts">
  // Etapa 1 do cadastro de venda (extraída do +page.svelte).
  import { FieldInput, FieldSelect, FormPanel } from '$lib/components/ui';
  import CidadeAutocomplete from '$lib/components/vendas/CidadeAutocomplete.svelte';
  import CidadeGeograficaAutocomplete from '$lib/components/vendas/CidadeGeograficaAutocomplete.svelte';
  import ClienteAutocomplete from '$lib/components/vendas/ClienteAutocomplete.svelte';
  import { vendasGeograficasAtivas } from '$lib/config/destinosGeograficos';
  import type { criarEstadoCidadeGeografica } from '$lib/features/vendas/cidadeGeograficaEstado';
  import type { Cliente, Option, PagamentoForm, ReciboForm, VendaForm } from './tipos';

  export let venda: VendaForm;
  export let empresaId: string;
  export let errors: Record<string, string>;
  export let cidades: Option[];
  export let clientes: Cliente[];
  export let empresas: Option[];
  export let vendedoresEmpresa: Option[];
  export let estadoCidadeVenda: ReturnType<typeof criarEstadoCidadeGeografica>;
  export let clienteSelecionado: Cliente | null;
  export let canAssignVendedor: boolean;
  export let canSelectEmpresa: boolean;
  export let handleEmpresaChange: () => void | Promise<void>;
  export let mergeCidades: (items: Option[]) => void;
  export let mergeClientes: (items: Cliente[]) => void;
</script>

<FormPanel
  title="Dados da venda"
  description="Preencha as informações básicas da venda"
  class_name="border-green-200"
>
  <div slot="header-actions"></div>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
    {#if canSelectEmpresa}
      <div>
        <FieldSelect
          label="Empresa *"
          bind:value={empresaId}
          options={[
            { value: '', label: 'Selecione uma opção' },
            ...empresas.map((empresa) => ({
              value: empresa.id,
              label: empresa.nome || empresa.label || 'Empresa'
            }))
          ]}
          class_name="w-full"
          error={errors.empresa_id}
          on:change={handleEmpresaChange}
        />
      </div>
    {/if}

    {#if canAssignVendedor}
      <div>
        <FieldSelect
          label="Vendedor *"
          ajuda="Quem recebe a venda no ranking, nas metas e na comissão."
          bind:value={venda.vendedor_id}
          options={[
            { value: '', label: 'Selecione uma opção' },
            ...vendedoresEmpresa.map((vendedorEquipe) => ({
              value: vendedorEquipe.id,
              label: vendedorEquipe.nome_completo || 'Vendedor'
            }))
          ]}
          class_name="w-full"
          error={errors.vendedor_id}
        />
      </div>
    {/if}

    <div class="md:col-span-2">
      <ClienteAutocomplete
        id="venda-nova-cliente"
        label="Cliente"
        required={true}
        bind:value={venda.cliente_id}
        clients={clientes}
        error={errors.cliente_id}
        on:loaded={(event) => mergeClientes(event.detail)}
      />
      {#if clienteSelecionado}
        <p class="mt-1 text-xs text-slate-500">
          {clienteSelecionado.email ||
            clienteSelecionado.whatsapp ||
            clienteSelecionado.telefone ||
            'Cliente selecionado'}
        </p>
      {/if}
      {#if errors.cliente_id}<p role="alert" class="mt-1 text-xs text-red-600">
          {errors.cliente_id}
        </p>{/if}
    </div>

    <div>
      {#if vendasGeograficasAtivas}
        <CidadeGeograficaAutocomplete
          id="venda-nova-cidade"
          label="Cidade padrão da venda"
          bind:value={venda.destino_cidade_id}
          cities={cidades}
          estado={estadoCidadeVenda}
          error={errors.destino_cidade_id}
          on:loaded={(event) => mergeCidades(event.detail)}
        />
      {:else}
        <CidadeAutocomplete
          id="venda-nova-cidade"
          label="Cidade padrão da venda"
          placeholder="Digite a cidade (ex.: Orlando)"
          bind:value={venda.destino_cidade_id}
          cities={cidades}
          error={errors.destino_cidade_id}
          on:loaded={(event) => mergeCidades(event.detail)}
        />
      {/if}
      <p class="mt-1 text-xs text-slate-500">
        Use esta cidade em todos os recibos por padrão. Você pode trocar em recibos específicos na
        etapa seguinte.
      </p>
    </div>

    <div>
      <FieldInput
        id="venda-nova-data-lancamento"
        label="Lançada em"
        ajuda="Dia em que a venda está sendo registrada no sistema. Não pode ser uma data futura."
        type="date"
        bind:value={venda.data_lancamento}
        class_name="w-full"
      />
    </div>
    <div>
      <FieldInput
        id="venda-nova-data-venda"
        label="Data da venda"
        ajuda="Dia em que o cliente fechou a compra. Não pode ser futura nem posterior à data de lançamento."
        type="date"
        bind:value={venda.data_venda}
        class_name="w-full"
        error={errors.data_venda}
        required
      />
    </div>
    <div>
      <FieldInput
        id="venda-nova-data-embarque"
        label="Data de embarque"
        ajuda="Início da viagem. Define o status da venda (Confirmada, Em viagem, Concluída) e aparece em Viagens e no Follow-up."
        type="date"
        bind:value={venda.data_embarque}
        class_name="w-full"
        error={errors.data_embarque}
        required
      />
    </div>
    <div>
      <FieldInput
        id="venda-nova-data-final"
        label="Data final"
        ajuda="Último dia da viagem. Depois dela a venda passa para Concluída. Não pode ser antes do embarque."
        type="date"
        bind:value={venda.data_final}
        min={venda.data_embarque || null}
        class_name="w-full"
        error={errors.data_final}
        required
      />
    </div>
  </div>
</FormPanel>
