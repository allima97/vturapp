// Ligação entre vendas e vouchers: qual tipo de voucher cada serviço vendido pede,
// e para onde levar o botão "Emitir voucher" / o voucher já emitido.
import { isTipoServico, type ServicoDados, type TipoServico, type TipoVoucher } from './servicos';

export type VoucherDaVenda = {
  id: string;
  tipo: TipoVoucher;
  nome: string;
  venda_recibo_id: string | null;
  href: string;
};

function normalizar(texto: string | null | undefined) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Ordem importa: "seguro viagem" antes de "viagem"; "pacote aereo + hotel" é circuito/pacote.
const REGRAS: Array<[RegExp, TipoVoucher]> = [
  [/seguro|assist/, 'seguro'],
  [/pacote|circuito|roteiro|excursao rodoviaria/, 'circuito'],
  [/\btrem\b|ferrov|rail/, 'trem'],
  [/ingresso|ticket|parque|museu|show|evento/, 'ingresso'],
  [/passeio|tour|receptivo|city ?tour|excursao/, 'passeio'],
  [/hotel|hosped|resort|pousada|diaria/, 'hotel'],
  [/aere|passagem|bilhete|voo/, 'passagem']
];

/**
 * Tipo de voucher sugerido pelo tipo de produto do recibo (nomes configurados pela agência).
 * Sem correspondência, o usuário escolhe o tipo na tela de Novo Voucher.
 */
export function tipoVoucherDoProduto(
  ...nomes: Array<string | null | undefined>
): TipoVoucher | null {
  for (const nome of nomes) {
    const texto = normalizar(nome);
    if (!texto) continue;
    for (const [regra, tipo] of REGRAS) if (regra.test(texto)) return tipo;
  }
  return null;
}

export function hrefVoucherEmitido(tipo: TipoVoucher, id: string) {
  const ref = encodeURIComponent(id);
  if (tipo === 'passagem') return `/operacao/passagens/comprovante?id=${ref}`;
  if (isTipoServico(tipo)) return `/operacao/vouchers/servico/comprovante?id=${ref}`;
  return `/operacao/vouchers/${ref}`;
}

/** Destino do botão "Emitir voucher" de um serviço da venda. */
export function hrefEmitirVoucher(params: {
  tipo: TipoVoucher | null;
  vendaId: string;
  reciboId?: string | null;
}) {
  const query = new URLSearchParams({ venda_id: params.vendaId });
  if (params.reciboId) query.set('recibo_id', params.reciboId);
  if (params.tipo === 'passagem') {
    query.set('nova', '1');
    return `/operacao/passagens?${query}`;
  }
  if (params.tipo && isTipoServico(params.tipo)) {
    query.set('tipo', params.tipo);
    return `/operacao/vouchers/servico?${query}`;
  }
  if (params.tipo === 'circuito') query.set('tipo', 'circuito');
  return `/operacao/vouchers/novo?${query}`;
}

/** Parâmetros de venda vindos da URL (repassados entre as telas de emissão). */
export function vendaDaUrl(url: URL) {
  return {
    vendaId: url.searchParams.get('venda_id') || null,
    reciboId: url.searchParams.get('recibo_id') || null
  };
}

export type DadosDaVenda = {
  numeroVenda?: string | null;
  cliente?: string | null;
  produto?: string | null;
  numeroReserva?: string | null;
  inicio?: string | null;
  fim?: string | null;
  cidade?: string | null;
};

/** Pré-preenche um voucher de serviço com o que já está na venda (só campos vazios). */
export function preencherServicoDaVenda(
  tipo: TipoServico,
  dados: ServicoDados,
  venda: DadosDaVenda
): ServicoDados {
  const c = { ...dados.campos };
  const itens = dados.itens.map((i) => ({ ...i }));
  const item = itens[0] || {};
  const definir = (alvo: Record<string, string>, chave: string, valor?: string | null) => {
    const v = String(valor || '').trim();
    if (v && !String(alvo[chave] || '').trim()) alvo[chave] = v;
  };
  const inicio = String(venda.inicio || '').slice(0, 10);
  const fim = String(venda.fim || '').slice(0, 10);
  definir(c, 'localizador', venda.numeroReserva?.toUpperCase());
  if (tipo === 'hotel') {
    definir(c, 'hotel', venda.produto);
    definir(c, 'cidade', venda.cidade);
    definir(c, 'check_in', inicio);
    definir(c, 'check_out', fim);
  } else if (tipo === 'seguro') {
    definir(c, 'inicio', inicio);
    definir(c, 'fim', fim);
  } else if (tipo === 'passeio') {
    definir(item, 'nome', venda.produto);
    definir(item, 'cidade', venda.cidade);
    definir(item, 'data', inicio);
  } else if (tipo === 'ingresso') {
    definir(item, 'atracao', venda.produto);
    definir(item, 'cidade', venda.cidade);
    definir(item, 'data', inicio);
  } else if (tipo === 'trem') {
    if (inicio) definir(item, 'partida', `${inicio}T00:00`);
  }
  if (itens.length) itens[0] = item;
  const passageiros = dados.passageiros.map((p) => ({ ...p }));
  if (passageiros[0]) definir(passageiros[0], 'nome', venda.cliente?.toUpperCase());
  return { ...dados, campos: c, itens, passageiros };
}
