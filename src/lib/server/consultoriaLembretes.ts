// Lembretes de consultoria por e-mail e notificação push.
//
// O campo "Lembrete" (15 min, 30 min, 1 h, 2 h ou 1 dia antes) já era salvo, mas nada
// enviava. Este módulo é chamado pelo cron de 5 em 5 minutos (via
// /api/v1/cron/lembretes-consultoria) e:
//   1. busca consultorias abertas, ainda sem lembrete enviado, com horário nas
//      próximas 24 h;
//   2. envia e-mail ao consultor que criou a consultoria quando
//      (horário − antecedência) já chegou;
//   3. marca lembrete_enviado_em e registra a tentativa em lembrete_envios.
// A notificação push (quando o consultor ativou no Perfil) sai uma única vez, junto
// da primeira tentativa de e-mail; é complementar e nunca bloqueia o e-mail.
// Consultoria cujo horário já passou não recebe lembrete. Falha de envio é registrada
// e tentada de novo no próximo ciclo, até MAX_TENTATIVAS.

export const ANTECEDENCIA_MINUTOS: Record<string, number> = {
  '15min': 15,
  '30min': 30,
  '1h': 60,
  '2h': 120,
  '1d': 1440
};

export const MAX_TENTATIVAS = 3;
const JANELA_BUSCA_MS = 25 * 60 * 60 * 1000; // 1 dia + folga
const LIMITE_POR_CICLO = 100;

export type ConsultoriaLembreteRow = {
  id: string;
  cliente_nome: string | null;
  data_hora: string | null;
  lembrete: string | null;
  destino: string | null;
  quantidade_pessoas: number | null;
  created_by: string | null;
  lembrete_envios: string | null;
};

export type Envio = { canal: 'email' | 'push'; em: string; ok: boolean; erro?: string };

export type NotificacaoPush = { title: string; body: string; url: string; tag: string };

export type LembreteDeps = {
  agora: Date;
  /** Consultorias abertas, sem lembrete enviado, com data_hora entre `de` e `ate`. */
  buscarPendentes(de: string, ate: string, limite: number): Promise<ConsultoriaLembreteRow[]>;
  buscarUsuario(id: string): Promise<{ email: string | null; nome: string | null } | null>;
  enviarEmail(msg: { to: string; subject: string; html: string; text: string }): Promise<void>;
  /** Opcional: envia push a todos os navegadores ativos do usuário; devolve quantos receberam. */
  enviarPush?(userId: string, notificacao: NotificacaoPush): Promise<{ enviados: number }>;
  registrar(
    id: string,
    campos: { lembrete_enviado_em: string | null; lembrete_envios: string }
  ): Promise<void>;
};

export type ResultadoLembretes = {
  verificadas: number;
  devidas: number;
  enviadas: number;
  falhas: number;
  ignoradas: number;
};

function lerEnvios(valor: string | null): Envio[] {
  try {
    const lista = JSON.parse(valor || '[]');
    return Array.isArray(lista) ? (lista as Envio[]) : [];
  } catch {
    return [];
  }
}

/** Momento em que o lembrete deve sair, ou null se a consultoria não pede lembrete. */
export function momentoDoLembrete(row: Pick<ConsultoriaLembreteRow, 'data_hora' | 'lembrete'>) {
  const minutos = ANTECEDENCIA_MINUTOS[String(row.lembrete || '').trim()];
  const inicio = new Date(String(row.data_hora || '')).getTime();
  if (!minutos || Number.isNaN(inicio)) return null;
  return { lembrarEm: inicio - minutos * 60_000, inicio };
}

function esc(v: unknown) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatarHorario(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(iso));
}

export function montarEmailLembrete(row: ConsultoriaLembreteRow, nomeConsultor: string | null) {
  const cliente = String(row.cliente_nome || 'Cliente').trim();
  const quando = formatarHorario(String(row.data_hora));
  const destino = String(row.destino || '').trim();
  const pessoas = Number(row.quantidade_pessoas || 0);
  const saudacao = nomeConsultor ? `Olá, ${nomeConsultor.split(' ')[0]}!` : 'Olá!';
  const linhas = [
    ['Cliente', cliente],
    ['Quando', quando],
    destino ? ['Destino', destino] : null,
    pessoas > 0 ? ['Pessoas', String(pessoas)] : null
  ].filter(Boolean) as [string, string][];

  const subject = `Lembrete: consultoria com ${cliente} — ${quando}`;
  const html = `<!doctype html><html lang="pt-BR"><body style="font-family:Arial,sans-serif;color:#1F2937">
<p>${esc(saudacao)}</p>
<p>Você tem uma consultoria marcada:</p>
<table style="border-collapse:collapse">${linhas
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#6B7280">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`
    )
    .join('')}</table>
<p style="color:#6B7280;font-size:12px;margin-top:24px">Lembrete automático do VTUR, conforme a antecedência escolhida na consultoria.</p>
</body></html>`;
  const text = [
    saudacao,
    'Você tem uma consultoria marcada:',
    ...linhas.map(([k, v]) => `${k}: ${v}`)
  ].join('\n');
  return { subject, html, text };
}

export function montarPushLembrete(row: ConsultoriaLembreteRow): NotificacaoPush {
  const cliente = String(row.cliente_nome || 'Cliente').trim();
  const destino = String(row.destino || '').trim();
  return {
    title: `Consultoria com ${cliente}`,
    body: [formatarHorario(String(row.data_hora)), destino].filter(Boolean).join(' • '),
    url: '/consultoria-online',
    tag: `consultoria-${row.id}`
  };
}

async function tentarPush(
  deps: LembreteDeps,
  row: ConsultoriaLembreteRow,
  envios: Envio[],
  emISO: string
) {
  if (!deps.enviarPush || !row.created_by || envios.some((e) => e.canal === 'push')) return false;
  try {
    const { enviados } = await deps.enviarPush(row.created_by, montarPushLembrete(row));
    if (enviados > 0) envios.push({ canal: 'push', em: emISO, ok: true });
    return enviados > 0;
  } catch (err) {
    envios.push({
      canal: 'push',
      em: emISO,
      ok: false,
      erro: String((err as Error)?.message || err).slice(0, 200)
    });
    return false;
  }
}

export async function processarLembretesConsultoria(
  deps: LembreteDeps,
  opcoes: { dryRun?: boolean } = {}
): Promise<ResultadoLembretes> {
  const agora = deps.agora.getTime();
  const resultado: ResultadoLembretes = {
    verificadas: 0,
    devidas: 0,
    enviadas: 0,
    falhas: 0,
    ignoradas: 0
  };
  const pendentes = await deps.buscarPendentes(
    new Date(agora).toISOString(),
    new Date(agora + JANELA_BUSCA_MS).toISOString(),
    LIMITE_POR_CICLO
  );
  resultado.verificadas = pendentes.length;

  for (const row of pendentes) {
    const momento = momentoDoLembrete(row);
    if (!momento || momento.inicio <= agora || momento.lembrarEm > agora) continue;
    resultado.devidas += 1;
    if (opcoes.dryRun) continue;

    const envios = lerEnvios(row.lembrete_envios);
    const emISO = new Date(agora).toISOString();
    const usuario = row.created_by ? await deps.buscarUsuario(row.created_by) : null;
    const email = String(usuario?.email || '').trim();
    const pushOk = await tentarPush(deps, row, envios, emISO);

    if (!email) {
      // sem e-mail: registra e não tenta de novo (o push, se houver, já saiu)
      envios.push({ canal: 'email', em: emISO, ok: false, erro: 'consultor sem e-mail' });
      await deps.registrar(row.id, {
        lembrete_enviado_em: emISO,
        lembrete_envios: JSON.stringify(envios)
      });
      if (pushOk) resultado.enviadas += 1;
      else resultado.ignoradas += 1;
      continue;
    }

    try {
      await deps.enviarEmail({ to: email, ...montarEmailLembrete(row, usuario?.nome ?? null) });
      envios.push({ canal: 'email', em: emISO, ok: true });
      await deps.registrar(row.id, {
        lembrete_enviado_em: emISO,
        lembrete_envios: JSON.stringify(envios)
      });
      resultado.enviadas += 1;
    } catch (err) {
      envios.push({
        canal: 'email',
        em: emISO,
        ok: false,
        erro: String((err as Error)?.message || err).slice(0, 200)
      });
      const falhas = envios.filter((e) => e.canal === 'email' && !e.ok).length;
      await deps.registrar(row.id, {
        // depois de MAX_TENTATIVAS, encerra para não tentar para sempre
        lembrete_enviado_em: falhas >= MAX_TENTATIVAS ? emISO : null,
        lembrete_envios: JSON.stringify(envios)
      });
      resultado.falhas += 1;
    }
  }
  return resultado;
}
