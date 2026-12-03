import { ITENS_IA, type ItemRoteiroIA, type TipoItemIA } from './tipos';

/**
 * Itens já contratados (voos, carro, ingressos, passeios, seguro, traslados)
 * → linhas "Dia N: …" para a IA citar no dia certo. As datas viram número
 * do dia aqui no servidor, igual às estadias (a IA não recebe datas).
 */

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 864e5;
const tempo = (s: string) => Date.parse(`${s}T00:00:00Z`);
const limpar = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const data = (v: unknown) => {
  const s = typeof v === 'string' ? v.slice(0, 10) : '';
  return DATA_ISO.test(s) && Number.isFinite(tempo(s)) ? s : '';
};

/** Valida os itens vindos da tela (no máximo 40). */
export function itensValidos(v: unknown): ItemRoteiroIA[] {
  const saida: ItemRoteiroIA[] = [];
  for (const bruto of Array.isArray(v) ? v.slice(0, 40) : []) {
    if (!bruto || typeof bruto !== 'object') continue;
    const x = bruto as Record<string, unknown>;
    const tipo = typeof x.tipo === 'string' && x.tipo in ITENS_IA ? (x.tipo as TipoItemIA) : null;
    const nome = limpar(x.nome, 120);
    if (!tipo || (!nome && tipo !== 'seguro' && tipo !== 'traslado')) continue;
    const item: ItemRoteiroIA = { tipo, nome };
    const ini = data(x.data);
    const fim = data(x.data_fim);
    if (ini) item.data = ini;
    if (fim && (!ini || fim >= ini)) item.data_fim = fim;
    const cidade = limpar(x.cidade, 120);
    const destino = limpar(x.destino, 120);
    if (cidade) item.cidade = cidade;
    if (destino) item.destino = destino;
    saida.push(item);
  }
  return saida;
}

/** Número do dia (1..total) de uma data, ou null fora do período. */
export function diaDaData(dataIso: string | undefined, dataInicio: string, total: number) {
  if (!dataIso || !DATA_ISO.test(dataInicio)) return null;
  const n = Math.round((tempo(dataIso) - tempo(dataInicio)) / DIA_MS) + 1;
  return n >= 1 && n <= total ? n : null;
}

const em = (c?: string) => (c ? ` em ${c}` : '');

/**
 * Linhas para a seção ITENS JÁ CONTRATADOS da mensagem, em ordem de dia.
 * Itens sem dia (seguro, traslado sem data) entram no fim, sem número.
 */
export function linhasItens(
  itens: ItemRoteiroIA[] | undefined,
  dataInicio: string,
  total: number
): string[] {
  const comDia: { dia: number; texto: string }[] = [];
  const semDia: string[] = [];
  const dia = (d?: string) => diaDaData(d, dataInicio, total);
  for (const it of itens || []) {
    const n = dia(it.data);
    const m = dia(it.data_fim);
    switch (it.tipo) {
      case 'aereo':
        if (n) comDia.push({ dia: n, texto: `voo ${it.nome}` });
        if (m && m !== n) comDia.push({ dia: m, texto: `chegada do voo ${it.nome}` });
        break;
      case 'trem':
        if (n) comDia.push({ dia: n, texto: `trem ${it.nome}` });
        break;
      case 'transporte':
        if (n) comDia.push({ dia: n, texto: `deslocamento contratado: ${it.nome}` });
        break;
      case 'carro':
        if (n) comDia.push({ dia: n, texto: `retirada do carro alugado${em(it.cidade)}` });
        if (m && m !== n)
          comDia.push({ dia: m, texto: `devolução do carro${em(it.destino || it.cidade)}` });
        if (n && m && m - n > 1)
          comDia.push({
            dia: n,
            texto: `do dia ${n} ao dia ${m} os deslocamentos entre cidades são de carro`
          });
        break;
      case 'ingresso':
        if (n) comDia.push({ dia: n, texto: `ingresso incluído: ${it.nome}${em(it.cidade)}` });
        break;
      case 'passeio':
        if (n) {
          const ate = m && m > n ? ` (até o dia ${m})` : '';
          comDia.push({ dia: n, texto: `passeio incluído: ${it.nome}${em(it.cidade)}${ate}` });
        }
        break;
      case 'traslado':
        if (n)
          comDia.push({
            dia: n,
            texto: `traslado incluído${it.nome ? `: ${it.nome}` : ''}${em(it.cidade)}`
          });
        else semDia.push(`Traslados incluídos${it.nome ? `: ${it.nome}` : ''}${em(it.cidade)}`);
        break;
      case 'seguro':
        semDia.push('Seguro viagem incluído');
        break;
    }
  }
  comDia.sort((a, b) => a.dia - b.dia);
  return [
    ...comDia.map((l) => `Dia ${l.dia}: ${l.texto}`),
    ...semDia.filter((l, i, arr) => arr.indexOf(l) === i)
  ];
}

/** Inclusões que os itens garantem (completadas no pós-processamento). */
export function inclusoesDosItens(itens: ItemRoteiroIA[] | undefined): string[] {
  const tipos = new Set((itens || []).map((i) => i.tipo));
  const saida: string[] = [];
  if (tipos.has('aereo')) saida.push('Passagem aérea');
  if (tipos.has('trem')) saida.push('Trechos de trem mencionados no roteiro');
  if (tipos.has('carro')) saida.push('Aluguel de carro');
  if (tipos.has('ingresso') || tipos.has('passeio'))
    saida.push('Passeios e ingressos mencionados no roteiro');
  if (tipos.has('traslado')) saida.push('Traslados mencionados no roteiro');
  if (tipos.has('seguro')) saida.push('Seguro viagem');
  return saida;
}
