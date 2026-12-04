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
export type PasseiosIA = 'todas' | 'nenhuma' | 'sugerir';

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
  nenhuma: 'Não incluídos',
  sugerir: 'Sugerir'
};

/** Estadia numa cidade: check-in (data_inicio) e check-out (data_fim), AAAA-MM-DD. */
export type EstadiaIA = { cidade: string; data_inicio: string; data_fim: string };

/** Item já contratado no roteiro (abas Transporte, Passeios, Ingressos…). */
export type TipoItemIA =
  | 'aereo'
  | 'trem'
  | 'transporte'
  | 'carro'
  | 'ingresso'
  | 'passeio'
  | 'seguro'
  | 'traslado';

export const ITENS_IA: Record<TipoItemIA, string> = {
  aereo: 'Aéreo',
  trem: 'Trem',
  transporte: 'Transporte',
  carro: 'Carro',
  ingresso: 'Ingresso',
  passeio: 'Passeio',
  seguro: 'Seguro',
  traslado: 'Traslado'
};

/**
 * Só o que a IA precisa para citar o item no dia certo: nunca horário,
 * valor, localizador, companhia ou número de voo.
 */
export type ItemRoteiroIA = {
  tipo: TipoItemIA;
  /** Ex.: "GRU → LIS", "Oceanário de Lisboa", "Lisboa → Porto". */
  nome: string;
  /** AAAA-MM-DD (saída, retirada, data do ingresso…). */
  data?: string;
  /** AAAA-MM-DD (chegada do voo, devolução do carro, fim do passeio). */
  data_fim?: string;
  /** Cidade do item (retirada do carro, cidade do ingresso…). */
  cidade?: string;
  /** Cidade de devolução do carro. */
  destino?: string;
};

/** Objetivo da viagem: muda as regras que a IA segue para montar o dia a dia. */
export type EstiloRoteiroIA = 'geral' | 'fly_drive' | 'parques' | 'cultural' | 'praia' | 'natureza';

export const ESTILOS_IA: Record<EstiloRoteiroIA, { rotulo: string; resumo: string }> = {
  geral: { rotulo: 'Geral', resumo: 'Equilíbrio entre passeios, cultura e tempo livre.' },
  fly_drive: {
    rotulo: 'Fly & Drive',
    resumo: 'Aéreo + hotel + carro. Dia a dia como sugestão, com km, tempo e rota.'
  },
  parques: {
    rotulo: 'Parques temáticos',
    resumo: 'Um parque por dia, descanso entre parques e atrações imperdíveis.'
  },
  cultural: {
    rotulo: 'Cultural',
    resumo: 'Principais pontos turísticos, museus e monumentos de cada cidade.'
  },
  praia: {
    rotulo: 'Praia',
    resumo: 'Cidade base com bate-voltas às praias e passeios da região.'
  },
  natureza: {
    rotulo: 'Natureza',
    resumo: 'Parques nacionais, trilhas, mirantes, cachoeiras e trens panorâmicos.'
  }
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
  /**
   * Noites de cada cidade com datas (aba Hotéis ou "em X, período de … a …"
   * nas observações). Quando há, viram um plano dia a dia OBRIGATÓRIO.
   */
  estadias?: EstadiaIA[];
  /** Itens já salvos no roteiro que a IA deve citar no dia certo. */
  itens?: ItemRoteiroIA[];
  /** Objetivo da viagem (ausente = geral). */
  estilo?: EstiloRoteiroIA;
  /** Só no estilo parques: parques desejados, na ordem de preferência. */
  parques?: string[];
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
