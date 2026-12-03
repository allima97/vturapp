import { planoDeDias, type DiaPlano } from './estadias';
import { diaDaData } from './itens';
import type { EstadiaIA, ItemRoteiroIA } from './tipos';

/**
 * Regras da tela "Gerar roteiro com IA" (sem Svelte, testáveis): estadias
 * digitadas → validação, período e prévia; texto livre → estadias; itens
 * já contratados → aviso quando não batem com o plano.
 */

export type LinhaEstadia = {
  id: string;
  cidade: string;
  /** Opcional: vai para a aba Hotéis ao aplicar. */
  hotel: string;
  data_inicio: string;
  data_fim: string;
};

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 864e5;
const tempo = (s: string) => Date.parse(`${s}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dataOk = (s: string) => DATA_ISO.test(s || '') && Number.isFinite(tempo(s));

export const normCidade = (s: string) =>
  (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(',')[0].trim();

/** "dd/mm" para mensagens. */
export const ddmm = (s: string) => (dataOk(s) ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '?');

export const somarDias = (s: string, n: number) => iso(tempo(s) + n * DIA_MS);

export function noitesDaLinha(l: Pick<LinhaEstadia, 'data_inicio' | 'data_fim'>): number | null {
  if (!dataOk(l.data_inicio) || !dataOk(l.data_fim)) return null;
  const n = Math.round((tempo(l.data_fim) - tempo(l.data_inicio)) / DIA_MS);
  return n > 0 ? n : null;
}

/** Linhas completas e coerentes, em ordem de check-in. */
export function estadiasDaTela(linhas: LinhaEstadia[]): EstadiaIA[] {
  return linhas
    .filter((l) => l.cidade.trim() && noitesDaLinha(l))
    .map((l) => ({ cidade: l.cidade.trim(), data_inicio: l.data_inicio, data_fim: l.data_fim }))
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
}

export type ProblemaTela = { texto: string; bloqueia: boolean };

/** Bloqueia: linha incompleta, check-out antes do check-in, sobreposição. Avisa: noite sem hotel. */
export function problemasEstadias(linhas: LinhaEstadia[]): ProblemaTela[] {
  const problemas: ProblemaTela[] = [];
  linhas.forEach((l, i) => {
    const vazia = !l.cidade.trim() && !l.data_inicio && !l.data_fim && !l.hotel.trim();
    if (vazia) return;
    const nome = l.cidade.trim() || `Estadia ${i + 1}`;
    if (!l.cidade.trim()) problemas.push({ texto: `${nome}: informe a cidade.`, bloqueia: true });
    else if (!dataOk(l.data_inicio) || !dataOk(l.data_fim))
      problemas.push({ texto: `${nome}: informe o check-in e o check-out.`, bloqueia: true });
    else if (!noitesDaLinha(l))
      problemas.push({
        texto: `${nome}: o check-out precisa ser depois do check-in.`,
        bloqueia: true
      });
  });
  const validas = estadiasDaTela(linhas);
  for (let k = 1; k < validas.length; k++) {
    const a = validas[k - 1];
    const b = validas[k];
    if (b.data_inicio < a.data_fim)
      problemas.push({
        texto: `${a.cidade} e ${b.cidade} se sobrepõem (${ddmm(b.data_inicio)}). Ajuste as datas.`,
        bloqueia: true
      });
    else if (b.data_inicio > a.data_fim)
      problemas.push({
        texto: `Noite(s) de ${ddmm(a.data_fim)} a ${ddmm(somarDias(b.data_inicio, -1))} sem hotel, entre ${a.cidade} e ${b.cidade}. A IA decide esses dias.`,
        bloqueia: false
      });
  }
  return problemas;
}

/**
 * Início e fim da viagem: embarque/volta informados (ex.: datas dos voos)
 * ou, sem eles, 1 dia antes do 1º check-in (voo noturno) até o último check-out.
 */
export function periodoDaViagem(
  estadias: EstadiaIA[],
  opcoes: { vooNoturno: boolean; embarque?: string; volta?: string }
): { inicio: string; fim: string } | null {
  if (!estadias.length) return null;
  const primeiro = estadias[0].data_inicio;
  const ultimo = estadias.reduce((u, e) => (e.data_fim > u ? e.data_fim : u), estadias[0].data_fim);
  let inicio = opcoes.vooNoturno ? somarDias(primeiro, -1) : primeiro;
  if (opcoes.embarque && dataOk(opcoes.embarque) && opcoes.embarque <= primeiro)
    inicio = opcoes.embarque;
  let fim = ultimo;
  if (opcoes.volta && dataOk(opcoes.volta) && opcoes.volta >= ultimo) fim = opcoes.volta;
  return { inicio, fim };
}

export function planoDaTela(
  origem: string,
  estadias: EstadiaIA[],
  periodo: { inicio: string; fim: string } | null
): DiaPlano[] {
  if (!periodo) return [];
  return (
    planoDeDias({
      origem: origem.trim() || 'Origem',
      estadias,
      data_inicio: periodo.inicio,
      data_fim: periodo.fim
    }) || []
  );
}

// ── Texto livre: "7 dias Lisboa, 3 dias Fátima, 4 noites no Porto" ──────

const PALAVRA_CIDADE = String.raw`[A-ZÀ-Ý][A-Za-zÀ-ÿ'’-]*`;
const CIDADE = String.raw`(${PALAVRA_CIDADE}(?:\s+(?:d[aeo]s?\s+)?${PALAVRA_CIDADE})*)`;
// "7 dias Lisboa", "4 noites no Porto", "3 em Florença"
const RE_NUM_CIDADE = new RegExp(
  String.raw`(\d{1,2})\s*(?:(dias?|noites?)\s+(?:(?:em|no|na|de|para)\s+)?|(?:em|no|na)\s+)${CIDADE}`,
  'gu'
);
// "Lisboa 7 noites", "Lisboa (3 noites)", "Lisboa: 2 dias"
const RE_CIDADE_NUM = new RegExp(
  String.raw`${CIDADE}\s*[:(–-]?\s*(\d{1,2})\s*(dias?|noites?)`,
  'gu'
);
const NAO_CIDADE =
  /^(monte|montar|roteiro|viagem|portugal|it[aá]lia|espanha|fran[cç]a|europa|casal|fam[ií]lia)$/i;

export type LeituraTexto = {
  cidades: { cidade: string; noites: number }[];
  /** O texto falou em "dias" (não "noites"). */
  leuDias: boolean;
  /** "etc.", "outras cidades": a IA completa na geração. */
  temEtc: boolean;
};

export function lerNoitesDoTexto(texto: string, contarDiasComoNoites = true): LeituraTexto {
  const achados: { pos: number; cidade: string; n: number; unidade: string }[] = [];
  for (const m of texto.matchAll(RE_NUM_CIDADE))
    achados.push({ pos: m.index ?? 0, cidade: m[3], n: Number(m[1]), unidade: m[2] || '' });
  if (!achados.length)
    for (const m of texto.matchAll(RE_CIDADE_NUM))
      achados.push({ pos: m.index ?? 0, cidade: m[1], n: Number(m[2]), unidade: m[3] });
  const leuDias = achados.some((a) => /^dia/i.test(a.unidade));
  const cidades = achados
    .sort((a, b) => a.pos - b.pos)
    .map((a) => ({
      ...a,
      cidade: a.cidade
        .split(/\s+/)
        .filter((p) => !NAO_CIDADE.test(p))
        .join(' ')
    }))
    .filter((a) => a.cidade && a.n > 0)
    .map((a) => ({
      cidade: a.cidade,
      noites: /^dia/i.test(a.unidade) && !contarDiasComoNoites ? Math.max(1, a.n - 1) : a.n
    }));
  return { cidades, leuDias, temEtc: /\betc\b|outras cidades|entre outr/i.test(texto) };
}

/** Cidades com noites → linhas encadeadas a partir do 1º check-in. */
export function linhasPorNoites(
  cidades: { cidade: string; noites: number }[],
  primeiroCheckin: string,
  novoId: () => string
): LinhaEstadia[] {
  if (!dataOk(primeiroCheckin)) return [];
  let ci = primeiroCheckin;
  return cidades.map((c) => {
    const co = somarDias(ci, Math.max(1, c.noites));
    const linha = { id: novoId(), cidade: c.cidade, hotel: '', data_inicio: ci, data_fim: co };
    ci = co;
    return linha;
  });
}

// ── Itens já contratados ────────────────────────────────────────────────

/** Dia do item no período e, se não bater com o plano, o motivo. */
export function avaliarItem(
  item: ItemRoteiroIA,
  plano: DiaPlano[],
  inicio: string
): { dia: number | null; aviso: string | null } {
  if (!item.data) return { dia: null, aviso: null };
  const dia = diaDaData(item.data, inicio, plano.length);
  if (!dia) return { dia: null, aviso: `${ddmm(item.data)} está fora do período da viagem.` };
  if ((item.tipo === 'ingresso' || item.tipo === 'passeio') && item.cidade) {
    const p = plano[dia - 1];
    if (p?.cidade && normCidade(p.cidade) !== normCidade(item.cidade))
      return {
        dia,
        aviso: `Em ${ddmm(item.data)} a viagem está em ${p.cidade}, não em ${item.cidade.split(',')[0]}. Confira a data.`
      };
  }
  return { dia, aviso: null };
}
