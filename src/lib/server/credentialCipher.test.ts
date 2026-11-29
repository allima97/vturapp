import { describe, expect, it, vi } from 'vitest';

const ambiente = vi.hoisted(() => ({ env: { BETTER_AUTH_SECRET: 'segredo-de-teste' } as Record<string, string> }));
vi.mock('$env/dynamic/private', () => ({ env: ambiente.env }));
vi.mock('$lib/server/v1', () => ({ logServerError: vi.fn() }));

import {
  cifrarCredencial,
  decifrarCredencial,
  decifrarCredenciaisEmail,
  estaCifrado
} from './credentialCipher';

describe('credentialCipher', () => {
  it('cifra e decifra, com IV diferente a cada gravação', async () => {
    const a = await cifrarCredencial('re_chave_secreta');
    const b = await cifrarCredencial('re_chave_secreta');
    expect(estaCifrado(a)).toBe(true);
    expect(a).not.toBe(b);
    expect(a).not.toContain('re_chave_secreta');
    expect(await decifrarCredencial(a)).toBe('re_chave_secreta');
  });

  it('lê texto puro legado como está e não recifra o que já está cifrado', async () => {
    expect(await decifrarCredencial('senha-antiga')).toBe('senha-antiga');
    const c = await cifrarCredencial('x');
    expect(await cifrarCredencial(c)).toBe(c);
    expect(await cifrarCredencial(null)).toBeNull();
  });

  it('decifra as duas credenciais de uma linha de admin_email_settings', async () => {
    const row = {
      smtp_pass: await cifrarCredencial('smtp-123'),
      resend_api_key: 're_legado',
      smtp_host: 'smtp.exemplo.com'
    };
    expect(await decifrarCredenciaisEmail(row)).toEqual({
      smtp_pass: 'smtp-123',
      resend_api_key: 're_legado',
      smtp_host: 'smtp.exemplo.com'
    });
  });

  it('com outro segredo não decifra (devolve null em vez de lixo)', async () => {
    const c = await cifrarCredencial('valor');
    ambiente.env.BETTER_AUTH_SECRET = 'segredo-trocado';
    expect(await decifrarCredencial(c)).toBeNull();
    ambiente.env.BETTER_AUTH_SECRET = 'segredo-de-teste';
  });
});
