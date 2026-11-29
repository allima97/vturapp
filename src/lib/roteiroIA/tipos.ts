/**
 * Geração de roteiro com IA — tipos compartilhados entre a tela e o servidor.
 *
 * A IA só preenche os MESMOS campos do formulário do roteiro (dias, opcionais,
 * inclusões). Nada de layout: os PDFs Padrão e Moderno continuam os atuais.
 */

// ── Opções estruturadas do formulário (todas opcionais) ─────────────────

export type TipoTrechoIA = 'aereo_ida' | 'aereo_volta' | 'voo_interno' | 'trem' | 'carro';
/** Deslocamento informado pelo consultor (para carro: retirada → devolução). */
export type TrechoIA = { tipo: TipoTrechoIA; de: string; para: string };

export type RegimeIA =
  | 'so_hospedagem'
  | 'cafe'
  | 'meia_pensao'
  | 'pensao_completa'
  | 'all_inclusive';
export type TrasladoIA = 'chegada_saida' | 'so_chegada' | 'so_saida' | 'sem';
export type PasseiosIA = 'todas' | 'nenhuma';

/** Serviço com abrangência: `cidades` vazio = em todas as cidades. */
export type ServicoIA<T extends string> = { tipo: T; cidades: string[] };

export const TRECHOS_IA: Record<TipoTrechoIA, { rotulo: string; de: string; para: string }> = {
  aereo_ida: { rotulo: 'Aéreo ida', de: 'Saída', para: 'Chegada' },
  aereo_volta: { rotulo: 'Aéreo volta', de: 'Saída', para: 'Chegada' },
  voo_interno: { rotulo: 'Voo interno', de: 'Saída', para: 'Chegada' },
  trem: { rotulo: 'Trem', de: 'Saída', para: 'Chegada' },
  carro: { rotulo: 'Carro', de: 'Retirada', para: 'Devolução' }
};

export const REGIMES_IA: Record<RegimeIA, string> = {
  so_hospedagem: 'Só hospedagem',
  cafe: 'Café da manhã',
  meia_pensao: 'Meia pensão',
  pensao_completa: 'Pensão completa',
  all_inclusive: 'All inclusive'
};

export const TRASLADOS_IA: Record<TrasladoIA, string> = {
  chegada_saida: 'Chegada e saída',
  so_chegada: 'Só chegada',
  so_saida: 'Só saída',
  sem: 'Sem traslados'
};

export const PASSEIOS_IA: Record<PasseiosIA, string> = {
  todas: 'Incluídos',
  nenhuma: 'Não incluídos'
};

/** Pedido do consultor (nenhum dado pessoal do cliente). */
export type PedidoRoteiroIA = {
  /** Cidade de onde a viagem sai (ex.: "São Paulo"). */
  origem: string;
  /** Destinos na ordem desejada (ex.: ["Roma", "Barcelona", "Madri"]). */
  destinos: string[];
  /** AAAA-MM-DD */
  data_inicio: string;
  /** AAAA-MM-DD */
  data_fim: string;
  adultos: number;
  criancas: number;
  /** Ex.: "Casal em lua de mel", "Família com crianças pequenas". */
  perfil: string;
  observacoes: string;
  /**
   * Gera de novo mesmo que já exista um roteiro guardado para um pedido
   * idêntico (sem isso, o servidor reaproveita o resultado sem chamar a IA).
   */
  nova_versao?: boolean;
  /** true (padrão) = seguir exatamente a ordem dos destinos. */
  ordem_fixa?: boolean;
  trechos?: TrechoIA[];
  regime?: ServicoIA<RegimeIA>;
  traslados?: ServicoIA<TrasladoIA>;
  passeios?: ServicoIA<PasseiosIA>;
};

export type DiaRoteiroIA = {
  cidade: string;
  cidade_id: string | null;
  cidade_pendente: boolean;
  cidade_modo_geografico?: boolean;
  /** AAAA-MM-DD */
  data: string;
  percurso: string;
  descricao: string;
};

export type OpcionalRoteiroIA = {
  cidade: string;
  cidade_id?: string;
  cidade_pendente?: boolean;
  cidade_modo_geografico?: boolean;
  passeios: { nome: string; descricao: string; data?: string }[];
};

/** Rascunho devolvido pelo servidor, já validado e limpo. */
export type RascunhoRoteiroIA = {
  nome: string;
  dias: DiaRoteiroIA[];
  opcionais: OpcionalRoteiroIA[];
  inclui_texto: string;
  nao_inclui_texto: string;
  /** O que ficou para o consultor conferir (cidades não encontradas etc.). */
  avisos: string[];
  /** Modelo que gerou, para referência. */
  modelo: string;
  /** true quando veio de uma geração anterior idêntica (sem custo de IA). */
  reaproveitado?: boolean;
};

/** Como o rascunho entra no formulário. */
export type ModoAplicacaoIA = 'substituir' | 'juntar';

export const ROTEIRO_IA_MAX_DIAS = 45;
export const ROTEIRO_IA_MAX_DESTINOS = 12;
