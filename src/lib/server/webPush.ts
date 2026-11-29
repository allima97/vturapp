// Envio de Web Push sem biblioteca externa (roda igual no Worker e no Node):
//  - VAPID (RFC 8292): JWT ES256 assinado com a chave privada do servidor;
//  - criptografia do conteúdo "aes128gcm" (RFC 8291 + RFC 8188), com WebCrypto.
//
// Chaves (gerar com `node scripts/gerar-vapid.mjs` e gravar como segredos do Worker):
//   VAPID_PUBLIC_KEY  — ponto P-256 não comprimido (65 bytes) em base64url
//   VAPID_PRIVATE_KEY — escalar d (32 bytes) em base64url
//   VAPID_SUBJECT     — "mailto:contato@..." (identifica quem envia para o serviço de push)

export type VapidConfig = { publicKey: string; privateKey: string; subject: string };
export type PushSubscriptionData = { endpoint: string; p256dh: string; auth: string };
export type PushResultado = { ok: boolean; status: number; expirada: boolean };

const enc = new TextEncoder();

/** Bytes sobre ArrayBuffer comum (o tipo que o WebCrypto aceita como BufferSource). */
type Bytes = Uint8Array<ArrayBuffer>;

export function b64urlEncode(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(texto: string): Bytes {
  const base = texto.replace(/-/g, '+').replace(/_/g, '/');
  const s = atob(base + '='.repeat((4 - (base.length % 4)) % 4));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function concat(...partes: Uint8Array[]): Bytes {
  const total = partes.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let i = 0;
  for (const p of partes) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, bytes: number) {
  const chave = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    chave,
    bytes * 8
  );
  return new Uint8Array(bits);
}

async function chavePrivadaVapid(cfg: VapidConfig) {
  const pub = b64urlDecode(cfg.publicKey);
  if (pub.length !== 65 || pub[0] !== 4) throw new Error('VAPID_PUBLIC_KEY inválida.');
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: b64urlEncode(pub.slice(1, 33)),
      y: b64urlEncode(pub.slice(33, 65)),
      d: cfg.privateKey,
      ext: false
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
}

/** Cabeçalho Authorization VAPID para o serviço de push do endpoint. */
export async function cabecalhoVapid(endpoint: string, cfg: VapidConfig, agora = Date.now()) {
  const aud = new URL(endpoint).origin;
  const header = b64urlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64urlEncode(
    enc.encode(JSON.stringify({ aud, exp: Math.floor(agora / 1000) + 12 * 3600, sub: cfg.subject }))
  );
  const assinatura = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    await chavePrivadaVapid(cfg),
    enc.encode(`${header}.${claims}`)
  );
  // WebCrypto já devolve r||s (64 bytes), o formato do JWS.
  return `vapid t=${header}.${claims}.${b64urlEncode(new Uint8Array(assinatura))}, k=${cfg.publicKey}`;
}

/** Cifra o conteúdo para a assinatura (RFC 8291, um único registro aes128gcm). */
export async function cifrarConteudoPush(
  sub: Pick<PushSubscriptionData, 'p256dh' | 'auth'>,
  conteudo: Uint8Array,
  salt: Bytes = crypto.getRandomValues(new Uint8Array(16))
) {
  const uaPublic = b64urlDecode(sub.p256dh);
  const authSecret = b64urlDecode(sub.auth);
  const efemera = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits'
  ])) as CryptoKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', efemera.publicKey));
  const uaKey = await crypto.subtle.importKey(
    'raw',
    uaPublic,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, efemera.privateKey, 256)
  );
  const ikm = await hkdf(
    authSecret,
    ecdhSecret,
    concat(enc.encode('WebPush: info\0'), uaPublic, asPublic),
    32
  );
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const chave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce },
      chave,
      concat(conteudo, new Uint8Array([2])) // 0x02 = último registro, sem preenchimento
    )
  );
  const rs = new Uint8Array([0, 0, 16, 0]); // tamanho do registro: 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cifrado);
}

/** Envia uma notificação. `expirada` = o serviço informou que a assinatura não vale mais. */
export async function enviarPush(
  sub: PushSubscriptionData,
  dados: Record<string, unknown>,
  cfg: VapidConfig,
  opcoes: { ttlSegundos?: number; fetcher?: typeof fetch } = {}
): Promise<PushResultado> {
  const corpo = await cifrarConteudoPush(sub, enc.encode(JSON.stringify(dados)));
  const resposta = await (opcoes.fetcher ?? fetch)(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await cabecalhoVapid(sub.endpoint, cfg),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(opcoes.ttlSegundos ?? 3600),
      Urgency: 'high'
    },
    body: corpo,
    signal: AbortSignal.timeout(10_000)
  });
  return {
    ok: resposta.status >= 200 && resposta.status < 300,
    status: resposta.status,
    expirada: resposta.status === 404 || resposta.status === 410
  };
}

// Serviços de push dos navegadores. O endpoint vem do navegador do usuário e o
// servidor faz POST nele; aceitar qualquer URL abriria SSRF.
const HOSTS_PUSH = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge, Android
  /^updates\.push\.services\.mozilla\.com$/, // Firefox
  /^web\.push\.apple\.com$/, // Safari / iOS
  /^[a-z0-9-]+\.push\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/ // Edge legado
];

export function endpointPushPermitido(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.port && HOSTS_PUSH.some((re) => re.test(url.hostname));
  } catch {
    return false;
  }
}
