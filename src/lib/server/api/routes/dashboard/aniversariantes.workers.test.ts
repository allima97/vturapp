/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createDataClient } from '$lib/server/data/query';
import type { RequestEvent } from '@sveltejs/kit';
import { todayISODateLocal } from '$lib/date';

const EMPRESA = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const GESTOR = '11111111-1111-4111-8111-111111111111';
const INDIVIDUAL = '22222222-2222-4222-8222-222222222222';

const state = vi.hoisted(() => ({
  client: null as ReturnType<typeof createDataClient> | null,
  scope: {} as Record<string, unknown>
}));

vi.mock('$lib/server/v1', () => ({
  getAdminClient: () => state.client,
  requireAuthenticatedUser: async () => ({ id: state.scope.userId }),
  resolveUserScope: async () => state.scope,
  resolveScopedCompanyIds: () => (state.scope.companyIds as string[]) || [],
  resolveAccessibleClientIds: async (
    client: ReturnType<typeof createDataClient>,
    params: { companyIds: string[]; vendedorIds: string[] }
  ) => {
    const result = await client.rpc('accessible_client_ids', {
      p_company_ids: params.companyIds,
      p_vendedor_ids: params.vendedorIds
    });
    if (result.error) throw result.error;
    return (result.data as Array<{ cliente_id: string }>).map((row) => row.cliente_id);
  },
  toErrorResponse: (err: unknown) =>
    new Response(String((err as Error)?.message || err), { status: 500 })
}));

import { handleDashboardAniversariantesGet } from './aniversariantes';

const titularEmpresa = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab';
const titularIndividual = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaac';

async function listar(scope: Record<string, unknown>) {
  state.scope = scope;
  const url = new URL('https://vtur.app/api/v1/dashboard/aniversariantes?dias=7');
  const res = await handleDashboardAniversariantesGet({
    url,
    request: new Request(url)
  } as unknown as RequestEvent);
  expect(res.status, await res.clone().text()).toBe(200);
  const { items } = await res.json<{ items: Array<Record<string, unknown>> }>();
  return items.map((item) => `${item.nome}|${item.pessoa_tipo}|${item.cliente_nome ?? ''}`).sort();
}

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  const hoje = todayISODateLocal();
  const nascimentoHoje = `1990-${hoje.slice(5)}`;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO legado_companies (id, nome_empresa, nome_fantasia, cnpj, active) VALUES (?, 'Agência', 'Agência', '11222333000181', 1)`
    ).bind(EMPRESA),
    env.DB.prepare(
      'INSERT INTO legado_users (id, nome_completo, uso_individual, active, company_id) VALUES (?, ?, 0, 1, ?)'
    ).bind(GESTOR, 'Gestora', EMPRESA),
    env.DB.prepare(
      'INSERT INTO legado_users (id, nome_completo, uso_individual, active) VALUES (?, ?, 1, 1)'
    ).bind(INDIVIDUAL, 'Consultor individual'),
    // Cliente da empresa sem data de nascimento; o acompanhante foi gravado SEM empresa.
    env.DB.prepare(
      `INSERT INTO legado_clientes (id, nome, cpf, company_id, created_by, created_at, updated_at, ativo, active)
       VALUES (?, 'Carlos Titular', '52998224725', ?, ?, '2026-01-01', '2026-01-01', 1, 1)`
    ).bind(titularEmpresa, EMPRESA, GESTOR),
    env.DB.prepare(
      `INSERT INTO legado_cliente_acompanhantes (id, cliente_id, company_id, nome_completo, data_nascimento, ativo, created_at, updated_at)
       VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc', ?, NULL, 'Ana Acompanhante', ?, 1, '2026-01-01', '2026-01-01')`
    ).bind(titularEmpresa, nascimentoHoje),
    // Cliente de um usuário individual (sem empresa), com aniversário hoje, e acompanhante.
    env.DB.prepare(
      `INSERT INTO legado_clientes (id, nome, cpf, nascimento, created_by, created_at, updated_at, ativo, active)
       VALUES (?, 'Beatriz Individual', '11144477735', ?, ?, '2026-01-01', '2026-01-01', 1, 1)`
    ).bind(titularIndividual, nascimentoHoje, INDIVIDUAL),
    env.DB.prepare(
      `INSERT INTO legado_cliente_acompanhantes (id, cliente_id, nome_completo, data_nascimento, ativo, created_at, updated_at)
       VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbd', ?, 'Pedro Filho', ?, 1, '2026-01-01', '2026-01-01')`
    ).bind(titularIndividual, nascimentoHoje)
  ]);
  state.client = createDataClient({
    db: env.DB,
    r2: env.R2,
    secret: 'segredo-de-teste-com-32-caracteres',
    origin: 'https://vtur.app',
    headers: new Headers()
  });
});

describe('aniversariantes', () => {
  it('administrador sem filtro vê clientes e acompanhantes com o nome do titular', async () => {
    expect(await listar({ userId: GESTOR, isAdmin: true, companyIds: [] })).toEqual([
      'Ana Acompanhante|acompanhante|Carlos Titular',
      'Beatriz Individual|cliente|',
      'Pedro Filho|acompanhante|Beatriz Individual'
    ]);
  });

  it('empresa: acompanhante sem empresa gravada aparece pelo cliente titular', async () => {
    expect(
      await listar({ userId: GESTOR, isAdmin: false, isGestor: true, companyIds: [EMPRESA] })
    ).toEqual(['Ana Acompanhante|acompanhante|Carlos Titular']);
  });

  it('uso individual: vê os próprios clientes e os acompanhantes deles', async () => {
    expect(
      await listar({
        userId: INDIVIDUAL,
        isAdmin: false,
        isVendedor: true,
        usoIndividual: true,
        companyIds: []
      })
    ).toEqual(['Beatriz Individual|cliente|', 'Pedro Filho|acompanhante|Beatriz Individual']);
  });
});
