import type { ConciliacaoBandRule, ConciliacaoTier } from '$lib/utils/conciliacao';

export type ParametrosSistema = {
  id?: string | null;
  company_id: string | null;
  owner_user_id?: string | null;
  owner_user_nome?: string | null;
  usar_taxas_na_meta: boolean;
  foco_valor: 'bruto' | 'liquido';
  modo_corporativo: boolean;
  politica_cancelamento: 'cancelar_venda' | 'estornar_recibos';
  foco_faturamento: 'bruto' | 'liquido';
  conciliacao_sobrepoe_vendas: boolean;
  conciliacao_regra_ativa: boolean;
  conciliacao_tipo: 'GERAL' | 'ESCALONAVEL';
  conciliacao_meta_nao_atingida: number | null;
  conciliacao_meta_atingida: number | null;
  conciliacao_super_meta: number | null;
  conciliacao_tiers: ConciliacaoTier[];
  conciliacao_faixas_loja: ConciliacaoBandRule[];
  mfa_obrigatorio: boolean;
  exportacao_pdf: boolean;
  exportacao_excel: boolean;
};
