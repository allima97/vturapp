/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { expect, it } from 'vitest';
import { createDataClient } from './query';

it('termos não comissionáveis guardam a descrição (migration 0041)', async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  const client = createDataClient({ db: env.DB } as Parameters<typeof createDataClient>[0]);

  const { data: criado, error } = await client
    .from('parametros_pagamentos_nao_comissionaveis')
    .insert({
      termo: 'Taxa de turismo',
      termo_normalizado: 'taxa de turismo',
      descricao: 'Cobrada no destino',
      ativo: true
    })
    .select('id')
    .single();
  expect(error, JSON.stringify(error)).toBeNull();

  const { data: lido } = await client
    .from('parametros_pagamentos_nao_comissionaveis')
    .select('id, termo, descricao')
    .eq('id', (criado as { id: string }).id)
    .single();
  expect(lido).toMatchObject({ termo: 'Taxa de turismo', descricao: 'Cobrada no destino' });
});
