#!/usr/bin/env node
// Gera o par de chaves VAPID das notificações push e mostra os comandos para gravar
// como segredos do Worker. A chave privada NÃO deve ir para o git nem para o chat.
import { webcrypto as crypto } from 'node:crypto';

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const publica = b64url(await crypto.subtle.exportKey('raw', par.publicKey));
const privada = (await crypto.subtle.exportKey('jwk', par.privateKey)).d;

console.log('\nRode estes comandos (cole o valor quando o wrangler pedir):\n');
console.log('  npx wrangler secret put VAPID_PUBLIC_KEY --env production');
console.log('  npx wrangler secret put VAPID_PRIVATE_KEY --env production');
console.log('  npx wrangler secret put VAPID_SUBJECT --env production   # ex.: mailto:contato@suaagencia.com.br\n');
console.log('VAPID_PUBLIC_KEY =', publica);
console.log('VAPID_PRIVATE_KEY =', privada, '\n');
