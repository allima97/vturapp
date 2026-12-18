// Apresentação da lista de passagens: nome legível e situação do voo.

const PARTICULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

/** "SILVA/MARIA DA LUZ MRS" → "Silva/Maria da Luz Mrs" (só para exibição na lista). */
export function nomePassageiroLegivel(nome: string): string {
  const minusculo = String(nome || '')
    .trim()
    .toLocaleLowerCase('pt-BR');
  let palavra = 0;
  return minusculo.replace(/[\p{L}\p{M}]+/gu, (trecho) => {
    const primeira = palavra++ === 0;
    if (!primeira && PARTICULAS.has(trecho)) return trecho;
    return trecho.charAt(0).toLocaleUpperCase('pt-BR') + trecho.slice(1);
  });
}

export type SituacaoVoo = 'realizado' | 'checkin' | 'proximo' | 'sem-data';

/**
 * Situação do voo pela data (AAAA-MM-DD) em relação a hoje:
 * já passou, check-in aberto (hoje até 2 dias à frente) ou próximo.
 */
export function situacaoVoo(dataVoo: string | null | undefined, hojeIso: string): SituacaoVoo {
  const data = /^(\d{4}-\d{2}-\d{2})/.exec(String(dataVoo || ''))?.[1];
  if (!data) return 'sem-data';
  if (data < hojeIso) return 'realizado';
  const limite = new Date(`${hojeIso}T00:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() + 2);
  return data <= limite.toISOString().slice(0, 10) ? 'checkin' : 'proximo';
}

export const ROTULO_SITUACAO: Record<SituacaoVoo, string> = {
  realizado: 'Realizado',
  checkin: 'Check-in aberto',
  proximo: 'Próximo',
  'sem-data': 'Sem data'
};
