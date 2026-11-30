import { describe, expect, it } from 'vitest';
import {
  b64urlDecode,
  b64urlEncode,
  cabecalhoVapid,
  cifrarConteudoPush,
  endpointPushPermitido,
  enviarPush
} from './webPush';

const enc = new TextEncoder();

async function hkdf(
  salt: Uint8Array<ArrayBuffer>,
  ikm: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  bytes: number
) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8)
  );
}

/** Lado do navegador (user agent): cria a assinatura e decifra o que chega (RFC 8291). */
async function navegador() {
  const par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits'
  ])) as CryptoKeyPair;
  const uaPublic = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return {
    sub: {
      endpoint: 'https://push.exemplo.com/abc',
      p256dh: b64urlEncode(uaPublic),
      auth: b64urlEncode(auth)
    },
    async decifrar(corpo: Uint8Array<ArrayBuffer>) {
      const salt = corpo.slice(0, 16);
      const idlen = corpo[20];
      const asPublic = corpo.slice(21, 21 + idlen);
      const cifrado = corpo.slice(21 + idlen);
      const asKey = await crypto.subtle.importKey(
        'raw',
        asPublic,
        { name: 'ECDH', namedCurve: 'P-256' },
        false,
        []
      );
      const ecdh = new Uint8Array(
        await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, par.privateKey, 256)
      );
      const info = new Uint8Array([...enc.encode('WebPush: info\0'), ...uaPublic, ...asPublic]);
      const ikm = await hkdf(auth, ecdh, info, 32);
      const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
      const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
      const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
      const claro = new Uint8Array(
        await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, k, cifrado)
      );
      expect(claro[claro.length - 1]).toBe(2); // delimitador de último registro
      return new TextDecoder().decode(claro.slice(0, -1));
    }
  };
}

async function chavesVapid() {
  const par = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify'
  ])) as CryptoKeyPair;
  return {
    cfg: {
      publicKey: b64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey))),
      privateKey: (await crypto.subtle.exportKey('jwk', par.privateKey)).d as string,
      subject: 'mailto:teste@vtur.app'
    },
    publica: par.publicKey
  };
}

describe('webPush', () => {
  it('cifra o conteúdo de modo que só o navegador da assinatura decifra (RFC 8291)', async () => {
    const nav = await navegador();
    const corpo = await cifrarConteudoPush(nav.sub, enc.encode('{"title":"Olá"}'));
    expect(await nav.decifrar(corpo)).toBe('{"title":"Olá"}');
  });

  it('assina o VAPID com ES256 verificável pela chave pública', async () => {
    const { cfg, publica } = await chavesVapid();
    const cab = await cabecalhoVapid(
      'https://fcm.googleapis.com/fcm/send/x',
      cfg,
      Date.UTC(2027, 0, 1)
    );
    const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(cab)!;
    expect(m[4]).toBe(cfg.publicKey);
    const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(m[2])));
    expect(claims.aud).toBe('https://fcm.googleapis.com');
    expect(claims.sub).toBe('mailto:teste@vtur.app');
    const valido = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publica,
      b64urlDecode(m[3]),
      enc.encode(`${m[1]}.${m[2]}`)
    );
    expect(valido).toBe(true);
  });

  it('marca a assinatura como expirada quando o serviço responde 410', async () => {
    const nav = await navegador();
    const { cfg } = await chavesVapid();
    let headers: Record<string, string> = {};
    const r = await enviarPush(nav.sub, { title: 'x' }, cfg, {
      fetcher: (async (_url: string, init: RequestInit) => {
        headers = init.headers as Record<string, string>;
        return new Response(null, { status: 410 });
      }) as typeof fetch
    });
    expect(r).toEqual({ ok: false, status: 410, expirada: true });
    expect(headers['Content-Encoding']).toBe('aes128gcm');
    expect(headers.Authorization).toMatch(/^vapid t=/);
  });

  it('aceita só endpoints dos serviços de push conhecidos', () => {
    expect(endpointPushPermitido('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(endpointPushPermitido('https://web.push.apple.com/QG')).toBe(true);
    expect(endpointPushPermitido('https://updates.push.services.mozilla.com/wpush/v2/x')).toBe(
      true
    );
    expect(endpointPushPermitido('https://169.254.169.254/latest')).toBe(false);
    expect(endpointPushPermitido('https://fcm.googleapis.com.evil.com/x')).toBe(false);
    expect(endpointPushPermitido('http://fcm.googleapis.com/x')).toBe(false);
    expect(endpointPushPermitido('https://fcm.googleapis.com:8443/x')).toBe(false);
  });
});
