<script lang="ts">
  // Aba "Parâmetros do Sistema" (extraída do +page.svelte). Estado, carga e
  // salvamento continuam na tela; o formulário edita `sysForm` por bind:.
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import MobileCardField from '$lib/components/ui/MobileCardField.svelte';
  import { FieldCheckbox, FieldInput, FieldSelect } from '$lib/components/ui';
  import { mobileCardActions } from '$lib/actions/mobileCardActions';
  import { Percent, Plus, RefreshCw, Save, Trash2 } from '$lib/icons';
  import type { ConciliacaoBandRule, ConciliacaoTier } from '$lib/utils/conciliacao';
  import type { ParametrosSistema } from './tipos';

  export let sysForm: ParametrosSistema;
  export let sysSaving: boolean;
  export let bloqueado: boolean;
  export let bloqueadoConciliacao: boolean;
  export let readOnly: boolean;
  export let ultimaAtualizacao: string | null;
  export let origemDados: 'default' | 'banco';
  export let ownerNome: string | null;
  export let bandasAtivas: number;
  export let formatDateTime: (value?: string | null) => string;
  export let parseNumberOrNull: (value: string) => number | null;
  export let updateTopLevel: <K extends keyof ParametrosSistema>(
    key: K,
    value: ParametrosSistema[K]
  ) => void;
  export let addTierSys: (faixa: 'PRE' | 'POS') => void;
  export let updateTierSys: (index: number, field: keyof ConciliacaoTier, value: string) => void;
  export let removeTierSys: (index: number) => void;
  export let addBand: () => void;
  export let updateBand: (index: number, changes: Partial<ConciliacaoBandRule>) => void;
  export let removeBand: (index: number) => void;
  export let addBandTier: (index: number, faixa: 'PRE' | 'POS') => void;
  export let updateBandTier: (
    index: number,
    tierIndex: number,
    field: keyof ConciliacaoTier,
    value: string
  ) => void;
  export let removeBandTier: (index: number, tierIndex: number) => void;
  export let loadSys: () => void | Promise<void>;
  export let saveSys: () => void | Promise<void>;
</script>

<div class="space-y-6">
  <Card color="financeiro" title="Resumo da configuração">
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Última atualização</p>
        <p class="mt-2 text-sm font-semibold text-slate-900">
          {formatDateTime(ultimaAtualizacao)}
        </p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Origem</p>
        <p class="mt-2 text-sm font-semibold text-slate-900">
          {origemDados === 'banco' ? 'Banco de dados' : 'Valores padrão'}
        </p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Última edição por</p>
        <p class="mt-2 text-sm font-semibold text-slate-900">{ownerNome || 'Sem registro'}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <!-- Não confundir com "conciliação prevalece sobre vendas", que é fixa e sempre ativa. -->
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">
          Comissão própria da conciliação
        </p>
        <p class="mt-2 text-sm font-semibold text-slate-900">
          {sysForm.conciliacao_regra_ativa
            ? sysForm.conciliacao_tipo === 'ESCALONAVEL'
              ? 'Escalonável'
              : 'Geral'
            : 'Não usada'}
        </p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">
          Faixas da conciliação
        </p>
        <p class="mt-2 text-sm font-semibold text-slate-900">
          {sysForm.conciliacao_regra_ativa && sysForm.conciliacao_tipo === 'ESCALONAVEL'
            ? bandasAtivas
            : '—'}
        </p>
      </div>
    </div>

    {#if readOnly}
      <div
        class="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
      >
        Seu perfil está em modo de consulta.
      </div>
    {/if}
    {#if origemDados === 'default'}
      <div
        class="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
      >
        Estes são os valores padrão: nada foi salvo ainda para esta empresa. Revise e clique em
        Salvar para confirmar suas configurações.
      </div>
    {/if}
  </Card>

  <div class="grid gap-6 xl:grid-cols-3">
    <Card color="financeiro" title="Metas e faturamento">
      <div class="space-y-4">
        <FieldCheckbox
          label="Meta considera taxas"
          helper="Inclui taxas no cálculo da meta geral e no resumo operacional da equipe."
          bind:checked={sysForm.usar_taxas_na_meta}
          disabled={bloqueado}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
        <FieldSelect
          id="foco-valores"
          label="Foco das metas"
          value={sysForm.foco_valor}
          options={[
            { value: 'bruto', label: 'Valor bruto' },
            { value: 'liquido', label: 'Valor líquido' }
          ]}
          disabled={bloqueado}
          class_name="w-full"
          on:change={(e) =>
            updateTopLevel(
              'foco_valor',
              (e.currentTarget as HTMLSelectElement).value === 'liquido' ? 'liquido' : 'bruto'
            )}
        />
        <FieldSelect
          id="foco-faturamento"
          label="Foco de faturamento"
          value={sysForm.foco_faturamento}
          options={[
            { value: 'bruto', label: 'Valor bruto' },
            { value: 'liquido', label: 'Valor líquido' }
          ]}
          disabled={bloqueado}
          class_name="w-full"
          on:change={(e) =>
            updateTopLevel(
              'foco_faturamento',
              (e.currentTarget as HTMLSelectElement).value === 'liquido' ? 'liquido' : 'bruto'
            )}
        />
      </div>
    </Card>

    <Card color="financeiro" title="Operação da empresa">
      <div class="space-y-4">
        <FieldCheckbox
          label="Modo corporativo"
          helper="Ativa controles multiempresa e comportamentos extras para estruturas corporativas."
          bind:checked={sysForm.modo_corporativo}
          disabled={bloqueado}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
        <FieldSelect
          id="politica-cancelamento"
          label="Política de cancelamento"
          value={sysForm.politica_cancelamento}
          options={[
            { value: 'cancelar_venda', label: 'Cancelar venda (exclui venda)' },
            { value: 'estornar_recibos', label: 'Estornar recibos (manter venda)' }
          ]}
          disabled={bloqueado}
          class_name="w-full"
          helper="Define o comportamento padrão do sistema ao cancelar uma venda."
          on:change={(e) =>
            updateTopLevel(
              'politica_cancelamento',
              (e.currentTarget as HTMLSelectElement).value === 'estornar_recibos'
                ? 'estornar_recibos'
                : 'cancelar_venda'
            )}
        />
      </div>
    </Card>

    <Card color="financeiro" title="Segurança e exportações">
      <div class="space-y-4">
        <FieldCheckbox
          label="Exigir verificação em duas etapas (2FA)"
          helper="Usuários sem autenticador configurado precisam regularizar o acesso antes de entrar nos módulos."
          bind:checked={sysForm.mfa_obrigatorio}
          disabled={bloqueado}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
        <FieldCheckbox
          label="Exportação em PDF"
          helper="Libera relatórios e documentos administrativos em PDF."
          bind:checked={sysForm.exportacao_pdf}
          disabled={bloqueado}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
        <FieldCheckbox
          label="Exportação em Excel"
          helper="Mantém exportação tabular ativa para relatórios, conciliação e operação administrativa."
          bind:checked={sysForm.exportacao_excel}
          disabled={bloqueado}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
      </div>
    </Card>
  </div>

  <Card color="financeiro" title="Conciliação e comissionamento">
    <div class="space-y-6">
      <div class="grid gap-4 xl:grid-cols-2">
        <!-- Regra fixa desde 30/11/2026: a conciliação sempre prevalece (não é mais configurável). -->
        <FieldCheckbox
          label="Conciliação como fonte principal"
          helper="Sempre ativo: a movimentação conciliada prevalece sobre a venda lançada manualmente."
          checked={true}
          disabled={true}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
        <FieldCheckbox
          label="Regra própria de comissão"
          helper="Coloca a regra de conciliação antes do template geral e das regras por produto."
          bind:checked={sysForm.conciliacao_regra_ativa}
          disabled={bloqueado}
          color="financeiro"
          class_name="rounded-xl border border-slate-200 bg-white px-4 py-4"
        />
      </div>

      <div class="grid gap-4 xl:grid-cols-4">
        <FieldSelect
          id="conciliacao-tipo"
          label="Tipo da regra"
          value={sysForm.conciliacao_tipo}
          options={[
            { value: 'GERAL', label: 'Geral (percentuais fixos)' },
            { value: 'ESCALONAVEL', label: 'Escalonável (faixas)' }
          ]}
          disabled={bloqueadoConciliacao}
          class_name="w-full"
          on:change={(e) =>
            updateTopLevel(
              'conciliacao_tipo',
              (e.currentTarget as HTMLSelectElement).value === 'ESCALONAVEL'
                ? 'ESCALONAVEL'
                : 'GERAL'
            )}
        />
        <FieldInput
          id="conciliacao-nao-batida"
          label="% Concil. meta não batida"
          type="number"
          step="0.01"
          value={sysForm.conciliacao_meta_nao_atingida == null
            ? ''
            : String(sysForm.conciliacao_meta_nao_atingida)}
          disabled={bloqueadoConciliacao}
          class_name="w-full"
          on:input={(e) =>
            updateTopLevel(
              'conciliacao_meta_nao_atingida',
              parseNumberOrNull((e.currentTarget as HTMLInputElement).value)
            )}
        />
        <FieldInput
          id="conciliacao-batida"
          label="% Concil. meta batida"
          type="number"
          step="0.01"
          value={sysForm.conciliacao_meta_atingida == null
            ? ''
            : String(sysForm.conciliacao_meta_atingida)}
          disabled={bloqueadoConciliacao}
          class_name="w-full"
          on:input={(e) =>
            updateTopLevel(
              'conciliacao_meta_atingida',
              parseNumberOrNull((e.currentTarget as HTMLInputElement).value)
            )}
        />
        <FieldInput
          id="conciliacao-super-meta"
          label="% Concil. super meta"
          type="number"
          step="0.01"
          value={sysForm.conciliacao_super_meta == null
            ? ''
            : String(sysForm.conciliacao_super_meta)}
          disabled={bloqueadoConciliacao}
          class_name="w-full"
          on:input={(e) =>
            updateTopLevel(
              'conciliacao_super_meta',
              parseNumberOrNull((e.currentTarget as HTMLInputElement).value)
            )}
        />
      </div>

      {#if sysForm.conciliacao_regra_ativa && sysForm.conciliacao_tipo === 'ESCALONAVEL'}
        <div class="rounded-vtur-xl border border-orange-200 bg-orange-50/40 p-4">
          <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div class="flex items-center gap-2">
                <Percent size={18} class="text-orange-600" />
                <h3 class="text-base font-semibold text-slate-900">
                  Faixas escalonáveis da conciliação
                </h3>
              </div>
              <p class="text-sm text-slate-500">
                Reaproveita a lógica do legado com faixas PRE e POS para incremento por meta e
                comissão.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                on:click={() => addTierSys('PRE')}
                disabled={bloqueado}>+ Faixa PRE</Button
              >
              <Button
                type="button"
                size="sm"
                variant="primary"
                color="financeiro"
                on:click={() => addTierSys('POS')}
                disabled={bloqueado}>+ Faixa POS</Button
              >
            </div>
          </div>
          {#if sysForm.conciliacao_tiers.length === 0}
            <div
              class="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500"
            >
              Nenhuma faixa escalonável cadastrada.
            </div>
          {:else}
            <div class="overflow-x-auto">
              <div class="vtur-table-shell overflow-hidden">
                <table
                  class="table-mobile-cards w-full min-w-full divide-y divide-slate-200 text-sm"
                >
                  <thead class="bg-white/80"
                    ><tr class="text-left text-slate-600"
                      ><th class="px-3 py-2 font-medium">Faixa</th><th class="px-3 py-2 font-medium"
                        >De (%)</th
                      ><th class="px-3 py-2 font-medium">Até (%)</th><th
                        class="px-3 py-2 font-medium">Inc. Meta (%)</th
                      ><th class="px-3 py-2 font-medium">Inc. Comissão (%)</th><th
                        class="px-3 py-2 text-right font-medium">Ações</th
                      ></tr
                    ></thead
                  >
                  <tbody class="divide-y divide-slate-200 bg-white">
                    {#each sysForm.conciliacao_tiers as tier, index}
                      <tr use:mobileCardActions={!bloqueado}>
                        <td data-label="Faixa" class="px-3 py-2"
                          ><MobileCardField value={tier.faixa}
                            ><FieldSelect
                              class_name="min-w-[110px]"
                              value={tier.faixa}
                              options={[
                                { value: 'PRE', label: 'PRE' },
                                { value: 'POS', label: 'POS' }
                              ]}
                              placeholder={null}
                              disabled={bloqueado}
                              on:change={(e) =>
                                updateTierSys(
                                  index,
                                  'faixa',
                                  (e.target as HTMLSelectElement).value
                                )}
                            /></MobileCardField
                          ></td
                        >
                        <td data-label="De (%)" class="px-3 py-2"
                          ><MobileCardField value={tier.de_pct}
                            ><FieldInput
                              type="number"
                              step="0.01"
                              value={tier.de_pct == null ? '' : String(tier.de_pct)}
                              class_name="min-w-[120px]"
                              disabled={bloqueado}
                              on:input={(e) =>
                                updateTierSys(
                                  index,
                                  'de_pct',
                                  (e.target as HTMLInputElement).value
                                )}
                            /></MobileCardField
                          ></td
                        >
                        <td data-label="Até (%)" class="px-3 py-2"
                          ><MobileCardField value={tier.ate_pct}
                            ><FieldInput
                              type="number"
                              step="0.01"
                              value={tier.ate_pct == null ? '' : String(tier.ate_pct)}
                              class_name="min-w-[120px]"
                              disabled={bloqueado}
                              on:input={(e) =>
                                updateTierSys(
                                  index,
                                  'ate_pct',
                                  (e.target as HTMLInputElement).value
                                )}
                            /></MobileCardField
                          ></td
                        >
                        <td data-label="Inc. Meta (%)" class="px-3 py-2"
                          ><MobileCardField value={tier.inc_pct_meta}
                            ><FieldInput
                              type="number"
                              step="0.01"
                              value={tier.inc_pct_meta == null ? '' : String(tier.inc_pct_meta)}
                              class_name="min-w-[140px]"
                              disabled={bloqueado}
                              on:input={(e) =>
                                updateTierSys(
                                  index,
                                  'inc_pct_meta',
                                  (e.target as HTMLInputElement).value
                                )}
                            /></MobileCardField
                          ></td
                        >
                        <td data-label="Inc. Comissão (%)" class="px-3 py-2"
                          ><MobileCardField value={tier.inc_pct_comissao}
                            ><FieldInput
                              type="number"
                              step="0.01"
                              value={tier.inc_pct_comissao == null
                                ? ''
                                : String(tier.inc_pct_comissao)}
                              class_name="min-w-[160px]"
                              disabled={bloqueado}
                              on:input={(e) =>
                                updateTierSys(
                                  index,
                                  'inc_pct_comissao',
                                  (e.target as HTMLInputElement).value
                                )}
                            /></MobileCardField
                          ></td
                        >
                        <td data-label="Ações" class="vtur-table-row-actions px-3 py-2 text-right"
                          ><Button
                            type="button"
                            size="sm"
                            variant="danger"
                            on:click={() => removeTierSys(index)}
                            disabled={bloqueado}><Trash2 size={14} class="mr-1" /> Remover</Button
                          ></td
                        >
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            </div>
          {/if}
        </div>
      {/if}

      <div class="rounded-vtur-xl border border-slate-200 bg-slate-50/60 p-4">
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 class="text-base font-semibold text-slate-900">
              Faixas de comissionamento da loja
            </h3>
            <p class="text-sm text-slate-500">
              Define como a regra de conciliação deve ser aplicada conforme a % de comissão da loja
              em cada recibo.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            color="financeiro"
            on:click={addBand}
            disabled={bloqueado}><Plus size={16} class="mr-2" />Nova faixa</Button
          >
        </div>
        <div class="space-y-4">
          {#each sysForm.conciliacao_faixas_loja as band, bandIndex}
            <div class="rounded-vtur-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div class="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p class="text-base font-semibold text-slate-900">
                    {band.nome || `Faixa ${bandIndex + 1}`}
                  </p>
                  <p class="text-sm text-slate-500">
                    Faixa da loja entre <span class="font-medium text-slate-700"
                      >{band.percentual_min == null
                        ? ' sem mínimo'
                        : ` ${band.percentual_min}%`}</span
                    >
                    e
                    <span class="font-medium text-slate-700"
                      >{band.percentual_max == null
                        ? ' sem máximo'
                        : ` ${band.percentual_max}%`}</span
                    >.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  on:click={() => removeBand(bandIndex)}
                  disabled={bloqueado || sysForm.conciliacao_faixas_loja.length <= 1}
                  ><Trash2 size={16} class="mr-1" />Excluir faixa</Button
                >
              </div>
              <div class="grid gap-4 xl:grid-cols-4">
                <FieldInput
                  id={`band-name-${bandIndex}`}
                  label="Nome da faixa"
                  value={band.nome}
                  class_name="w-full"
                  disabled={bloqueado}
                  on:input={(e) =>
                    updateBand(bandIndex, { nome: (e.target as HTMLInputElement).value })}
                />
                <FieldInput
                  id={`band-min-${bandIndex}`}
                  label="% mínimo"
                  type="number"
                  step="0.01"
                  value={band.percentual_min == null ? '' : String(band.percentual_min)}
                  class_name="w-full"
                  disabled={bloqueado}
                  on:input={(e) =>
                    updateBand(bandIndex, {
                      percentual_min: parseNumberOrNull((e.target as HTMLInputElement).value)
                    })}
                />
                <FieldInput
                  id={`band-max-${bandIndex}`}
                  label="% máximo"
                  type="number"
                  step="0.01"
                  value={band.percentual_max == null ? '' : String(band.percentual_max)}
                  class_name="w-full"
                  disabled={bloqueado}
                  on:input={(e) =>
                    updateBand(bandIndex, {
                      percentual_max: parseNumberOrNull((e.target as HTMLInputElement).value)
                    })}
                />
                <FieldSelect
                  id={`band-base-${bandIndex}`}
                  label="Base do pagamento"
                  value={band.tipo_calculo}
                  options={[
                    { value: 'CONCILIACAO', label: 'Regra da conciliação' },
                    { value: 'PRODUTO_DIFERENCIADO', label: 'Produto diferenciado' }
                  ]}
                  placeholder={null}
                  class_name="w-full"
                  disabled={bloqueadoConciliacao}
                  on:change={(e) =>
                    updateBand(bandIndex, {
                      tipo_calculo:
                        (e.target as HTMLSelectElement).value === 'PRODUTO_DIFERENCIADO'
                          ? 'PRODUTO_DIFERENCIADO'
                          : 'CONCILIACAO'
                    })}
                />
              </div>
              <div class="mt-4 rounded-xl border border-slate-200 p-4">
                <FieldCheckbox
                  checked={band.ativo}
                  label="Faixa ativa"
                  helper="Quando ativa, essa faixa entra no cálculo dos recibos conciliados."
                  color="financeiro"
                  disabled={bloqueadoConciliacao}
                  on:change={(e) =>
                    updateBand(bandIndex, { ativo: (e.target as HTMLInputElement).checked })}
                />
              </div>
              {#if band.tipo_calculo === 'CONCILIACAO'}
                <div class="mt-4 grid gap-4 xl:grid-cols-4">
                  <FieldSelect
                    id={`band-type-${bandIndex}`}
                    label="Tipo da regra"
                    value={band.tipo}
                    options={[
                      { value: 'GERAL', label: 'Geral (percentuais fixos)' },
                      { value: 'ESCALONAVEL', label: 'Escalonável (faixas)' }
                    ]}
                    placeholder={null}
                    class_name="w-full"
                    disabled={bloqueadoConciliacao || !band.ativo}
                    on:change={(e) =>
                      updateBand(bandIndex, {
                        tipo:
                          (e.target as HTMLSelectElement).value === 'ESCALONAVEL'
                            ? 'ESCALONAVEL'
                            : 'GERAL'
                      })}
                  />
                  <FieldInput
                    id={`band-nao-${bandIndex}`}
                    label="% Meta não batida"
                    type="number"
                    step="0.01"
                    value={band.meta_nao_atingida == null ? '' : String(band.meta_nao_atingida)}
                    class_name="w-full"
                    disabled={bloqueadoConciliacao || !band.ativo}
                    on:input={(e) =>
                      updateBand(bandIndex, {
                        meta_nao_atingida: parseNumberOrNull((e.target as HTMLInputElement).value)
                      })}
                  />
                  <FieldInput
                    id={`band-sim-${bandIndex}`}
                    label="% Meta batida"
                    type="number"
                    step="0.01"
                    value={band.meta_atingida == null ? '' : String(band.meta_atingida)}
                    class_name="w-full"
                    disabled={bloqueadoConciliacao || !band.ativo}
                    on:input={(e) =>
                      updateBand(bandIndex, {
                        meta_atingida: parseNumberOrNull((e.target as HTMLInputElement).value)
                      })}
                  />
                  <FieldInput
                    id={`band-super-${bandIndex}`}
                    label="% Super meta"
                    type="number"
                    step="0.01"
                    value={band.super_meta == null ? '' : String(band.super_meta)}
                    class_name="w-full"
                    disabled={bloqueadoConciliacao || !band.ativo}
                    on:input={(e) =>
                      updateBand(bandIndex, {
                        super_meta: parseNumberOrNull((e.target as HTMLInputElement).value)
                      })}
                  />
                </div>
                {#if band.tipo === 'ESCALONAVEL'}
                  <div class="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div
                      class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p class="font-medium text-slate-900">Faixas escalonáveis desta banda</p>
                        <p class="text-sm text-slate-500">
                          Monte o comportamento PRE/POS que será aplicado só para esta faixa da
                          loja.
                        </p>
                      </div>
                      <div class="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          on:click={() => addBandTier(bandIndex, 'PRE')}
                          disabled={bloqueadoConciliacao || !band.ativo}>+ Faixa PRE</Button
                        >
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          color="financeiro"
                          on:click={() => addBandTier(bandIndex, 'POS')}
                          disabled={bloqueadoConciliacao || !band.ativo}>+ Faixa POS</Button
                        >
                      </div>
                    </div>
                    {#if band.tiers.length === 0}
                      <div
                        class="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500"
                      >
                        Nenhuma faixa escalonável cadastrada para esta banda.
                      </div>
                    {:else}
                      <div class="overflow-x-auto">
                        <div class="vtur-table-shell overflow-hidden">
                          <table
                            class="table-mobile-cards w-full min-w-full divide-y divide-slate-200 text-sm"
                          >
                            <thead class="bg-white/80"
                              ><tr class="text-left text-slate-600"
                                ><th class="px-3 py-2 font-medium">Faixa</th><th
                                  class="px-3 py-2 font-medium">De (%)</th
                                ><th class="px-3 py-2 font-medium">Até (%)</th><th
                                  class="px-3 py-2 font-medium">Inc. Meta (%)</th
                                ><th class="px-3 py-2 font-medium">Inc. Comissão (%)</th><th
                                  class="px-3 py-2 text-right font-medium">Ações</th
                                ></tr
                              ></thead
                            >
                            <tbody class="divide-y divide-slate-200 bg-white">
                              {#each band.tiers as tier, tierIndex}
                                <tr use:mobileCardActions={!bloqueadoConciliacao && band.ativo}>
                                  <td data-label="Faixa" class="px-3 py-2"
                                    ><MobileCardField value={tier.faixa}
                                      ><FieldSelect
                                        class_name="min-w-[110px]"
                                        value={tier.faixa}
                                        options={[
                                          { value: 'PRE', label: 'PRE' },
                                          { value: 'POS', label: 'POS' }
                                        ]}
                                        placeholder={null}
                                        disabled={bloqueadoConciliacao || !band.ativo}
                                        on:change={(e) =>
                                          updateBandTier(
                                            bandIndex,
                                            tierIndex,
                                            'faixa',
                                            (e.target as HTMLSelectElement).value
                                          )}
                                      /></MobileCardField
                                    ></td
                                  >
                                  <td data-label="De (%)" class="px-3 py-2"
                                    ><MobileCardField value={tier.de_pct}
                                      ><FieldInput
                                        type="number"
                                        step="0.01"
                                        value={tier.de_pct == null ? '' : String(tier.de_pct)}
                                        class_name="min-w-[120px]"
                                        disabled={bloqueadoConciliacao || !band.ativo}
                                        on:input={(e) =>
                                          updateBandTier(
                                            bandIndex,
                                            tierIndex,
                                            'de_pct',
                                            (e.target as HTMLInputElement).value
                                          )}
                                      /></MobileCardField
                                    ></td
                                  >
                                  <td data-label="Até (%)" class="px-3 py-2"
                                    ><MobileCardField value={tier.ate_pct}
                                      ><FieldInput
                                        type="number"
                                        step="0.01"
                                        value={tier.ate_pct == null ? '' : String(tier.ate_pct)}
                                        class_name="min-w-[120px]"
                                        disabled={bloqueadoConciliacao || !band.ativo}
                                        on:input={(e) =>
                                          updateBandTier(
                                            bandIndex,
                                            tierIndex,
                                            'ate_pct',
                                            (e.target as HTMLInputElement).value
                                          )}
                                      /></MobileCardField
                                    ></td
                                  >
                                  <td data-label="Inc. Meta (%)" class="px-3 py-2"
                                    ><MobileCardField value={tier.inc_pct_meta}
                                      ><FieldInput
                                        type="number"
                                        step="0.01"
                                        value={tier.inc_pct_meta == null
                                          ? ''
                                          : String(tier.inc_pct_meta)}
                                        class_name="min-w-[140px]"
                                        disabled={bloqueadoConciliacao || !band.ativo}
                                        on:input={(e) =>
                                          updateBandTier(
                                            bandIndex,
                                            tierIndex,
                                            'inc_pct_meta',
                                            (e.target as HTMLInputElement).value
                                          )}
                                      /></MobileCardField
                                    ></td
                                  >
                                  <td data-label="Inc. Comissão (%)" class="px-3 py-2"
                                    ><MobileCardField value={tier.inc_pct_comissao}
                                      ><FieldInput
                                        type="number"
                                        step="0.01"
                                        value={tier.inc_pct_comissao == null
                                          ? ''
                                          : String(tier.inc_pct_comissao)}
                                        class_name="min-w-[160px]"
                                        disabled={bloqueadoConciliacao || !band.ativo}
                                        on:input={(e) =>
                                          updateBandTier(
                                            bandIndex,
                                            tierIndex,
                                            'inc_pct_comissao',
                                            (e.target as HTMLInputElement).value
                                          )}
                                      /></MobileCardField
                                    ></td
                                  >
                                  <td
                                    data-label="Ações"
                                    class="vtur-table-row-actions px-3 py-2 text-right"
                                    ><Button
                                      type="button"
                                      size="sm"
                                      variant="danger"
                                      on:click={() => removeBandTier(bandIndex, tierIndex)}
                                      disabled={bloqueadoConciliacao || !band.ativo}
                                      ><Trash2 size={14} class="mr-1" /> Remover</Button
                                    ></td
                                  >
                                </tr>
                              {/each}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    {/if}
                  </div>
                {/if}
              {:else}
                <div
                  class="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"
                >
                  Esta faixa usará as regras de produto diferenciado já cadastradas no sistema.
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    </div>
  </Card>

  <Card color="financeiro" title="Ações">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <p class="text-sm text-slate-600">
        Revise cada bloco antes de salvar para manter metas, segurança e conciliação consistentes
        para toda a empresa.
      </p>
      <div class="flex flex-wrap gap-3">
        <Button variant="secondary" on:click={loadSys} disabled={sysSaving}
          ><RefreshCw size={16} class="mr-2" />Recarregar</Button
        >
        <Button
          variant="primary"
          color="financeiro"
          on:click={saveSys}
          loading={sysSaving}
          disabled={bloqueado}><Save size={16} class="mr-2" />Salvar parâmetros</Button
        >
      </div>
    </div>
  </Card>
</div>
