// ─── Types ─────────────────────────────────────────────────────────────────
import type { QuoteFlightSegment } from '$lib/quote/flights';

export type RotPasseioDetalhes = {
  categoria?: string;
  adultos_valor?: number;
  criancas_valor?: number;
  infant?: number | null;
  infant_valor?: number;
  senior?: number | null;
  senior_valor?: number;
  quantidade?: number | null;
  cambio?: string;
  locadora?: string;
  cidade_devolucao?: string;
  hora_retirada?: string;
  hora_devolucao?: string;
  loja_retirada?: string;
  loja_devolucao?: string;
  assentos?: string;
  portas?: string;
  malas?: string;
  combustivel?: string;
  incluidos: string[];
  segmentos: QuoteFlightSegment[];
};

export type RotDia = {
  id?: string;
  ordem: number;
  cidade: string;
  cidade_id?: string | null;
  cidade_pendente?: boolean;
  cidade_modo_geografico?: boolean;
  percurso: string;
  data: string;
  descricao: string;
};

export type RotHotel = {
  id?: string;
  ordem: number;
  cidade: string;
  cidade_id?: string | null;
  cidade_pendente?: boolean;
  cidade_modo_geografico?: boolean;
  hotel: string;
  endereco: string;
  data_inicio: string;
  data_fim: string;
  noites: number | null;
  qtd_apto: number | null;
  apto: string;
  categoria: string;
  regime: string;
  tipo_tarifa: string;
  qtd_adultos: number | null;
  qtd_criancas: number | null;
  valor_original: number | null;
  valor_final: number | null;
};

export type RotPasseio = {
  id?: string;
  ordem: number;
  cidade: string;
  cidade_id?: string | null;
  cidade_pendente?: boolean;
  cidade_modo_geografico?: boolean;
  passeio: string;
  fornecedor: string;
  data_inicio: string;
  data_fim: string;
  tipo: string;
  ingressos: string;
  qtd_adultos: number | null;
  qtd_criancas: number | null;
  valor_original: number | null;
  valor_final: number | null;
  detalhes?: RotPasseioDetalhes | null;
};

export type RotTransporte = {
  id?: string;
  ordem: number;
  tipo: string;
  fornecedor: string;
  descricao: string;
  data_inicio: string;
  data_fim: string;
  categoria: string;
  observacao: string;
  trecho: string;
  cia_aerea: string;
  data_voo: string;
  classe_reserva: string;
  hora_saida: string;
  aeroporto_saida: string;
  duracao_voo: string;
  tipo_voo: string;
  hora_chegada: string;
  aeroporto_chegada: string;
  tarifa_nome: string;
  reembolso_tipo: string;
  qtd_adultos: number | null;
  qtd_criancas: number | null;
  valor_total: number | null;
  taxas: number | null;
};

export type RotInvestimento = {
  id?: string;
  ordem: number;
  tipo: string;
  valor_por_pessoa: number | null;
  qtd_apto: number | null;
  valor_por_apto: number | null;
};

export type RotPagamento = {
  id?: string;
  ordem: number;
  servico: string;
  forma_pagamento: string;
  valor_total_com_taxas: number | null;
  taxas: number | null;
  /** Subtítulo da modalidade (ex.: "Quitação integral no ato da reserva"). */
  forma_detalhe?: string;
  /** Título da condição comercial (ex.: "Entrada + saldo parcelado sem juros"). */
  condicao?: string;
  /** Descrição da condição comercial. */
  condicao_detalhe?: string;
  /** 2ª linha do valor (ex.: "ou R$ 10.000,00"); vazio = valor por pax automático. */
  valor_detalhe?: string;
};

export interface DiaBuscaResult {
  percurso?: string | null;
  cidade?: string | null;
  cidade_id?: string | null;
  data?: string | null;
  descricao?: string | null;
}

// ─── Factory functions ─────────────────────────────────────────────────────
export function newDia(ordem: number): RotDia {
  return { ordem, cidade: '', percurso: '', data: '', descricao: '' };
}
/** Tipos de apartamento oferecidos no campo "Apto (tipo)" da aba Hotéis. */
export const HOTEL_APTO_OPTIONS = [
  'Individual',
  'Duplo',
  'Triplo',
  'Quádruplo',
  'Quíntuplo',
  'Sêxtuplo',
  '01 Quarto c/ 01 Banheiro',
  '02 Quartos c/ 01 Banheiro',
  '02 Quartos c/ 02 Banheiros'
];

/** Opções do select de apto; um valor antigo fora da lista continua aparecendo. */
export function opcoesApto(atual: string | null | undefined) {
  const valor = (atual || '').trim();
  const lista = HOTEL_APTO_OPTIONS.some((o) => o.toLowerCase() === valor.toLowerCase())
    ? HOTEL_APTO_OPTIONS
    : valor
      ? [...HOTEL_APTO_OPTIONS, valor]
      : HOTEL_APTO_OPTIONS;
  return lista.map((o) => ({ value: o, label: o }));
}

export function newHotel(ordem: number): RotHotel {
  return {
    ordem,
    cidade: '',
    hotel: '',
    endereco: '',
    data_inicio: '',
    data_fim: '',
    noites: null,
    qtd_apto: null,
    apto: '',
    categoria: '',
    regime: '',
    tipo_tarifa: '',
    qtd_adultos: null,
    qtd_criancas: null,
    valor_original: null,
    valor_final: null
  };
}
export function newPasseio(ordem: number, tipo = 'Passeio'): RotPasseio {
  return {
    ordem,
    cidade: '',
    passeio: '',
    fornecedor: '',
    data_inicio: '',
    data_fim: '',
    tipo,
    ingressos: 'Não incluído',
    qtd_adultos: null,
    qtd_criancas: null,
    valor_original: null,
    valor_final: null
  };
}
export function newTransporte(ordem: number): RotTransporte {
  return {
    ordem,
    tipo: 'Aéreo',
    fornecedor: '',
    descricao: '',
    data_inicio: '',
    data_fim: '',
    categoria: '',
    observacao: '',
    trecho: '',
    cia_aerea: '',
    data_voo: '',
    classe_reserva: '',
    hora_saida: '',
    aeroporto_saida: '',
    duracao_voo: '',
    tipo_voo: 'Internacional',
    hora_chegada: '',
    aeroporto_chegada: '',
    tarifa_nome: '',
    reembolso_tipo: '',
    qtd_adultos: null,
    qtd_criancas: null,
    valor_total: null,
    taxas: null
  };
}
export function newInvestimento(ordem: number): RotInvestimento {
  return { ordem, tipo: '', valor_por_pessoa: null, qtd_apto: null, valor_por_apto: null };
}
export function newPagamento(ordem: number): RotPagamento {
  return { ordem, servico: '', forma_pagamento: '', valor_total_com_taxas: null, taxas: null };
}

// ─── List operations ───────────────────────────────────────────────────────
export function reorder<T extends { ordem: number }>(arr: T[]): T[] {
  return arr.map((item, i) => ({ ...item, ordem: i }));
}

export function addItem<T extends { ordem: number }>(
  list: T[],
  newFn: (o: number) => T,
  afterIndex: number = list.length - 1
): T[] {
  const next = [...list];
  next.splice(afterIndex + 1, 0, newFn(afterIndex + 1));
  return reorder(next);
}

export function removeItem<T extends { ordem: number }>(list: T[], index: number): T[] {
  return reorder(list.filter((_, i) => i !== index));
}

export function moveUp<T extends { ordem: number }>(list: T[], index: number): T[] {
  if (index === 0) return list;
  const next = [...list];
  [next[index - 1], next[index]] = [next[index], next[index - 1]];
  return reorder(next);
}

export function moveDown<T extends { ordem: number }>(list: T[], index: number): T[] {
  if (index === list.length - 1) return list;
  const next = [...list];
  [next[index], next[index + 1]] = [next[index + 1], next[index]];
  return reorder(next);
}

export function updateItem<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...patch } : item));
}
