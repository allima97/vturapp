/// <reference types="@cloudflare/vitest-pool-workers/types" />
// T3 — isolamento entre empresas nas consultorias, contra o D1 de teste real.
// Duas empresas (A e B), um gestor e um vendedor em A, um vendedor em B.
// Só o escopo do usuário é simulado; as consultas e o filtro são os de produção.
import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { createDataClient } from '$lib/server/data/query';

const EMPRESA_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EMPRESA_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const GESTOR_A = 'a1111111-1111-4111-8111-111111111111';
const VEND_A = 'a2222222-2222-4222-8222-222222222222';
const VEND_B = 'b3333333-3333-4333-8333-333333333333';
const CONS_A = 'c0000000-0000-4000-8000-00000000000a';
const CONS_B = 'c0000000-0000-4000-8000-00000000000b';

type Papel = 'gestor' | 'vendedor' | 'admin';
const state = vi.hoisted(() => ({
  client: null as unknown,
  userId: '',
  papel: 'vendedor' as Papel,
  companyIds: [] as string[]
}));

vi.mock('$lib/server/v1', () => ({
  getAdminClient: () => state.client,
  isUuid: (id?: string | null) =>
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(String(id || '')),
  requireAuthenticatedUser: async () => ({ id: state.userId }),
  resolveUserScope: async () => ({
    userId: state.userId,
    isAdmin: state.papel === 'admin',
    isMaster: false,
    isFinanceiro: false,
    isGestor: state.papel === 'gestor',
    isVendedor: state.papel === 'vendedor',
    usoIndividual: false,
    companyId: state.companyIds[0] ?? null,
    companyIds: state.companyIds,
    permissoes: {}
  }),
  logServerError: vi.fn(),
  toErrorResponse: (err: unknown) =>
    new Response(String((err as Error)?.message || err), { status: 500 })
}));
vi.mock('$lib/server/readModelCache', () => ({ invalidateConsultoriaReadModels: vi.fn() }));
vi.mock('$lib/server/destinoOperacional', () => ({
  complementoDestinoOperacional: async () => ({ ok: true, campos: {} })
}));

import { handleConsultoriasGet, handleConsultoriasPatch } from './root';
import { handleConsultoriasIcsGet } from './ics';

function event(path: string, method = 'GET', body?: object): RequestEvent {
  const url = new URL(`https://vtur.app${path}`);
  return {
    url,
    request: new Request(url, {
      method,
      headers: { origin: url.origin, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    }),
    locals: { dados: state.client },
    platform: { env },
    params: {}
  } as unknown as RequestEvent;
}

function como(userId: string, papel: Papel, companyIds: string[]) {
  state.userId = userId;
  state.papel = papel;
  state.companyIds = companyIds;
}

async function idsListados() {
  const resp = await handleConsultoriasGet(event('/api/v1/consultorias'));
  expect(resp.status).toBe(200);
  const rows = (await resp.json()) as Array<{ id: string }>;
  return rows.map((r) => r.id).sort();
}

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  const empresa = (id: string, nome: string) =>
    env.DB.prepare(
      'INSERT INTO legado_companies (id, nome_empresa, nome_fantasia, cnpj) VALUES (?, ?, ?, ?)'
    ).bind(id, nome, nome, id.slice(0, 14));
  const usuario = (id: string, companyId: string, nome: string) =>
    env.DB.prepare(
      'INSERT INTO legado_users (id, nome_completo, company_id, uso_individual, active) VALUES (?, ?, ?, 0, 1)'
    ).bind(id, nome, companyId);
  const consultoria = (id: string, createdBy: string, cliente: string) =>
    env.DB.prepare(
      `INSERT INTO legado_consultorias_online
         (id, cliente_nome, data_hora, lembrete, created_by, lembrete_envios)
       VALUES (?, ?, '2027-01-10T12:00:00.000Z', '15min', ?, '[]')`
    ).bind(id, cliente, createdBy);
  await env.DB.batch([
    empresa(EMPRESA_A, 'Agência A'),
    empresa(EMPRESA_B, 'Agência B'),
    usuario(GESTOR_A, EMPRESA_A, 'Gestor A'),
    usuario(VEND_A, EMPRESA_A, 'Vendedor A'),
    usuario(VEND_B, EMPRESA_B, 'Vendedor B'),
    consultoria(CONS_A, VEND_A, 'Cliente da A'),
    consultoria(CONS_B, VEND_B, 'Cliente da B')
  ]);
  state.client = createDataClient({
    db: env.DB,
    r2: env.R2,
    secret: 'segredo-de-teste-com-32-caracteres',
    origin: 'https://vtur.app',
    headers: new Headers()
  });
});

describe('consultorias — isolamento entre empresas', () => {
  it('gestor da empresa A vê só as consultorias da A', async () => {
    como(GESTOR_A, 'gestor', [EMPRESA_A]);
    expect(await idsListados()).toEqual([CONS_A]);
  });

  it('vendedor vê só as próprias', async () => {
    como(VEND_B, 'vendedor', [EMPRESA_B]);
    expect(await idsListados()).toEqual([CONS_B]);
  });

  it('admin do sistema vê todas', async () => {
    como('ad000000-0000-4000-8000-000000000000', 'admin', []);
    expect(await idsListados()).toEqual([CONS_A, CONS_B].sort());
  });

  it('gestor da A não edita consultoria da B', async () => {
    como(GESTOR_A, 'gestor', [EMPRESA_A]);
    const negado = await handleConsultoriasPatch(
      event('/api/v1/consultorias', 'PATCH', { id: CONS_B, notas: 'invasão' })
    );
    expect(negado.status).toBe(403);
    const permitido = await handleConsultoriasPatch(
      event('/api/v1/consultorias', 'PATCH', { id: CONS_A, notas: 'ok' })
    );
    expect(permitido.status).toBe(204);
  });

  it('.ics não exporta consultorias de outra empresa', async () => {
    como(GESTOR_A, 'gestor', [EMPRESA_A]);
    const todos = await (await handleConsultoriasIcsGet(event('/api/v1/consultorias/ics'))).text();
    expect(todos).toContain('Cliente da A');
    expect(todos).not.toContain('Cliente da B');
    const direto = await handleConsultoriasIcsGet(event(`/api/v1/consultorias/ics?id=${CONS_B}`));
    expect(direto.status).toBe(404);
  });
});
