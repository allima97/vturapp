// Tipos do formulário de venda nova (antes inferidos dentro do +page.svelte).
import type { createPagamento } from '$lib/features/vendas/form';
import type { criarEstadoCidadeGeografica } from '$lib/features/vendas/cidadeGeograficaEstado';

export type Option = {
  id: string;
  nome?: string | null;
  pais_nome?: string | null;
  estado?: string | null;
  uf?: string | null;
  sigla?: string | null;
  subdivisao_nome?: string | null;
  subdivisao?: { nome?: string | null; sigla?: string | null } | null;
  label?: string | null;
  grau_importancia?: number | null;
  tipo?: string | null;
  tipo_produto?: string | null;
  cidade_id?: string | null;
  todas_as_cidades?: boolean | null;
  destino?: string | null;
  paga_comissao?: boolean | null;
  permite_desconto?: boolean | null;
  desconto_padrao_pct?: number | null;
  ativo?: boolean | null;
  nome_completo?: string | null;
  company_id?: string | null;
};

export type Cliente = {
  id: string;
  nome: string;
  cpf?: string | null;
  telefone?: string | null;
  email?: string | null;
  whatsapp?: string | null;
};

export type VendaForm = {
  vendedor_id: string;
  cliente_id: string;
  destino_id: string;
  destino_cidade_id: string;
  data_lancamento: string;
  data_venda: string;
  data_embarque: string;
  data_final: string;
  desconto_comercial_aplicado: boolean;
  desconto_comercial_valor: string;
  valor_total: string;
  valor_total_bruto: string;
  valor_total_pago: string;
  valor_taxas: string;
  valor_nao_comissionado: string;
  status: string;
  cancelada: boolean;
  notas: string;
};

export type ReciboForm = {
  principal: boolean;
  estadoCidade: ReturnType<typeof criarEstadoCidadeGeografica>;
  usar_cidade_padrao: boolean;
  destino_cidade_id: string;
  tipo_produto_id: string;
  produto_id: string;
  produto_resolvido_id: string;
  numero_recibo: string;
  numero_reserva: string;
  tipo_pacote: string;
  valor_total: string;
  valor_taxas: string;
  valor_du: string;
  valor_rav: string;
  data_inicio: string;
  data_fim: string;
  contrato_url: string;
  contrato_path: string;
  vale_viagem_compacto: boolean;
};

export type PagamentoForm = ReturnType<typeof createPagamento>;
