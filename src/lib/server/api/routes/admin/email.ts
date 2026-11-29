// Migrado para Hono de src/routes/api/v1/admin/email/+server.ts — corpo IDÊNTICO ao original
// (só nome/assinatura do handler e caminhos de import mudaram). Ver src/lib/server/api/app.ts.
import { cifrarCredencial } from '$lib/server/credentialCipher';
import type { RequestEvent } from '@sveltejs/kit';
import { error as httpError, json } from '@sveltejs/kit';
import { buildFromEmails, loadEmailSettings, type EmailSettingsPayload } from '$lib/server/admin';
import {
  getAdminClient,
  requireAuthenticatedUser,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';
import { NO_STORE_HEADERS } from '$lib/server/httpCache';
import { readJsonBodyLimited, rejectCrossOriginRequest } from '$lib/server/requestGuards';

const MAX_EMAIL_SETTINGS_BODY_BYTES = 16 * 1024;

const MASKED = '••••••';

type AdminEmailSettingsBody = {
  smtp_host?: unknown;
  smtp_port?: unknown;
  smtp_secure?: unknown;
  smtp_user?: unknown;
  smtp_pass?: unknown;
  resend_api_key?: unknown;
  alerta_from_email?: unknown;
  admin_from_email?: unknown;
  avisos_from_email?: unknown;
  financeiro_from_email?: unknown;
  suporte_from_email?: unknown;
};

function ensureAdminOnly(scope: Awaited<ReturnType<typeof resolveUserScope>>) {
  if (!scope.isAdmin) {
    throw httpError(403, 'Somente ADMIN pode editar configuracoes globais.');
  }
}

function maskSettings(settings: EmailSettingsPayload | null) {
  if (!settings) return settings;
  return {
    ...settings,
    smtp_pass: settings.smtp_pass ? MASKED : '',
    resend_api_key: settings.resend_api_key ? MASKED : ''
  };
}

function readAdminEmailSettingsBody(value: unknown): AdminEmailSettingsBody {
  if (!value || typeof value !== 'object') return {};
  const body = value as Record<string, unknown>;
  return {
    smtp_host: body.smtp_host,
    smtp_port: body.smtp_port,
    smtp_secure: body.smtp_secure,
    smtp_user: body.smtp_user,
    smtp_pass: body.smtp_pass,
    resend_api_key: body.resend_api_key,
    alerta_from_email: body.alerta_from_email,
    admin_from_email: body.admin_from_email,
    avisos_from_email: body.avisos_from_email,
    financeiro_from_email: body.financeiro_from_email,
    suporte_from_email: body.suporte_from_email
  };
}

export async function handleAdminEmailGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    ensureAdminOnly(scope);

    const settings = await loadEmailSettings(client);
    return json({
      settings: maskSettings(settings) || {
        singleton: true,
        smtp_host: '',
        smtp_port: 465,
        smtp_secure: true,
        smtp_user: '',
        smtp_pass: '',
        resend_api_key: '',
        alerta_from_email: '',
        admin_from_email: '',
        avisos_from_email: '',
        financeiro_from_email: '',
        suporte_from_email: ''
      },
      resolved_from: buildFromEmails(settings)
    });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar configuracoes de e-mail.');
  }
}

export async function handleAdminEmailPost(event: RequestEvent) {
  try {
    const originError = rejectCrossOriginRequest(event.request);
    if (originError) return originError;
    const bodyResult = await readJsonBodyLimited(event.request, MAX_EMAIL_SETTINGS_BODY_BYTES);
    if (!bodyResult.ok) return bodyResult.response;

    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);
    const body = readAdminEmailSettingsBody(bodyResult.data);

    ensureAdminOnly(scope);

    // Busca valores existentes para preservar credenciais se frontend enviar placeholder mascarado
    const existingCreds = await client
      .from('admin_email_settings')
      .select('id, smtp_pass, resend_api_key')
      .eq('singleton', true)
      .maybeSingle();

    const existingSmtpPass = existingCreds.data?.smtp_pass || null;
    const existingResendKey = existingCreds.data?.resend_api_key || null;

    const smtpPass = String(body.smtp_pass || '').trim();
    const resendKey = String(body.resend_api_key || '').trim();

    const payload = {
      singleton: true,
      smtp_host: String(body.smtp_host || '').trim() || null,
      smtp_port: body.smtp_port === '' || body.smtp_port == null ? null : Number(body.smtp_port),
      smtp_secure: body.smtp_secure !== false,
      smtp_user: String(body.smtp_user || '').trim() || null,
      // Gravadas cifradas (credentialCipher). As existentes, mantidas pelo placeholder
      // mascarado, são recifradas se ainda estiverem em texto puro.
      smtp_pass: await cifrarCredencial(smtpPass === MASKED ? existingSmtpPass : smtpPass || null),
      resend_api_key: await cifrarCredencial(
        resendKey === MASKED ? existingResendKey : resendKey || null
      ),
      alerta_from_email: String(body.alerta_from_email || '').trim() || null,
      admin_from_email: String(body.admin_from_email || '').trim() || null,
      avisos_from_email: String(body.avisos_from_email || '').trim() || null,
      financeiro_from_email: String(body.financeiro_from_email || '').trim() || null,
      suporte_from_email: String(body.suporte_from_email || '').trim() || null
    };

    if (existingCreds.data?.id) {
      const { error: updateError } = await client
        .from('admin_email_settings')
        .update(payload)
        .eq('id', existingCreds.data.id);
      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await client.from('admin_email_settings').insert(payload);
      if (insertError) throw insertError;
    }

    return json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao salvar configuracoes de e-mail.');
  }
}
