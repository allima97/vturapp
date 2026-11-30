/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { env } from 'cloudflare:test';
import { expect, it } from 'vitest';
import { getDataClient, runWithDataContext } from '$lib/server/data';
import type { DataContext } from '$lib/server/data';
import { inlineThemeStorageImage } from './_render';

const ORIGIN = 'https://app.vtur.test';
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52, 0, 0, 4,
  0x38, 0, 0, 4, 0x38, 8, 6, 0, 0, 0
]);

function contexto(): DataContext {
  return {
    db: env.DB,
    r2: env.R2,
    secret: 'teste-arte-armazenamento-32-chars',
    origin: ORIGIN,
    headers: new Headers()
  } as unknown as DataContext;
}

it('arte enviada pelo Admin (bucket de temas) é embutida no cartão', async () => {
  await runWithDataContext(contexto(), async () => {
    const up = await getDataClient()
      .storage.from('message-template-themes')
      .upload('sistema/arte-teste.png', PNG, { contentType: 'image/png', upsert: true });
    expect(up.error, JSON.stringify(up.error)).toBeNull();

    const relativo = await inlineThemeStorageImage(
      '/api/arquivos/publico/message-template-themes/sistema/arte-teste.png',
      ORIGIN
    );
    expect(relativo.startsWith('data:image/png;base64,')).toBe(true);

    const absoluto = await inlineThemeStorageImage(
      `${ORIGIN}/api/arquivos/publico/message-template-themes/sistema/arte-teste.png`,
      ORIGIN
    );
    expect(absoluto).toBe(relativo);
  });
});

it('não lê fora do bucket de temas nem de outra origem', async () => {
  await runWithDataContext(contexto(), async () => {
    expect(await inlineThemeStorageImage('/api/arquivos/publico/quotes/x.png', ORIGIN)).toBe('');
    expect(
      await inlineThemeStorageImage(
        '/api/arquivos/publico/message-template-themes/../quotes/x.png',
        ORIGIN
      )
    ).toBe('');
    expect(
      await inlineThemeStorageImage(
        'https://outro.site/api/arquivos/publico/message-template-themes/sistema/arte-teste.png',
        ORIGIN
      )
    ).toBe('');
    expect(
      await inlineThemeStorageImage(
        '/api/arquivos/publico/message-template-themes/sistema/nao-existe.png',
        ORIGIN
      )
    ).toBe('');
  });
});
