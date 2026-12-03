import type { EstadiaIA } from './tipos';

/**
 * Estadias por cidade (cidade + check-in/check-out) → plano dia a dia.
 *
 * A IA trabalha só com "dia 1..N" (sem datas, para o resultado poder ser
 * reaproveitado). Quando o consultor informa as datas de cada cidade, a IA
 * não tem como converter "17 fev" em número de dia — ela não recebe a data
 * de início — e acabava redistribuindo as noites ou pulando dias. Por isso
 * o SERVIDOR converte as datas em um plano "Dia N: cidade / percurso", que
 * vai na mensagem e é imposto no pós-processamento.
 */

const MESES: Record<string, number> = {
  jan: 1,
  fev: 2,
  feb: 2,
  mar: 3,
  abr: 4,
  apr: 4,
  mai: 5,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  aug: 8,
  set: 9,
  sep: 9,
  out: 10,
  oct: 10,
  nov: 11,
  dez: 12,
  dec: 12
};

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 864e5;

const iso = (ano: number, mes: number, dia: number) => {
  const t = Date.UTC(ano, mes - 1, dia);
  const d = new Date(t);
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia
    ? d.toISOString().slice(0, 10)
    : null;
};
const tempo = (s: string) => Date.parse(`${s}T00:00:00Z`);

type DataParcial = { dia: number; mes?: number; ano?: number };

/** Ano só quando é um ano de verdade ("202" digitado pela metade é ignorado). */
function lerAno(s: string | undefined) {
  if (!s) return undefined;
  const n = Number(s);
  if (s.length === 4 && n >= 2000 && n <= 2100) return n;
  if (s.length === 2) return 2000 + n;
  return undefined;
}

function lerData(bruto: string): DataParcial | null {
  const t = semAcento(bruto).replace(/\s+/g, ' ').trim();
  let m = t.match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{2,4}))?$/);
  if (m) {
    const mes = Number(m[2]);
    return mes >= 1 && mes <= 12 ? { dia: Number(m[1]), mes, ano: lerAno(m[3]) } : null;
  }
  m = t.match(/^(\d{1,2})(?:\s*(?:de\s+)?([a-z]{3,})\.?)?(?:\s*(?:de\s+)?(\d{2,4}))?$/);
  if (!m) return null;
  const mes = m[2] ? MESES[m[2].slice(0, 3)] : undefined;
  if (m[2] && !mes) return null;
  return { dia: Number(m[1]), mes, ano: lerAno(m[3]) };
}

// "10 fev", "10 de fevereiro de 2027", "10/02", "10/02/2027"…
const DATA = String.raw`\d{1,2}(?:\s*[/.]\s*\d{1,2}(?:\s*[/.]\s*\d{2,4})?|(?:\s*(?:de\s+)?(?!at[eé]\b)[a-zà-ú]{3,}\.?)?(?:\s*(?:de\s+)?\d{2,4}\b)?)`;
// "em Lisboa, período de 10 fev a 17 fev 2027" (também "de 10 a 17 fev", "entre…").
const RE_ESTADIA = new RegExp(
  String.raw`\bem\s+([^,;:\n]+?)\s*[,:]?\s*(?:no\s+per[ií]odo\s+(?:de\s+)?|per[ií]odo\s+(?:de\s+)?|do\s+dia\s+|entre\s+|de\s+)(${DATA})\s*(?:a|at[eé]|ao|e|-|–)\s*(?:dia\s+)?(${DATA})`,
  'giu'
);

/**
 * Lê do texto livre do consultor as estadias "em <cidade>, período de <data>
 * a <data>". Ano ausente ou incompleto é deduzido da data de início da viagem.
 */
export function extrairEstadiasDoTexto(texto: string, dataInicio: string): EstadiaIA[] {
  if (!texto || !DATA_ISO.test(dataInicio)) return [];
  const anoRef = Number(dataInicio.slice(0, 4));
  const inicioViagem = tempo(dataInicio);
  const saida: EstadiaIA[] = [];
  for (const m of texto.matchAll(RE_ESTADIA)) {
    const cidade = m[1].replace(/\s+/g, ' ').trim();
    const a = lerData(m[2]);
    const b = lerData(m[3]);
    if (!cidade || !a || !b || !b.mes) continue;
    const mesA = a.mes ?? b.mes;
    // Ano: o informado; senão o que deixa a data perto do início da viagem.
    let anoA = a.ano ?? (b.ano != null ? (mesA > b.mes ? b.ano - 1 : b.ano) : anoRef);
    let ini = iso(anoA, mesA, a.dia);
    if (ini && a.ano == null && b.ano == null && tempo(ini) < inicioViagem - 60 * DIA_MS) {
      anoA += 1;
      ini = iso(anoA, mesA, a.dia);
    }
    if (!ini) continue;
    let fim = iso(b.ano ?? anoA, b.mes, b.dia);
    if (fim && b.ano == null && tempo(fim) <= tempo(ini)) fim = iso(anoA + 1, b.mes, b.dia);
    if (!fim || tempo(fim) <= tempo(ini)) continue;
    saida.push({ cidade, data_inicio: ini, data_fim: fim });
  }
  return ordenarEstadias(saida);
}

/** Valida estadias estruturadas (aba Hotéis) vindas da tela. */
export function estadiasValidas(v: unknown): EstadiaIA[] {
  const lista = Array.isArray(v) ? v.slice(0, 30) : [];
  const saida: EstadiaIA[] = [];
  for (const item of lista) {
    if (!item || typeof item !== 'object') continue;
    const x = item as Record<string, unknown>;
    const cidade = typeof x.cidade === 'string' ? x.cidade.replace(/\s+/g, ' ').trim() : '';
    const ini = typeof x.data_inicio === 'string' ? x.data_inicio.slice(0, 10) : '';
    const fim = typeof x.data_fim === 'string' ? x.data_fim.slice(0, 10) : '';
    if (!cidade || !DATA_ISO.test(ini) || !DATA_ISO.test(fim)) continue;
    if (!(tempo(fim) > tempo(ini))) continue;
    saida.push({ cidade: cidade.slice(0, 120), data_inicio: ini, data_fim: fim });
  }
  return ordenarEstadias(saida);
}

function ordenarEstadias(lista: EstadiaIA[]) {
  const vistos = new Set<string>();
  return lista
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio))
    .filter((e) => {
      const k = `${semAcento(e.cidade)}|${e.data_inicio}|${e.data_fim}`;
      if (vistos.has(k)) return false;
      vistos.add(k);
      return true;
    });
}

export type TipoDiaPlano = 'saida' | 'chegada' | 'estadia' | 'troca' | 'retorno' | 'livre';

/** Um dia do plano. cidade vazia = sem estadia informada (a IA decide). */
export type DiaPlano = { dia: number; cidade: string; percurso: string; tipo: TipoDiaPlano };

const mesmaCidade = (a: string, b: string) => semAcento(a).trim() === semAcento(b).trim();

/**
 * Plano dia a dia (1..total) a partir das estadias. null quando não há
 * estadia dentro do período (aí a IA distribui as noites como antes).
 */
export function planoDeDias(params: {
  origem: string;
  estadias: EstadiaIA[] | undefined;
  data_inicio: string;
  data_fim: string;
}): DiaPlano[] | null {
  const { origem, data_inicio, data_fim } = params;
  const estadias = params.estadias || [];
  if (!estadias.length || !DATA_ISO.test(data_inicio) || !DATA_ISO.test(data_fim)) return null;
  const t0 = tempo(data_inicio);
  const total = Math.round((tempo(data_fim) - t0) / DIA_MS) + 1;
  if (!(total >= 1)) return null;
  const primeira = estadias[0];
  const ultima = estadias.reduce((u, e) => (e.data_fim > u.data_fim ? e : u), primeira);

  const plano: DiaPlano[] = [];
  let algumaDentro = false;
  for (let n = 1; n <= total; n++) {
    const data = new Date(t0 + (n - 1) * DIA_MS).toISOString().slice(0, 10);
    const dorme = estadias.find((e) => e.data_inicio <= data && data < e.data_fim);
    const sai = estadias.find((e) => e.data_fim === data && e !== dorme);
    if (dorme) algumaDentro = true;
    let dia: DiaPlano;
    if (dorme && sai) {
      dia = mesmaCidade(sai.cidade, dorme.cidade)
        ? { dia: n, cidade: dorme.cidade, percurso: '', tipo: 'estadia' }
        : {
            dia: n,
            cidade: dorme.cidade,
            percurso: `${sai.cidade} → ${dorme.cidade}`,
            tipo: 'troca'
          };
    } else if (dorme) {
      if (dorme.data_inicio !== data)
        dia = { dia: n, cidade: dorme.cidade, percurso: '', tipo: 'estadia' };
      else if (n === 1 && dorme === primeira)
        dia = {
          dia: n,
          cidade: dorme.cidade,
          percurso: `${origem} → ${dorme.cidade}`,
          tipo: 'chegada'
        };
      else dia = { dia: n, cidade: dorme.cidade, percurso: '', tipo: 'chegada' };
    } else if (sai) {
      dia =
        sai === ultima
          ? { dia: n, cidade: sai.cidade, percurso: `${sai.cidade} → ${origem}`, tipo: 'retorno' }
          : { dia: n, cidade: '', percurso: '', tipo: 'livre' };
    } else if (data < primeira.data_inicio) {
      dia = {
        dia: n,
        cidade: primeira.cidade,
        percurso: `${origem} → ${primeira.cidade}`,
        tipo: 'saida'
      };
    } else if (data >= ultima.data_fim) {
      dia = { dia: n, cidade: origem, percurso: '', tipo: 'retorno' };
    } else {
      dia = { dia: n, cidade: '', percurso: '', tipo: 'livre' };
    }
    plano.push(dia);
  }
  return algumaDentro ? plano : null;
}

const ROTULO: Record<TipoDiaPlano, string> = {
  saida: 'saída da origem (embarque)',
  chegada: 'chegada à cidade e check-in',
  estadia: 'dia na cidade',
  troca: 'troca de cidade e check-in',
  retorno: 'retorno para casa',
  livre: 'sem hospedagem informada'
};

/** Linhas do plano para a mensagem da IA (uma por dia, sem pular nenhum). */
export function linhasPlano(plano: DiaPlano[]) {
  return plano
    .map(
      (p) =>
        `Dia ${p.dia}: ${p.cidade || '(você decide)'}${p.percurso ? ` | percurso: ${p.percurso}` : ''} | ${ROTULO[p.tipo]}`
    )
    .join('\n');
}

/** Texto mínimo para um dia que a IA deixou sem preencher (o consultor revisa). */
export function descricaoPadrao(p: DiaPlano, origem: string): string {
  switch (p.tipo) {
    case 'saida':
      return `Embarque com destino a ${p.cidade}.`;
    case 'chegada':
      return `Chegada a ${p.cidade} e check-in no hotel. Restante do dia livre.`;
    case 'troca':
      return `Café da manhã. Check-out e deslocamento ${p.percurso.replace(' → ', ' para ').replace(/^/, 'de ')}. Check-in no hotel.`;
    case 'retorno':
      return p.percurso
        ? `Café da manhã. Check-out e deslocamento ao aeroporto para o voo de volta a ${origem}.`
        : `Chegada a ${origem}.`;
    case 'estadia':
      return `Café da manhã. Dia livre em ${p.cidade}.`;
    default:
      return '';
  }
}
