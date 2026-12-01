/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, expect, it, vi } from 'vitest';
import { createDataClient } from '$lib/server/data/query';
import type { RequestEvent } from '@sveltejs/kit';
import { todayISODateLocal } from '$lib/date';

const state = vi.hoisted(() => ({
  client: null as ReturnType<typeof createDataClient> | null
}));

vi.mock('$lib/server/v1', () => ({
  getAdminClient: () => state.client,
  requireAuthenticatedUser: async () => ({ id: '11111111-1111-4111-8111-111111111111' }),
  resolveUserScope: async () => ({
    userId: '11111111-1111-4111-8111-111111111111',
    isAdmin: true,
    isVendedor: false,
    companyId: null,
    companyIds: []
  }),
  resolveScopedCompanyIds: () => [],
  toErrorResponse: (err: unknown) =>
    new Response(String((err as Error)?.message || err), { status: 500 })
}));

import { handleDashboardAniversariantesGet } from './aniversariantes';

const titular = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab';

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  const hoje = todayISODateLocal();
  const nascimentoHoje = `1990-${hoje.slice(5)}`;
  await env.DB.batch([
    // titular sem data de nascimento: só o acompanhante faz aniversário
    env.DB.prepare(
      `INSERT INTO legado_clientes (id, nome, cpf, created_at, updated_at, ativo, active)
       VALUES (?, 'Carlos Titular', '52998224725', '2026-01-01', '2026-01-01', 1, 1)`
    ).bind(titular),
    env.DB.prepare(
      `INSERT INTO legado_cliente_acompanhantes (id, cliente_id, nome_completo, data_nascimento, ativo, created_at, updated_at)
       VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc', ?, 'Ana Acompanhante', ?, 1, '2026-01-01', '2026-01-01')`
    ).bind(titular, nascimentoHoje)
  ]);
  state.client = createDataClient({
    db: env.DB,
    r2: env.R2,
    secret: 'segredo-de-teste-com-32-caracteres',
    origin: 'https://vtur.app',
    headers: new Headers()
  });
});

it('lista acompanhantes com o nome do cliente principal', async () => {
  const url = new URL('https://vtur.app/api/v1/dashboard/aniversariantes?dias=7');
  const res = await handleDashboardAniversariantesGet({
    url,
    request: new Request(url)
  } as unknown as RequestEvent);
  expect(res.status, await res.clone().text()).toBe(200);
  const { items } = await res.json<{ items: Array<Record<string, unknown>> }>();
  expect(items).toEqual([
    expect.objectContaining({
      nome: 'Ana Acompanhante',
      pessoa_tipo: 'acompanhante',
      cliente_id: titular,
      cliente_nome: 'Carlos Titular',
      aniversario_hoje: true
    })
  ]);
});
