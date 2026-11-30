// Tipos da tela de detalhes da venda (antes dentro do +page.svelte).

export type CadastroBasePayload = {
  produtos?: Array<{ id: string; nome?: string | null; cidade_id?: string | null }> | null;
  cidades?: Array<{ id: string; label?: string | null; nome?: string | null }> | null;
  tiposPacote?: Array<{ id?: string | null; nome?: string | null }> | null;
};

export type VendaReciboResumo = {
  id?: string | null;
  numero_recibo?: string | null;
  produto_id?: string | null;
  produto_resolvido_id?: string | null;
  numero_reserva?: string | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  valor_total?: number | string | null;
  tipo_pacote?: string | null;
  destino_cidade_id?: string | null;
  destino_cidade?: { nome?: string | null } | null;
  produto_resolvido?: { nome?: string | null } | null;
  tipo_produtos?: { nome?: string | null; tipo?: string | null } | null;
  produto?: { nome?: string | null } | null;
};

export type VendaPagamentoResumo = {
  valor_total?: number | string | null;
  forma_nome?: string | null;
  forma_pagamento?: { nome?: string | null } | null;
  operacao?: string | null;
  parcelas_qtd?: number | null;
  parcelas?: Array<unknown> | null;
  paga_comissao?: boolean | null;
};

export type VendaDetalhePayload = {
  status?: string | null;
  cancelada?: boolean | null;
  data_final?: string | null;
  data_embarque?: string | null;
  recibos?: VendaReciboResumo[] | null;
  pagamentos?: VendaPagamentoResumo[] | null;
  valor_total?: number | string | null;
  valor_taxas?: number | string | null;
  valor_total_pago?: number | string | null;
  destino_cidade?: { nome?: string | null } | null;
  destino?: { nome?: string | null } | null;
};

export type VendaClienteResumo = {
  nome?: string | null;
  email?: string | null;
  telefone?: string | null;
};

export type VendaVendedorResumo = {
  nome_completo?: string | null;
};

export type VendaDetalheView = VendaDetalhePayload & {
  codigo?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  data_lancamento?: string | null;
  data_venda?: string | null;
  vendedor_id?: string | null;
  vendedor?: VendaVendedorResumo | null;
  cliente?: VendaClienteResumo | null;
  cliente_email?: string | null;
  cliente_telefone?: string | null;
  valor_total_bruto?: number | string | null;
  valor_nao_comissionado?: number | string | null;
  conciliado?: boolean | null;
  notas?: string | null;
  observacoes?: string | null;
  _lite?: boolean | null;
};

export type RankingReciboRateio = {
  percentual_origem?: number | null;
  percentual_destino?: number | null;
  vendedor_destino_id?: string | null;
  vendedor_destino?: { nome_completo?: string | null } | null;
};

export type RankingReciboConcMeta = {
  valor_lancamentos: number;
  valor_descontos: number;
  valor_abatimentos: number;
  valor_nao_comissionavel: number;
};

export type RankingReciboSnapshot = {
  recibo_id: string;
  numero_recibo?: string | null;
  provisorio?: boolean | null;
  conciliacao_status?: string | null;
  tem_conciliacao?: boolean | null;
  valor_ranking_efetivo: number;
  venda_valor_total: number;
  conc_valor_ranking?: number | null;
  is_seguro_viagem?: boolean | null;
  ranking_produto_nome?: string | null;
  diverge?: boolean | null;
  divergencia_valor: number | null;
  diverge_taxas?: boolean | null;
  divergencia_taxas: number | null;
  rateio?: RankingReciboRateio | null;
  conc_meta?: RankingReciboConcMeta | null;
};

export type RankingTotaisSnapshot = {
  algum_provisorio?: boolean | null;
  algum_diverge?: boolean | null;
  valor_ranking_efetivo: number;
  divergencia_total: number;
  divergencia_taxas_total: number;
};

export type RankingRecibosPayload = {
  recibos?: RankingReciboSnapshot[] | null;
  totais?: RankingTotaisSnapshot | null;
};
