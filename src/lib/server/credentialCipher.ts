// Cifra de credenciais guardadas no banco (senha SMTP e chave do Resend em
// admin_email_settings). Antes ficavam em texto puro: um vazamento do D1 expunha as
// credenciais de envio de e-mail.
//
// Formato: "enc:v1:<iv base64>:<dados base64>" (AES-GCM 256, IV de 12 bytes).
// Chave: segredo EMAIL_CREDENTIALS_KEY (recomendado) ou, na falta dele, BETTER_AUTH_SECRET.
// Valores sem o prefixo são texto puro legado e são lidos como estão; passam a ser
// cifrados na próxima gravação. Sem nenhum segredo configurado (dev), grava em texto puro.
//
// ATENÇÃO: trocar o segredo usado aqui impede ler o que já foi cifrado. Nesse caso,
// salve de novo as credenciais na tela de configurações de e-mail.
import { env } from '$env/dynamic/private';
import { logServerError } from '$lib/server/v1';

const PREFIXO = 'enc:v1:';
let chaveCache: { segredo: string; chave: Promise<CryptoKey> } | null = null;

function segredo() {
  return String(env.EMAIL_CREDENTIALS_KEY || env.BETTER_AUTH_SECRET || '').trim();
}

function b64(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function deB64(texto: string) {
  const s = atob(texto);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function chave(seg: string) {
  if (!chaveCache || chaveCache.segredo !== seg) {
    const material = new TextEncoder().encode(`vturapp:credenciais:${seg}`);
    chaveCache = {
      segredo: seg,
      chave: crypto.subtle
        .digest('SHA-256', material)
        .then((hash) => crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt']))
    };
  }
  return chaveCache.chave;
}

export function estaCifrado(valor: string | null | undefined) {
  return typeof valor === 'string' && valor.startsWith(PREFIXO);
}

/** Cifra para gravar no banco. Vazio/nulo e valores já cifrados passam direto. */
export async function cifrarCredencial(valor: string | null | undefined): Promise<string | null> {
  if (valor == null || valor === '') return valor ?? null;
  if (estaCifrado(valor)) return valor;
  const seg = segredo();
  if (!seg) return valor; // ambiente sem segredo (dev): mantém o comportamento antigo
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await chave(seg),
    new TextEncoder().encode(valor)
  );
  return `${PREFIXO}${b64(iv)}:${b64(new Uint8Array(dados))}`;
}

/** Decifra ao ler do banco. Texto puro legado é devolvido como está. */
export async function decifrarCredencial(valor: string | null | undefined): Promise<string | null> {
  if (valor == null || valor === '') return valor ?? null;
  if (!estaCifrado(valor)) return valor;
  const seg = segredo();
  try {
    if (!seg) throw new Error('segredo ausente');
    const [ivB64, dadosB64] = valor.slice(PREFIXO.length).split(':');
    const claro = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: deB64(ivB64) },
      await chave(seg),
      deB64(dadosB64)
    );
    return new TextDecoder().decode(claro);
  } catch (err) {
    logServerError(
      '[credenciais] Não foi possível decifrar (o segredo mudou?). Salve de novo as credenciais de e-mail.',
      err
    );
    return null;
  }
}

/** Decifra smtp_pass e resend_api_key de uma linha de admin_email_settings. */
export async function decifrarCredenciaisEmail<
  T extends { smtp_pass?: string | null; resend_api_key?: string | null }
>(row: T | null): Promise<T | null> {
  if (!row) return row;
  const [smtp_pass, resend_api_key] = await Promise.all([
    decifrarCredencial(row.smtp_pass),
    decifrarCredencial(row.resend_api_key)
  ]);
  return {
    ...row,
    ...('smtp_pass' in row ? { smtp_pass } : {}),
    ...('resend_api_key' in row ? { resend_api_key } : {})
  };
}
