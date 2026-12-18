import type { RotDia, RotHotel, RotInvestimento, RotPagamento } from './tipos';

/**
 * Situação de preenchimento de uma aba do roteiro.
 * - 'ok': a aba tem o que precisa.
 * - 'pendente': falta algo que impede o roteiro de virar orçamento.
 * - null: aba opcional e vazia (não se aplica), sem indicador.
 */
export type StatusAba = 'ok' | 'pendente' | null;

export type CompletudeAba = { status: StatusAba; motivo: string | null };

type Entrada = {
  dias: RotDia[];
  hoteis: RotHotel[];
  investimentos: RotInvestimento[];
  pagamentos: RotPagamento[];
  /** Contagem de itens preenchidos por aba (a mesma usada nos badges). */
  contagens: Record<string, number>;
};

const OK: CompletudeAba = { status: 'ok', motivo: null };
const NEUTRO: CompletudeAba = { status: null, motivo: null };
const pendente = (motivo: string): CompletudeAba => ({ status: 'pendente', motivo });

const positivo = (v: number | string | null | undefined) => Number(v) > 0;

function hotelPreenchido(h: RotHotel) {
  return Boolean(h.cidade || h.hotel || h.data_inicio || h.apto || h.categoria);
}

export function calcularCompletudeAbas({
  dias,
  hoteis,
  investimentos,
  pagamentos,
  contagens
}: Entrada): Record<string, CompletudeAba> {
  const resultado: Record<string, CompletudeAba> = {};

  // Abas opcionais: ✓ se tiver algo, sem indicador se estiver vazia.
  for (const [aba, total] of Object.entries(contagens)) {
    resultado[aba] = total > 0 ? OK : NEUTRO;
  }

  // Itinerário: obrigatório.
  const diasPreenchidos = dias.filter((d) => d.cidade || d.percurso || d.data || d.descricao);
  if (diasPreenchidos.length === 0) {
    resultado.itinerario = pendente('Nenhum dia preenchido');
  } else if (diasPreenchidos.some((d) => !d.cidade && !d.percurso)) {
    resultado.itinerario = pendente('Há dia sem cidade ou título');
  } else {
    resultado.itinerario = OK;
  }

  // Hotéis: opcional, mas um hotel começado precisa de nome e datas.
  const hoteisPreenchidos = hoteis.filter(hotelPreenchido);
  if (hoteisPreenchidos.length > 0) {
    const semNome = hoteisPreenchidos.some((h) => !h.hotel?.trim());
    const semDatas = hoteisPreenchidos.some((h) => !h.data_inicio || !h.data_fim);
    resultado.hoteis = semNome
      ? pendente('Há hotel sem nome')
      : semDatas
        ? pendente('Há hotel sem data de entrada ou saída')
        : OK;
  }

  // Investimento: obrigatório para gerar orçamento.
  const investimentosComValor = investimentos.filter(
    (i) => positivo(i.valor_por_pessoa) || positivo(i.valor_por_apto)
  );
  resultado.investimento =
    investimentosComValor.length > 0 ? OK : pendente('Falta informar o valor');

  // Pagamento: obrigatório para gerar orçamento.
  const pagamentosValidos = pagamentos.filter(
    (p) => p.forma_pagamento?.trim() || positivo(p.valor_total_com_taxas)
  );
  resultado.pagamento = pagamentosValidos.length > 0 ? OK : pendente('Falta a forma de pagamento');

  return resultado;
}
