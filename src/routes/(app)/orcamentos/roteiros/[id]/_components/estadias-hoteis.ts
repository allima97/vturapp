import { normCidade, noitesDaLinha, type LinhaEstadia } from '$lib/roteiroIA/tela';
import type { ItemRoteiroIA } from '$lib/roteiroIA/tipos';
import type { RotHotel, RotPasseio, RotTransporte } from './tipos';

/**
 * Ponte entre a tela da IA e as abas do roteiro: estadias ⇄ aba Hotéis e
 * itens já contratados (Transporte, Passeios, Ingressos…) → itens da IA.
 */

const dataIso = (s: string | null | undefined) => String(s || '').slice(0, 10);
const cidadeCurta = (s: string | null | undefined) =>
  String(s || '')
    .split(',')[0]
    .trim();

/** Hotéis com cidade e datas → linhas da tabela de estadias. */
export function linhasDosHoteis(hoteis: RotHotel[], novoId: () => string): LinhaEstadia[] {
  return hoteis
    .filter((h) => h.cidade && h.data_inicio && h.data_fim)
    .map((h) => ({
      id: novoId(),
      cidade: cidadeCurta(h.cidade),
      hotel: (h.hotel || '').trim(),
      data_inicio: dataIso(h.data_inicio),
      data_fim: dataIso(h.data_fim)
    }))
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
}

export type AcaoHotel = 'igual' | 'atualiza' | 'novo';

export type ComparacaoHoteis = {
  linhas: { linha: LinhaEstadia; acao: AcaoHotel; indice: number | null; antes?: RotHotel }[];
  /** Índices de hotéis da aba que não estão nas estadias. */
  extras: number[];
};

const temConteudo = (h: RotHotel) => Boolean(h.cidade || h.hotel || h.data_inicio || h.data_fim);

/** O que acontece na aba Hotéis se as estadias forem salvas lá. */
export function compararComHoteis(linhas: LinhaEstadia[], hoteis: RotHotel[]): ComparacaoHoteis {
  const usados = new Set<number>();
  const saida: ComparacaoHoteis['linhas'] = [];
  for (const linha of linhas) {
    if (!linha.cidade.trim() || !noitesDaLinha(linha)) continue;
    const mesmaCidade = (h: RotHotel, i: number) =>
      !usados.has(i) && normCidade(h.cidade) === normCidade(linha.cidade);
    let indice = hoteis.findIndex(
      (h, i) => mesmaCidade(h, i) && dataIso(h.data_inicio) === linha.data_inicio
    );
    if (indice < 0) indice = hoteis.findIndex(mesmaCidade);
    if (indice < 0) {
      saida.push({ linha, acao: 'novo', indice: null });
      continue;
    }
    usados.add(indice);
    const h = hoteis[indice];
    const igual =
      dataIso(h.data_inicio) === linha.data_inicio &&
      dataIso(h.data_fim) === linha.data_fim &&
      (!linha.hotel.trim() || linha.hotel.trim() === (h.hotel || '').trim());
    saida.push({ linha, acao: igual ? 'igual' : 'atualiza', indice, antes: h });
  }
  const extras = hoteis.map((h, i) => i).filter((i) => !usados.has(i) && temConteudo(hoteis[i]));
  return { linhas: saida, extras };
}

/**
 * Grava as estadias na aba Hotéis: atualiza cidade/nome/datas/noites dos
 * hotéis encontrados (o resto fica igual), cria os que faltam e só remove os
 * extras escolhidos. Nome em branco nunca apaga o nome que já existe.
 */
export function aplicarEstadiasNosHoteis(
  hoteis: RotHotel[],
  comparacao: ComparacaoHoteis,
  remover: Set<number>,
  novoHotel: (ordem: number) => RotHotel
): RotHotel[] {
  const atualizados = hoteis.map((h) => ({ ...h }));
  const novos: RotHotel[] = [];
  for (const { linha, acao, indice } of comparacao.linhas) {
    const noites = noitesDaLinha(linha);
    if (acao === 'novo' || indice === null) {
      novos.push({
        ...novoHotel(0),
        cidade: linha.cidade.trim(),
        hotel: linha.hotel.trim(),
        data_inicio: linha.data_inicio,
        data_fim: linha.data_fim,
        noites
      });
      continue;
    }
    if (acao === 'igual') continue;
    const h = atualizados[indice];
    h.data_inicio = linha.data_inicio;
    h.data_fim = linha.data_fim;
    h.noites = noites;
    if (linha.hotel.trim()) h.hotel = linha.hotel.trim();
  }
  return [...atualizados.filter((_, i) => !remover.has(i)), ...novos]
    .sort((a, b) => {
      const x = dataIso(a.data_inicio) || '9999';
      const y = dataIso(b.data_inicio) || '9999';
      return x.localeCompare(y);
    })
    .map((h, ordem) => ({ ...h, ordem }));
}

// ── Itens já contratados ──────────────────────────────────────────────

export type GrupoItem = 'deslocamentos' | 'programacao' | 'inclui';

export type ItemCandidato = {
  chave: string;
  grupo: GrupoItem;
  /** Texto da linha na tela (sem horário nem valor). */
  resumo: string;
  item: ItemRoteiroIA;
};

const intervalo = (a: string, b?: string) => {
  const f = (s: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '');
  return b && b !== a ? `${f(a)} a ${f(b)}` : f(a);
};

/** Itens das abas Transporte e Passeios que a IA pode usar. */
export function itensDoRoteiro(
  transportes: RotTransporte[],
  passeios: RotPasseio[]
): ItemCandidato[] {
  const saida: ItemCandidato[] = [];
  transportes.forEach((t, i) => {
    const nome =
      (t.trecho || '').trim() ||
      [t.aeroporto_saida, t.aeroporto_chegada].filter(Boolean).join(' → ') ||
      (t.descricao || '').trim();
    const data = dataIso(t.data_voo || t.data_inicio);
    if (!nome || !data) return;
    const fim = dataIso(t.data_fim);
    const tipo = t.tipo === 'Aéreo' ? 'aereo' : t.tipo === 'Ferroviário' ? 'trem' : 'transporte';
    const rotulo = t.tipo === 'Aéreo' ? 'Voo' : t.tipo || 'Transporte';
    saida.push({
      chave: `t${i}`,
      grupo: 'deslocamentos',
      resumo: `${rotulo} ${nome} · ${intervalo(data, fim)}`,
      item: { tipo, nome, data, ...(fim && fim >= data ? { data_fim: fim } : {}) }
    });
  });
  passeios.forEach((p, i) => {
    const nome = (p.passeio || '').trim();
    const cidade = cidadeCurta(p.cidade);
    const data = dataIso(p.data_inicio);
    const fim = dataIso(p.data_fim);
    const comFim = fim && data && fim >= data ? { data_fim: fim } : {};
    const chave = `p${i}`;
    switch (p.tipo) {
      case 'Seguro Viagem':
        saida.push({
          chave,
          grupo: 'inclui',
          resumo: `Seguro viagem${data ? ` · ${intervalo(data, fim)}` : ''}`,
          item: { tipo: 'seguro', nome: nome || 'Seguro viagem' }
        });
        return;
      case 'Aluguel de Carro': {
        if (!data) return;
        const destino = cidadeCurta(p.detalhes?.cidade_devolucao) || cidade;
        saida.push({
          chave,
          grupo: 'deslocamentos',
          resumo: `Carro: retirada${cidade ? ` em ${cidade}` : ''} ${intervalo(data)}${fim ? ` · devolução${destino ? ` em ${destino}` : ''} ${intervalo(fim)}` : ''}`,
          item: {
            tipo: 'carro',
            nome: nome || 'Aluguel de carro',
            data,
            ...comFim,
            ...(cidade ? { cidade } : {}),
            ...(destino ? { destino } : {})
          }
        });
        return;
      }
      case 'Trem':
        if (!data || !(nome || cidade)) return;
        saida.push({
          chave,
          grupo: 'deslocamentos',
          resumo: `Trem ${nome || cidade} · ${intervalo(data)}`,
          item: { tipo: 'trem', nome: nome || cidade, data, ...(cidade ? { cidade } : {}) }
        });
        return;
      default: {
        if (!data || !nome) return;
        const tipo =
          p.tipo === 'Ingresso' ? 'ingresso' : p.tipo === 'Transfer' ? 'traslado' : 'passeio';
        saida.push({
          chave,
          grupo: tipo === 'traslado' ? 'inclui' : 'programacao',
          resumo: `${nome}${cidade ? ` · ${cidade}` : ''} · ${intervalo(data, fim)}`,
          item: { tipo, nome, data, ...comFim, ...(cidade ? { cidade } : {}) }
        });
      }
    }
  });
  return saida;
}
