/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { expect, it, vi } from 'vitest';

// O pool workers não carrega o módulo de sessão; aqui só interessam estes utilitários.
vi.mock('$lib/server/v1', () => ({
  isUuid: (value: string) => /^[0-9a-f-]{36}$/i.test(value),
  normalizeText: (value: string) => value,
  parseIntSafe: Number,
  sanitizePostgrestSearchTerm: (value: string) => value
}));

import { fetchProdutoById, sanitizeProdutoPayload } from '$lib/server/cadastros-base';
import { createDataClient } from './query';

it('produto guarda endereço, telefone, WhatsApp, e-mail e site (migrations 0045 e 0046)', async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  const client = createDataClient({ db: env.DB } as Parameters<typeof createDataClient>[0]);
  const contato = {
    endereco: 'Rua das Flores, 100',
    telefone: '(54) 3286-1234',
    whatsapp: '+351 912 345 678',
    email: 'reservas@serra.com',
    site: 'www.serra.com'
  };

  const { data: criado, error } = await client
    .from('produtos')
    .insert(sanitizeProdutoPayload({ nome: 'Hotel Serra', ...contato }))
    .select('id')
    .single();
  expect(error, JSON.stringify(error)).toBeNull();

  const lido = await fetchProdutoById(
    client as unknown as Parameters<typeof fetchProdutoById>[0],
    (criado as { id: string }).id
  );
  expect(lido).toMatchObject({ nome: 'Hotel Serra', ...contato });
});
