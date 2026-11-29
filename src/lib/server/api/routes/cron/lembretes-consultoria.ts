// Migrado para Hono de src/routes/api/v1/cron/lembretes-consultoria/+server.ts — corpo IDÊNTICO ao original
// (só nome/assinatura do handler e caminhos de import mudaram). Ver src/lib/server/api/app.ts.
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import { NO_STORE_HEADERS } from '$lib/server/httpCache';
import { readJsonBodyLimited } from '$lib/server/requestGuards';
import { env } from '$env/dynamic/private';
import { getAdminClient, logServerError } from '$lib/server/v1';
import { sendEmailWithRetry } from '$lib/server/email/client';
import { resolveFromEmails, resolveResendApiKey } from '$lib/server/emailSettings';
import {
  processarLembretesConsultoria,
  type ConsultoriaLembreteRow,
  type LembreteDeps
} from '$lib/server/consultoriaLembretes';

const MAX_CRON_BODY_BYTES = 4 * 1024;

type CronConsultoriaBody = {
  dryRun?: boolean;
};

function secretMatches(expected: string, received: string | null) {
  const actual = String(received || '');
  if (!expected || actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  }
  return diff === 0;
}

function readCronConsultoriaBody(value: unknown): CronConsultoriaBody {
  if (!value || typeof value !== 'object') return {};
  const body = value as Record<string, unknown>;
  return typeof body.dryRun === 'boolean' ? { dryRun: body.dryRun } : {};
}

function criarDependencias(): LembreteDeps {
  const client = getAdminClient();
  let remetente: Promise<{ apiKey?: string; from: string }> | null = null;
  const configEnvio = () =>
    (remetente ??= Promise.all([resolveResendApiKey(), resolveFromEmails()]).then(
      ([apiKey, froms]) => ({ apiKey, from: froms.avisos || froms.default || '' })
    ));

  return {
    agora: new Date(),
    async buscarPendentes(de, ate, limite) {
      const { data, error } = await client
        .from('consultorias_online')
        .select('id, cliente_nome, data_hora, lembrete, destino, quantidade_pessoas, created_by, lembrete_envios')
        .eq('fechada', false)
        .is('lembrete_enviado_em', null)
        .gte('data_hora', de)
        .lte('data_hora', ate)
        .order('data_hora', { ascending: true })
        .limit(limite);
      if (error) throw error;
      return (data || []) as ConsultoriaLembreteRow[];
    },
    async buscarUsuario(id) {
      const { data, error } = await client
        .from('users')
        .select('email, nome_completo')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      const row = data as { email?: string | null; nome_completo?: string | null } | null;
      return row ? { email: row.email ?? null, nome: row.nome_completo ?? null } : null;
    },
    async enviarEmail(msg) {
      const { apiKey, from } = await configEnvio();
      if (!apiKey || !from) throw new Error('Resend não configurado.');
      await sendEmailWithRetry(apiKey, { from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
    },
    async registrar(id, campos) {
      const { error } = await client.from('consultorias_online').update(campos).eq('id', id);
      if (error) throw error;
    }
  };
}

async function handleCronRequest(request: Request) {
  const CRON_SECRET = env.CRON_SECRET_CONSULTORIA || env.CRON_SECRET;
  const secret = request.headers.get('x-cron-secret');
  if (!CRON_SECRET || !secretMatches(CRON_SECRET, secret)) {
    return json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const bodyResult = await readJsonBodyLimited(request, MAX_CRON_BODY_BYTES);
  if (!bodyResult.ok) return bodyResult.response;

  const body = readCronConsultoriaBody(bodyResult.data);
  const dryRun = Boolean(body.dryRun);
  try {
    const resultado = await processarLembretesConsultoria(criarDependencias(), { dryRun });
    if (resultado.enviadas || resultado.falhas || resultado.ignoradas) {
      console.log('[cron:lembretes-consultoria]', JSON.stringify(resultado));
    }
    return json({ status: 'ok', dryRun, ...resultado }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    logServerError('[cron:lembretes-consultoria] falha', err);
    return json({ error: 'Falha ao processar lembretes.' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const handleCronLembretesConsultoriaPost = async ({ request }: RequestEvent) => {
  return handleCronRequest(request);
};
