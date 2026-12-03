import type { DiaPlano } from './estadias';
import { ESTILOS_IA, type EstiloRoteiroIA } from './tipos';

/**
 * Estilo do roteiro (Fly & Drive, Parques, Cultural, Praia, Natureza):
 * validação e a conta de dias de parque. As regras de cada estilo para a IA
 * ficam no prompt de sistema (prompt.ts), que é fixo e vai em cache.
 */

export function estiloValido(v: unknown): EstiloRoteiroIA | undefined {
  return typeof v === 'string' && v in ESTILOS_IA && v !== 'geral'
    ? (v as EstiloRoteiroIA)
    : undefined;
}

/** "Magic Kingdom, Epcot; SeaWorld" → lista limpa, sem repetidos (máx. 15). */
export function parquesValidos(v: unknown): string[] {
  const brutos = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,;\n]/) : [];
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const b of brutos) {
    const nome = typeof b === 'string' ? b.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    const chave = nome.toLocaleLowerCase('pt-BR');
    if (!nome || vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(nome);
    if (saida.length >= 15) break;
  }
  return saida;
}

/**
 * Dias inteiros livres para parques: os "dia na cidade" do plano (chegada,
 * troca de cidade e retorno nunca têm parque). Sem plano: total − chegada,
 * partida e uma troca por destino a mais.
 */
export function diasLivresParaParques(
  plano: DiaPlano[] | null,
  totalDias: number,
  destinos: number
) {
  if (plano?.length) return plano.filter((p) => p.tipo === 'estadia').length;
  return Math.max(0, totalDias - 2 - Math.max(0, destinos - 1));
}

export type DistribuicaoParques = {
  dias_livres: number;
  /** Parques que cabem (os primeiros da lista). */
  cabem: number;
  /** Parques que ficam de fora (viram opcionais). */
  sobram: number;
  /** Dias de descanso entre parques. */
  descansos: number;
  /** Pares de parques em dias seguidos (alternar intenso e leve). */
  seguidos: number;
  /** Dias livres que sobram depois dos parques e descansos. */
  livres_extras: number;
};

/**
 * Quantos descansos cabem entre os parques: o ideal é um dia de descanso
 * entre cada par; faltando dias, parte dos parques fica em dias seguidos.
 */
export function distribuirParques(parques: number, diasLivres: number): DistribuicaoParques {
  const cabem = Math.min(parques, diasLivres);
  const intervalos = Math.max(0, cabem - 1);
  const descansos = Math.min(intervalos, Math.max(0, diasLivres - cabem));
  return {
    dias_livres: diasLivres,
    cabem,
    sobram: parques - cabem,
    descansos,
    seguidos: intervalos - descansos,
    livres_extras: Math.max(0, diasLivres - cabem - descansos)
  };
}

/** Texto da seção PARQUES da mensagem (e o resumo da tela). */
export function linhasParques(parques: string[], diasLivres: number): string[] {
  if (!parques.length)
    return [
      `Parques: não informados. Escolha você os principais do destino para o perfil.`,
      `Dias livres para parques: ${diasLivres}. Um parque por dia, com 1 dia de descanso entre parques enquanto couber.`
    ];
  const d = distribuirParques(parques.length, diasLivres);
  const linhas = [
    `Parques, na ordem de preferência: ${parques.join(', ')}`,
    `Dias livres para parques: ${diasLivres}`
  ];
  if (!d.cabem) {
    linhas.push('Não há dia inteiro livre para parques: cite todos como opcionais.');
    return linhas;
  }
  linhas.push(
    `Distribuição: ${d.cabem} parque(s) em dias inteiros e ${d.descansos} dia(s) de descanso entre eles` +
      (d.seguidos
        ? `; ${d.seguidos} vez(es) dois parques em dias seguidos (alterne um mais intenso com um mais leve)`
        : '') +
      (d.livres_extras ? `; ${d.livres_extras} dia(s) livre(s) a mais` : '') +
      '.'
  );
  if (d.sobram)
    linhas.push(
      `Não cabem: ${parques.slice(d.cabem).join(', ')}. Use os ${d.cabem} primeiros e cite os demais como opcionais.`
    );
  return linhas;
}
