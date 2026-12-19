// Vouchers de serviço (Hotel, Trem, Passeios, Ingressos e Seguro Viagem).
// Ficam na mesma tabela dos vouchers de circuito: `provider` guarda o tipo e
// `extra_data.servico` guarda os dados do formulário. A configuração abaixo é a
// única fonte dos campos: o formulário e o comprovante (PDF) são montados a partir dela.

export const TIPOS_SERVICO = ['hotel', 'trem', 'passeio', 'ingresso', 'seguro'] as const;
export type TipoServico = (typeof TIPOS_SERVICO)[number];

/** Tipos que aparecem no menu Voucher, na ordem de exibição. */
export const TIPOS_VOUCHER = [
  'hotel',
  'circuito',
  'passagem',
  'trem',
  'passeio',
  'ingresso',
  'seguro'
] as const;
export type TipoVoucher = (typeof TIPOS_VOUCHER)[number];

export type CampoServico = {
  chave: string;
  rotulo: string;
  /** `opcoes`: várias escolhas entre as sugestões (guardadas separadas por vírgula). */
  tipo?:
    | 'text'
    | 'date'
    | 'time'
    | 'datetime-local'
    | 'number'
    | 'tel'
    | 'email'
    | 'textarea'
    | 'cidade'
    | 'opcoes';
  obrigatorio?: boolean;
  /** Ocupa a linha inteira no formulário e no comprovante. */
  cheia?: boolean;
  sugestoes?: string[];
  placeholder?: string;
  ajuda?: string;
  padrao?: string;
};

export type Registro = Record<string, string>;

export type ServicoDados = {
  campos: Registro;
  itens: Registro[];
  passageiros: Registro[];
  observacoes: string;
};

/** Origem → destino destacado no comprovante (trem e hotel). */
export type Trajeto = {
  origem: { codigo: string; nome: string; quando: string };
  destino: { codigo: string; nome: string; quando: string };
  centro: string;
  centroIcone: string;
};

export type SecaoComprovante = 'dados' | 'listas' | 'itens' | 'passageiros';

export const SECOES_PADRAO: SecaoComprovante[] = ['dados', 'listas', 'itens', 'passageiros'];

export type ConfigServico = {
  tipo: TipoServico;
  rotulo: string;
  descricao: string;
  tituloDocumento: string;
  /** Campo exibido como marca no topo do comprovante (hotel, companhia, seguradora...). */
  campoMarca: string;
  /** Campos mostrados logo abaixo da marca, no cabeçalho (ex.: endereço, telefone e e-mail). */
  contatoMarca?: string[];
  /** Classe do selo na lista. */
  selo: string;
  campos: CampoServico[];
  item: {
    singular: string;
    plural: string;
    secao: string;
    campos: CampoServico[];
    titulo: (item: Registro, indice: number, todos: Registro[]) => string;
    trajeto?: (item: Registro) => Trajeto | null;
  };
  passageiros: { secao: string; singular: string; campos: CampoServico[] };
  /** Destaque logo abaixo do quadro da reserva (ex.: check-in → check-out). */
  destaque?: (dados: ServicoDados) => Trajeto | null;
  /** Campos gerais que já aparecem no cabeçalho/destaque e não se repetem nos dados. */
  ocultarNosDados?: string[];
  /** Quando informado, só estes campos aparecem no quadro de dados, nesta ordem. */
  ordemDados?: string[];
  /** Observações para o cliente dentro do quadro de dados (e não nas informações importantes). */
  observacoesNosDados?: boolean;
  /** Ordem das seções do comprovante depois do quadro da reserva e do destaque. */
  secoes?: SecaoComprovante[];
  tituloDados: string;
  avisos: (dados: ServicoDados) => string[];
  periodo: (dados: ServicoDados) => { inicio: string; fim: string };
  nome: (dados: ServicoDados) => string;
  resumo: (dados: ServicoDados) => string;
};

const LOCALIZADOR: CampoServico = {
  chave: 'localizador',
  rotulo: 'Código da reserva',
  obrigatorio: true
};

const PASSAGEIRO_PADRAO: CampoServico[] = [
  { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
  { chave: 'documento', rotulo: 'Documento (passaporte ou RG)' },
  { chave: 'nascimento', rotulo: 'Data de nascimento', tipo: 'date' }
];

const STATUS_SUGESTOES = ['Confirmado', 'Pendente', 'Sob consulta'];

const EMISSAO: CampoServico = { chave: 'emissao', rotulo: 'Data de emissão', tipo: 'date' };

// Quem confirmou a reserva (broker/operadora) e o número que ele deu.
// Muitas vezes o hotel ou serviço é confirmado por um fornecedor diferente de quem presta o serviço.
const FORNECEDOR: CampoServico = {
  chave: 'fornecedor',
  rotulo: 'Fornecedor',
  sugestoes: [
    'Hotelbeds',
    'WebBeds',
    'Expedia TAAP',
    'Omnibees',
    'Trend Operadora',
    'Flytour',
    'CVC'
  ],
  ajuda: 'Quem confirmou a reserva, quando não foi direto com o prestador.'
};

const CONFIRMACAO_FORNECEDOR: CampoServico = {
  chave: 'confirmacao_fornecedor',
  rotulo: 'Nº de confirmação'
};

const CONTATO_24H: CampoServico = {
  chave: 'contato_24h',
  rotulo: 'Contato de emergência 24h',
  tipo: 'tel',
  ajuda: 'Telefone atendido a qualquer hora (agência ou operadora).'
};

function txt(value: unknown) {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function dataDe(value: string) {
  return /^(\d{4}-\d{2}-\d{2})/.exec(value || '')?.[1] || '';
}

function horaDe(value: string) {
  return /T(\d{2}:\d{2})/.exec(value || '')?.[1] || '';
}

function limites(datas: string[]) {
  const validas = datas.map(dataDe).filter(Boolean).sort();
  return { inicio: validas[0] || '', fim: validas[validas.length - 1] || '' };
}

function comMais(primeiro: string, total: number) {
  if (!primeiro) return '';
  return total > 1 ? `${primeiro} +${total - 1}` : primeiro;
}

function unicos(valores: string[]) {
  return [...new Set(valores.map(txt).filter(Boolean))];
}

/** Diferença em noites entre duas datas ISO (yyyy-mm-dd). */
export function noitesEntre(inicio: string, fim: string) {
  const a = dataDe(inicio);
  const b = dataDe(fim);
  if (!a || !b) return null;
  const dias = Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
  return Number.isFinite(dias) && dias > 0 ? dias : null;
}

export function formatarDataCurta(value: string) {
  const d = dataDe(value);
  if (!d) return '';
  const [ano, mes, dia] = d.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataHora(value: string) {
  return [formatarDataCurta(value), horaDe(value)].filter(Boolean).join(' • ');
}

/** Colunas da grade para os campos ficarem distribuídos por igual (até 5 numa linha; 6 = 3 × 2). */
export function colunasGrade(quantidade: number) {
  if (quantidade <= 5) return Math.max(quantidade, 1);
  if (quantidade % 3 === 0) return 3;
  if (quantidade % 4 === 0) return 4;
  return quantidade % 3 >= quantidade % 4 ? 3 : 4;
}

/** Escolhas de um campo `opcoes`. */
export function listaOpcoes(valor: string | undefined) {
  return String(valor || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Título de um item sem o "QUARTO 1 — " do começo (o número já aparece ao lado). */
export function detalheDoTitulo(titulo: string) {
  return titulo.replace(/^[A-ZÀ-Ú]+ \d+(?: — )?/, '');
}

/** Valor de um campo pronto para leitura (datas no formato brasileiro). */
export function valorExibicao(campo: CampoServico, valor: string | undefined) {
  const v = txt(valor);
  if (!v) return '';
  if (campo.tipo === 'date') return formatarDataCurta(v) || v;
  if (campo.tipo === 'datetime-local') return formatarDataHora(v) || v;
  if (campo.tipo === 'opcoes') return listaOpcoes(v).join(', ');
  return v;
}

export const CONFIG_SERVICOS: Record<TipoServico, ConfigServico> = {
  hotel: {
    tipo: 'hotel',
    rotulo: 'Hotel',
    descricao: 'Hospedagem com check-in, check-out e quartos',
    tituloDocumento: 'VOUCHER DE HOSPEDAGEM',
    campoMarca: 'hotel',
    contatoMarca: ['endereco', 'cidade', 'telefone', 'email'],
    selo: 'bg-sky-100 text-sky-700',
    tituloDados: 'DADOS DA CONFIRMAÇÃO',
    secoes: ['passageiros', 'itens', 'dados', 'listas'],
    ordemDados: [
      'pago',
      'fornecedor',
      'confirmacao_fornecedor',
      'status',
      'emissao',
      'cancelamento'
    ],
    observacoesNosDados: true,
    campos: [
      { chave: 'hotel', rotulo: 'Nome do hotel', obrigatorio: true },
      { chave: 'cidade', rotulo: 'Cidade', tipo: 'cidade' },
      { chave: 'endereco', rotulo: 'Endereço', cheia: true },
      { chave: 'telefone', rotulo: 'Telefone do hotel', tipo: 'tel' },
      { chave: 'email', rotulo: 'E-mail do hotel', tipo: 'email' },
      {
        chave: 'comodidades',
        rotulo: 'Comodidades do hotel',
        tipo: 'opcoes',
        cheia: true,
        sugestoes: [
          'Wi-Fi grátis',
          'Café da manhã',
          'Estacionamento',
          'Estacionamento pago',
          'Piscina',
          'Academia',
          'Spa',
          'Restaurante',
          'Bar',
          'Ar-condicionado',
          'Recepção 24h',
          'Serviço de quarto',
          'Traslado aeroporto',
          'Lavanderia',
          'Aceita pets',
          'Acessibilidade',
          'Cofre',
          'Frigobar',
          'Business center'
        ]
      },
      { chave: 'check_in', rotulo: 'Check-in', tipo: 'date', obrigatorio: true },
      { chave: 'hora_check_in', rotulo: 'Horário do check-in', tipo: 'time', padrao: '14:00' },
      { chave: 'check_out', rotulo: 'Check-out', tipo: 'date', obrigatorio: true },
      { chave: 'hora_check_out', rotulo: 'Horário do check-out', tipo: 'time', padrao: '12:00' },
      { ...LOCALIZADOR, rotulo: 'Nº de confirmação do hotel' },
      FORNECEDOR,
      CONFIRMACAO_FORNECEDOR,
      { chave: 'status', rotulo: 'Status da reserva', sugestoes: STATUS_SUGESTOES },
      EMISSAO,
      CONTATO_24H,
      {
        chave: 'pago',
        rotulo: 'Pago por',
        placeholder: 'Ex.: Diárias e café da manhã'
      },
      { chave: 'cancelamento', rotulo: 'Política de cancelamento', tipo: 'textarea', cheia: true }
    ],
    item: {
      singular: 'Quarto',
      plural: 'Quartos',
      secao: 'ACOMODAÇÃO',
      campos: [
        {
          chave: 'categoria',
          rotulo: 'Categoria do quarto',
          sugestoes: [
            'Standard',
            'Classic Room',
            'Superior',
            'Deluxe',
            'Executivo',
            'Premium',
            'Família',
            'Suíte Júnior',
            'Suíte'
          ]
        },
        {
          chave: 'tipo_quarto',
          rotulo: 'Tipo de quarto',
          obrigatorio: true,
          sugestoes: ['Single', 'Duplo', 'Casal', 'Twin', 'Triplo', 'Quádruplo']
        },
        {
          chave: 'regime',
          rotulo: 'Regime de alimentação',
          sugestoes: [
            'Somente hospedagem',
            'Café da manhã',
            'Meia pensão',
            'Pensão completa',
            'All inclusive'
          ]
        },
        {
          chave: 'ocupacao',
          rotulo: 'Ocupação',
          placeholder: 'Ex.: 2 adultos + 1 criança (8 anos)'
        },
        {
          chave: 'cama',
          rotulo: 'Tipo de cama',
          sugestoes: ['Casal', 'Duas de solteiro', 'Queen', 'King'],
          ajuda: 'Pedido ao hotel, sujeito a disponibilidade.'
        },
        { chave: 'confirmacao', rotulo: 'Nº de confirmação do quarto' },
        {
          chave: 'a_pagar_moeda',
          rotulo: 'Moeda do valor a pagar',
          sugestoes: [
            'BRL (R$)',
            'USD (US$)',
            'EUR (€)',
            'GBP (£)',
            'CHF (CHF)',
            'ARS (AR$)',
            'CLP (CLP$)',
            'UYU ($U)',
            'MXN (MX$)',
            'CAD (CA$)',
            'AUD (A$)',
            'JPY (¥)'
          ],
          ajuda: 'Os valores a pagar são aproximados e podem variar conforme o câmbio.'
        },
        {
          chave: 'a_pagar',
          rotulo: 'A pagar pelo hóspede',
          placeholder: 'Ex.: Taxa de turismo 25,00; caução 100,00'
        },
        { chave: 'solicitacoes', rotulo: 'Solicitações especiais', cheia: true }
      ],
      // Título com a categoria (ex.: "QUARTO 1 — Classic Room"); o tipo fica nos campos abaixo.
      titulo: (item, i) => {
        const nome = item.categoria || item.tipo_quarto;
        return `QUARTO ${i + 1}${nome ? ` — ${nome}` : ''}`;
      }
    },
    passageiros: { secao: 'HÓSPEDES', singular: 'Hóspede', campos: PASSAGEIRO_PADRAO },
    ocultarNosDados: [
      'hotel',
      'endereco',
      'telefone',
      'email',
      'comodidades',
      'check_in',
      'hora_check_in',
      'check_out',
      'hora_check_out'
    ],
    destaque: (d) => {
      const c = d.campos;
      if (!c.check_in && !c.check_out) return null;
      const noites = noitesEntre(c.check_in, c.check_out);
      return {
        origem: {
          codigo: 'CHECK-IN',
          nome: formatarDataCurta(c.check_in) || 'Não informado',
          quando: c.hora_check_in ? `A partir das ${c.hora_check_in}` : ''
        },
        destino: {
          codigo: 'CHECK-OUT',
          nome: formatarDataCurta(c.check_out) || 'Não informado',
          quando: c.hora_check_out ? `Até as ${c.hora_check_out}` : ''
        },
        centro: noites ? `${noites} ${noites === 1 ? 'NOITE' : 'NOITES'}` : '',
        centroIcone: '☾'
      };
    },
    avisos: (d) => [
      ...(d.campos.contato_24h ? [`Contato de emergência 24h: ${d.campos.contato_24h}.`] : []),
      'Apresente este voucher e um documento com foto na recepção do hotel no momento do check-in.',
      'Despesas extras (frigobar, lavanderia, taxas locais e de turismo) são pagas diretamente ao hotel, salvo indicação em contrário.',
      'Tipo de cama e solicitações especiais estão sujeitos à disponibilidade do hotel.'
    ],
    periodo: (d) => ({ inicio: dataDe(d.campos.check_in), fim: dataDe(d.campos.check_out) }),
    nome: (d) => [d.campos.hotel, d.campos.cidade].filter(Boolean).join(' — '),
    resumo: (d) => d.campos.cidade || ''
  },
  trem: {
    tipo: 'trem',
    rotulo: 'Ticket de trem',
    descricao: 'Trechos de trem com estações, horários e assentos',
    tituloDocumento: 'BILHETE DE TREM',
    campoMarca: 'operadora',
    selo: 'bg-violet-100 text-violet-700',
    tituloDados: 'DADOS DA RESERVA',
    campos: [
      { ...LOCALIZADOR, rotulo: 'Código da reserva (PNR)' },
      {
        chave: 'operadora',
        rotulo: 'Companhia ferroviária',
        sugestoes: [
          'Trenitalia',
          'Italo',
          'Renfe',
          'SNCF',
          'Eurostar',
          'Deutsche Bahn',
          'SBB',
          'ÖBB',
          'Rail Europe'
        ]
      },
      FORNECEDOR,
      CONFIRMACAO_FORNECEDOR,
      {
        chave: 'codigo_cp',
        rotulo: 'Código de alteração (CP)',
        ajuda: 'Usado por algumas operadoras para alterar a reserva.'
      },
      EMISSAO,
      CONTATO_24H
    ],
    item: {
      singular: 'Trecho',
      plural: 'Trechos',
      secao: 'ITINERÁRIO DE TREM',
      campos: [
        { chave: 'estacao_origem', rotulo: 'Estação de origem', obrigatorio: true },
        { chave: 'cidade_origem', rotulo: 'Cidade de origem', tipo: 'cidade' },
        { chave: 'estacao_destino', rotulo: 'Estação de destino', obrigatorio: true },
        { chave: 'cidade_destino', rotulo: 'Cidade de destino', tipo: 'cidade' },
        {
          chave: 'partida',
          rotulo: 'Partida (horário local)',
          tipo: 'datetime-local',
          obrigatorio: true
        },
        { chave: 'chegada', rotulo: 'Chegada (horário local)', tipo: 'datetime-local' },
        { chave: 'trem', rotulo: 'Nº do trem' },
        {
          chave: 'classe',
          rotulo: 'Classe',
          sugestoes: ['1ª classe', '2ª classe', 'Business', 'Premium', 'Standard', 'Executive']
        },
        {
          chave: 'tarifa',
          rotulo: 'Tarifa',
          sugestoes: ['Base', 'Economy', 'Super Economy', 'Flex', 'Semi-Flex']
        },
        { chave: 'carro', rotulo: 'Carro / vagão' },
        { chave: 'assentos', rotulo: 'Assentos' }
      ],
      titulo: (item, i, todos) => {
        const base =
          todos.length === 2 &&
          txt(todos[0].estacao_origem).toUpperCase() ===
            txt(todos[1].estacao_destino).toUpperCase() &&
          txt(todos[0].estacao_destino).toUpperCase() === txt(todos[1].estacao_origem).toUpperCase()
            ? i === 0
              ? 'IDA'
              : 'VOLTA'
            : `TRECHO ${i + 1}`;
        const data = formatarDataCurta(item.partida);
        return data ? `${base} — ${data}` : base;
      },
      trajeto: (item) => ({
        origem: {
          codigo: item.estacao_origem || 'Origem',
          nome: item.cidade_origem || '',
          quando: formatarDataHora(item.partida)
        },
        destino: {
          codigo: item.estacao_destino || 'Destino',
          nome: item.cidade_destino || '',
          quando: formatarDataHora(item.chegada)
        },
        centro: item.trem ? `TREM ${item.trem}` : '',
        centroIcone: '🚆'
      })
    },
    passageiros: { secao: 'PASSAGEIROS', singular: 'Passageiro', campos: PASSAGEIRO_PADRAO },
    avisos: () => [
      'Chegue à estação com pelo menos 30 minutos de antecedência e confira a plataforma no painel de partidas.',
      'Leve um documento com foto: o bilhete é nominal e pode ser conferido a bordo. Informe o código da reserva (PNR) ao fiscal quando solicitado.',
      'Em alguns trens regionais é preciso validar o bilhete antes do embarque.'
    ],
    periodo: (d) => limites(d.itens.flatMap((i) => [i.partida, i.chegada])),
    nome: (d) => {
      const primeiro = d.itens[0];
      const ultimo = d.itens[d.itens.length - 1];
      if (!primeiro) return 'Ticket de trem';
      const origem = primeiro.cidade_origem || primeiro.estacao_origem;
      const destino = ultimo.cidade_destino || ultimo.estacao_destino;
      return `Trem ${[origem, destino].filter(Boolean).join(' → ')}`.trim();
    },
    resumo: (d) =>
      unicos(
        d.itens.flatMap((i) => [
          i.cidade_origem || i.estacao_origem,
          i.cidade_destino || i.estacao_destino
        ])
      ).join(', ')
  },
  passeio: {
    tipo: 'passeio',
    rotulo: 'Passeios',
    descricao: 'Passeios e excursões com data, horário e ponto de encontro',
    tituloDocumento: 'VOUCHER DE PASSEIO',
    campoMarca: 'receptivo',
    selo: 'bg-amber-100 text-amber-800',
    tituloDados: 'DADOS DA RESERVA',
    campos: [
      LOCALIZADOR,
      { chave: 'receptivo', rotulo: 'Receptivo / operador do passeio' },
      { chave: 'telefone', rotulo: 'Telefone do receptivo', tipo: 'tel' },
      FORNECEDOR,
      CONFIRMACAO_FORNECEDOR,
      EMISSAO,
      CONTATO_24H
    ],
    item: {
      singular: 'Passeio',
      plural: 'Passeios',
      secao: 'PASSEIOS',
      campos: [
        { chave: 'nome', rotulo: 'Nome do passeio', obrigatorio: true },
        { chave: 'cidade', rotulo: 'Cidade', tipo: 'cidade' },
        { chave: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true },
        { chave: 'horario', rotulo: 'Horário', tipo: 'time' },
        { chave: 'duracao', rotulo: 'Duração', placeholder: 'Ex.: 4 horas' },
        {
          chave: 'idioma',
          rotulo: 'Idioma',
          sugestoes: ['Português', 'Espanhol', 'Inglês', 'Italiano', 'Francês']
        },
        {
          chave: 'modalidade',
          rotulo: 'Modalidade',
          sugestoes: ['Regular (compartilhado)', 'Privativo']
        },
        { chave: 'status', rotulo: 'Status', sugestoes: STATUS_SUGESTOES },
        {
          chave: 'ponto_encontro',
          rotulo: 'Ponto de encontro / busca no hotel',
          cheia: true
        },
        { chave: 'inclui', rotulo: 'O que inclui', tipo: 'textarea', cheia: true }
      ],
      titulo: (item, i) =>
        [item.nome || `PASSEIO ${i + 1}`, formatarDataCurta(item.data)].filter(Boolean).join(' — ')
    },
    passageiros: { secao: 'PASSAGEIROS', singular: 'Passageiro', campos: PASSAGEIRO_PADRAO },
    avisos: () => [
      'Esteja no ponto de encontro com 15 minutos de antecedência. Atrasos podem resultar na perda do passeio sem reembolso.',
      'Leve este voucher (impresso ou no celular) e um documento com foto.'
    ],
    periodo: (d) => limites(d.itens.map((i) => i.data)),
    nome: (d) => comMais(d.itens[0]?.nome || '', d.itens.length) || 'Passeios',
    resumo: (d) => unicos(d.itens.map((i) => i.cidade)).join(', ')
  },
  ingresso: {
    tipo: 'ingresso',
    rotulo: 'Ingressos',
    descricao: 'Ingressos para atrações, museus, parques e eventos',
    tituloDocumento: 'VOUCHER DE INGRESSO',
    campoMarca: 'organizador',
    selo: 'bg-pink-100 text-pink-700',
    tituloDados: 'DADOS DA RESERVA',
    campos: [
      LOCALIZADOR,
      { chave: 'organizador', rotulo: 'Organizador / atração' },
      { chave: 'telefone', rotulo: 'Telefone do organizador', tipo: 'tel' },
      FORNECEDOR,
      CONFIRMACAO_FORNECEDOR,
      EMISSAO,
      CONTATO_24H
    ],
    item: {
      singular: 'Ingresso',
      plural: 'Ingressos',
      secao: 'INGRESSOS',
      campos: [
        { chave: 'atracao', rotulo: 'Atração / evento', obrigatorio: true },
        { chave: 'local', rotulo: 'Local' },
        { chave: 'cidade', rotulo: 'Cidade', tipo: 'cidade' },
        { chave: 'endereco', rotulo: 'Endereço do local', cheia: true },
        { chave: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true },
        { chave: 'horario', rotulo: 'Horário de entrada', tipo: 'time' },
        {
          chave: 'tipo_ingresso',
          rotulo: 'Tipo de ingresso',
          sugestoes: ['Inteira', 'Meia-entrada', 'Criança', 'Sênior', 'VIP', 'Fura-fila']
        },
        { chave: 'setor', rotulo: 'Setor / categoria' },
        { chave: 'portao', rotulo: 'Portão / entrada' },
        { chave: 'fila', rotulo: 'Fila' },
        { chave: 'assento', rotulo: 'Assento' },
        { chave: 'quantidade', rotulo: 'Quantidade', tipo: 'number' },
        { chave: 'codigo', rotulo: 'Código do ingresso' },
        { chave: 'instrucoes', rotulo: 'Instruções de acesso', tipo: 'textarea', cheia: true }
      ],
      titulo: (item, i) =>
        [item.atracao || `INGRESSO ${i + 1}`, formatarDataCurta(item.data)]
          .filter(Boolean)
          .join(' — ')
    },
    passageiros: { secao: 'TITULARES', singular: 'Titular', campos: PASSAGEIRO_PADRAO },
    avisos: () => [
      'Chegue com antecedência ao horário de entrada indicado. Após o horário, a entrada pode não ser garantida.',
      'Apresente o ingresso e um documento com foto na entrada. Ingressos não são reembolsáveis, salvo indicação em contrário.'
    ],
    periodo: (d) => limites(d.itens.map((i) => i.data)),
    nome: (d) => comMais(d.itens[0]?.atracao || '', d.itens.length) || 'Ingressos',
    resumo: (d) => unicos(d.itens.map((i) => i.cidade)).join(', ')
  },
  seguro: {
    tipo: 'seguro',
    rotulo: 'Seguro Viagem',
    descricao: 'Apólice com vigência, coberturas e central de atendimento',
    tituloDocumento: 'SEGURO VIAGEM',
    campoMarca: 'seguradora',
    selo: 'bg-teal-100 text-teal-700',
    tituloDados: 'DADOS DO SEGURO',
    campos: [
      { chave: 'seguradora', rotulo: 'Seguradora', obrigatorio: true },
      { chave: 'plano', rotulo: 'Plano' },
      { ...LOCALIZADOR, rotulo: 'Nº da apólice / voucher' },
      { chave: 'inicio', rotulo: 'Início da vigência', tipo: 'date', obrigatorio: true },
      { chave: 'fim', rotulo: 'Fim da vigência', tipo: 'date', obrigatorio: true },
      { chave: 'destino', rotulo: 'Destino', placeholder: 'Ex.: Europa' },
      { chave: 'central', rotulo: 'Central de atendimento 24h', tipo: 'tel' },
      { chave: 'whatsapp', rotulo: 'WhatsApp da seguradora', tipo: 'tel' },
      { chave: 'email', rotulo: 'E-mail da seguradora', tipo: 'email' },
      FORNECEDOR,
      CONFIRMACAO_FORNECEDOR,
      EMISSAO
    ],
    item: {
      singular: 'Cobertura',
      plural: 'Coberturas',
      secao: 'COBERTURAS',
      campos: [
        {
          chave: 'cobertura',
          rotulo: 'Cobertura',
          obrigatorio: true,
          sugestoes: [
            'Despesas médicas e hospitalares',
            'Despesas odontológicas',
            'Bagagem extraviada',
            'Cancelamento de viagem',
            'Traslado médico',
            'Repatriação funerária',
            'Assistência jurídica'
          ]
        },
        { chave: 'valor', rotulo: 'Valor / limite', placeholder: 'Ex.: USD 60.000' }
      ],
      titulo: (item, i) => item.cobertura || `COBERTURA ${i + 1}`
    },
    passageiros: {
      secao: 'SEGURADOS',
      singular: 'Segurado',
      campos: PASSAGEIRO_PADRAO
    },
    ocultarNosDados: ['seguradora', 'inicio', 'fim'],
    destaque: (d) => {
      const c = d.campos;
      if (!c.inicio && !c.fim) return null;
      const dias = noitesEntre(c.inicio, c.fim);
      return {
        origem: {
          codigo: 'INÍCIO',
          nome: formatarDataCurta(c.inicio) || 'Não informado',
          quando: ''
        },
        destino: { codigo: 'FIM', nome: formatarDataCurta(c.fim) || 'Não informado', quando: '' },
        centro: dias ? `${dias + 1} DIAS DE VIGÊNCIA` : 'VIGÊNCIA',
        centroIcone: '🛡'
      };
    },
    avisos: (d) => [
      d.campos.central
        ? `Em caso de emergência, entre em contato com a central de atendimento 24h (${d.campos.central}) antes de procurar atendimento, sempre que possível.`
        : 'Em caso de emergência, entre em contato com a central de atendimento da seguradora antes de procurar atendimento, sempre que possível.',
      'Tenha sempre em mãos o número da apólice e um documento com foto. Guarde todos os comprovantes de despesas para reembolso.'
    ],
    periodo: (d) => ({ inicio: dataDe(d.campos.inicio), fim: dataDe(d.campos.fim) }),
    nome: (d) =>
      [d.campos.seguradora, d.campos.plano].filter(Boolean).join(' — ') || 'Seguro Viagem',
    resumo: (d) => d.campos.destino || ''
  }
};

export const ROTULO_TIPO_VOUCHER: Record<TipoVoucher, string> = {
  hotel: 'Hotel',
  circuito: 'Circuito',
  passagem: 'Passagem Aérea',
  trem: 'Ticket de trem',
  passeio: 'Passeios',
  ingresso: 'Ingressos',
  seguro: 'Seguro Viagem'
};

const ROTULO_FORNECEDOR_CIRCUITO: Record<string, string> = {
  special_tours: 'Special Tours',
  europamundo: 'Europamundo',
  sato_tours: 'Sato Tours'
};

export function isTipoServico(value: unknown): value is TipoServico {
  return typeof value === 'string' && (TIPOS_SERVICO as readonly string[]).includes(value);
}

/** Tipo do voucher a partir do `provider` gravado (circuitos guardam a operadora). */
export function tipoDoVoucher(provider: string | null | undefined): TipoVoucher {
  return isTipoServico(provider) ? provider : 'circuito';
}

/** Rótulo para listas e cabeçalhos: o tipo, e a operadora no caso dos circuitos. */
export function rotuloVoucher(provider: string | null | undefined) {
  if (isTipoServico(provider)) return CONFIG_SERVICOS[provider].rotulo;
  return ROTULO_FORNECEDOR_CIRCUITO[String(provider || '')] || 'Circuito';
}

function registro(raw: unknown, campos: CampoServico[]): Registro {
  const fonte = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Registro = {};
  for (const campo of campos) out[campo.chave] = txt(fonte[campo.chave]);
  return out;
}

export function registroVazio(campos: CampoServico[], comPadrao = false): Registro {
  const out: Registro = {};
  for (const campo of campos) out[campo.chave] = comPadrao ? campo.padrao || '' : '';
  return out;
}

export function servicoVazio(tipo: TipoServico): ServicoDados {
  const config = CONFIG_SERVICOS[tipo];
  return {
    campos: registroVazio(config.campos, true),
    itens: [registroVazio(config.item.campos, true)],
    passageiros: [registroVazio(config.passageiros.campos)],
    observacoes: ''
  };
}

/** Lê `extra_data.servico` com segurança (só os campos conhecidos do tipo). */
export function normalizarServico(tipo: TipoServico, raw: unknown): ServicoDados {
  const config = CONFIG_SERVICOS[tipo];
  const fonte = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const lista = (value: unknown, campos: CampoServico[]) =>
    (Array.isArray(value) ? value : []).slice(0, 60).map((item) => registro(item, campos));
  return {
    campos: registro(fonte.campos, config.campos),
    itens: lista(fonte.itens, config.item.campos),
    passageiros: lista(fonte.passageiros, config.passageiros.campos),
    observacoes: txt(fonte.observacoes)
  };
}

function preenchido(r: Registro) {
  return Object.values(r).some((v) => txt(v));
}

/** Remove itens e passageiros em branco antes de salvar/exibir. */
export function limparServico(dados: ServicoDados): ServicoDados {
  return {
    campos: Object.fromEntries(Object.entries(dados.campos).map(([k, v]) => [k, txt(v)])),
    itens: dados.itens
      .filter(preenchido)
      .map((i) => Object.fromEntries(Object.entries(i).map(([k, v]) => [k, txt(v)]))),
    passageiros: dados.passageiros
      .filter((p) => txt(p.nome))
      .map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, txt(v)]))),
    observacoes: txt(dados.observacoes)
  };
}

/** Campos obrigatórios em branco, com o rótulo que o usuário vê. */
export function camposPendentes(tipo: TipoServico, dados: ServicoDados): string[] {
  const config = CONFIG_SERVICOS[tipo];
  const faltas: string[] = [];
  for (const campo of config.campos)
    if (campo.obrigatorio && !txt(dados.campos[campo.chave])) faltas.push(campo.rotulo);
  const itens = dados.itens.filter(preenchido);
  if (!itens.length) faltas.push(`ao menos um item em ${config.item.plural}`);
  itens.forEach((item, i) => {
    for (const campo of config.item.campos)
      if (campo.obrigatorio && !txt(item[campo.chave]))
        faltas.push(`${campo.rotulo} (${config.item.singular.toLowerCase()} ${i + 1})`);
  });
  if (!dados.passageiros.some((p) => txt(p.nome)))
    faltas.push(`ao menos um ${config.passageiros.singular.toLowerCase()}`);
  const { inicio, fim } = config.periodo(dados);
  if (inicio && fim && fim < inicio) faltas.push('período com a data final antes da inicial');
  return faltas;
}

/** Corpo para POST/PATCH em /api/v1/vouchers (mesmas colunas dos circuitos). */
export function payloadServico(
  tipo: TipoServico,
  dadosBrutos: ServicoDados,
  extras: {
    ativo?: boolean;
    viagem_id?: string | null;
    extra_data?: Record<string, unknown> | null;
  } = {}
) {
  const config = CONFIG_SERVICOS[tipo];
  const dados = limparServico(dadosBrutos);
  const { inicio, fim } = config.periodo(dados);
  return {
    provider: tipo,
    nome: config.nome(dados) || config.rotulo,
    codigo_fornecedor: dados.campos.localizador || null,
    operador: dados.campos.fornecedor || dados.campos[config.campoMarca] || null,
    resumo: config.resumo(dados) || null,
    passageiros: dados.passageiros.map((p) => p.nome).join('\n') || null,
    data_inicio: inicio || null,
    data_fim: fim || inicio || null,
    ativo: extras.ativo !== false,
    ...(extras.viagem_id ? { viagem_id: extras.viagem_id } : {}),
    extra_data: { ...(extras.extra_data || {}), servico: dados },
    dias: [],
    hoteis: []
  };
}
