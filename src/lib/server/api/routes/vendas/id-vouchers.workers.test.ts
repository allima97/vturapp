/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, expect, it, vi } from 'vitest';
import { createDataClient } from '$lib/server/data/query';
import type { RequestEvent } from '@sveltejs/kit';

const state = vi.hoisted(() => ({
  client: null as ReturnType<typeof createDataClient> | null,
  userId: '11111111-1111-4111-8111-111111111111',
  companyId: '33333333-3333-4333-8333-333333333333' as string | null
}));

vi.mock('$lib/server/v1', () => ({
  getAdminClient: () => state.client,
  requireAuthenticatedUser: async () => ({ id: state.userId }),
  resolveUserScope: async () => ({
    userId: state.userId,
    isAdmin: false,
    isMaster: false,
    isGestor: false,
    isVendedor: true,
    usoIndividual: false,
    companyId: state.companyId,
    companyIds: state.companyId ? [state.companyId] : []
  }),
  ensureModuloAccess: vi.fn(),
  resolveScopedCompanyIds: (scope: { companyIds: string[] }) =>
    scope.companyIds.length ? scope.companyIds : ['no-match'],
  isUuid: (id: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id),
  logServerError: vi.fn(),
  toErrorResponse: (err: { message?: string }) =>
    new Response(err.message || JSON.stringify(err), { status: 500 })
}));
vi.mock('$lib/config/destinosGeograficos', () => ({
  fornecedoresGeograficosAtivos: false,
  revisaoRoteiroAtiva: false,
  modulosOperacionaisGeograficosAtivos: false,
  campoGeografico: () => ({})
}));

import { handleVouchersPost } from '../vouchers/root';
import { handleVendasIdVouchersGet } from './id-vouchers';

const user = '11111111-1111-4111-8111-111111111111';
const companyA = '33333333-3333-4333-8333-333333333333';
const companyB = '44444444-4444-4444-8444-444444444444';
const vendaA = '55555555-5555-4555-8555-555555555555';
const vendaB = '66666666-6666-4666-8666-666666666666';
const reciboA = '77777777-7777-4777-8777-777777777777';
const reciboB = '88888888-8888-4888-8888-888888888888';

function event(path: string, method = 'GET', body?: object, id?: string): RequestEvent {
  const url = new URL(`https://vtur.app${path}`);
  return {
    url,
    request: new Request(url, {
      method,
      headers: { origin: url.origin, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    }),
    platform: { env: { DB: env.DB } },
    params: id ? { id } : {}
  } as RequestEvent;
}

beforeAll(async () => {
  await applyD1Migrations(
    env.DB,
    env.TEST_MIGRATIONS.filter((item) => !item.name.endsWith(' 2.sql'))
  );
  const cliente = '99999999-9999-4999-8999-999999999999';
  const produto = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO legado_companies (id, nome_empresa, nome_fantasia, cnpj) VALUES (?, ?, ?, ?)'
    ).bind(companyA, 'A', 'A', '11111111111111'),
    env.DB.prepare(
      'INSERT INTO legado_companies (id, nome_empresa, nome_fantasia, cnpj) VALUES (?, ?, ?, ?)'
    ).bind(companyB, 'B', 'B', '22222222222222'),
    env.DB.prepare('INSERT INTO legado_users (id, nome_completo) VALUES (?, ?)').bind(user, 'U'),
    env.DB.prepare('INSERT INTO legado_clientes (id, nome) VALUES (?, ?)').bind(cliente, 'Maria'),
    env.DB.prepare('INSERT INTO legado_produtos (id, nome) VALUES (?, ?)').bind(produto, 'Roma'),
    ...[
      [vendaA, companyA, reciboA],
      [vendaB, companyB, reciboB]
    ].flatMap(([venda, company, recibo]) => [
      env.DB.prepare(
        "INSERT INTO legado_vendas (id, cliente_id, destino_id, data_lancamento, data_venda, company_id) VALUES (?, ?, ?, '2027-01-01', '2027-01-01', ?)"
      ).bind(venda, cliente, produto, company),
      env.DB.prepare('INSERT INTO legado_vendas_recibos (id, venda_id) VALUES (?, ?)').bind(
        recibo,
        venda
      )
    ])
  ]);
  state.client = createDataClient({
    db: env.DB,
    r2: env.R2,
    secret: 'segredo-de-teste-com-32-caracteres',
    origin: 'https://vtur.app',
    headers: new Headers()
  });
});

const voucher = {
  provider: 'hotel',
  nome: 'Hotel Artemide — Roma',
  extra_data: { servico: { campos: {}, itens: [], passageiros: [], observacoes: '' } }
};

it('liga o voucher à venda e ao recibo da mesma empresa e lista na venda', async () => {
  const criado = await handleVouchersPost(
    event('/api/v1/vouchers', 'POST', { ...voucher, venda_id: vendaA, venda_recibo_id: reciboA })
  );
  expect(criado.status).toBe(200);
  const { item } = (await criado.json()) as { item: { id: string } };
  expect(
    await env.DB.prepare('SELECT venda_id, venda_recibo_id FROM legado_vouchers WHERE id = ?')
      .bind(item.id)
      .first()
  ).toEqual({ venda_id: vendaA, venda_recibo_id: reciboA });

  const lista = await handleVendasIdVouchersGet(
    event(`/api/v1/vendas/${vendaA}/vouchers`, 'GET', undefined, vendaA)
  );
  const { items } = (await lista.json()) as {
    items: Array<{ id: string; tipo: string; venda_recibo_id: string; href: string }>;
  };
  expect(items).toEqual([
    {
      id: item.id,
      tipo: 'hotel',
      nome: 'Hotel Artemide — Roma',
      venda_recibo_id: reciboA,
      href: `/operacao/vouchers/servico/comprovante?id=${item.id}`
    }
  ]);
});

it('recusa venda de outra empresa e recibo que não é da venda', async () => {
  expect(
    (await handleVouchersPost(event('/api/v1/vouchers', 'POST', { ...voucher, venda_id: vendaB })))
      .status
  ).toBe(403);
  expect(
    (
      await handleVouchersPost(
        event('/api/v1/vouchers', 'POST', {
          ...voucher,
          venda_id: vendaA,
          venda_recibo_id: reciboB
        })
      )
    ).status
  ).toBe(400);
  // A venda de outra empresa não revela seus vouchers.
  const lista = await handleVendasIdVouchersGet(
    event(`/api/v1/vendas/${vendaB}/vouchers`, 'GET', undefined, vendaB)
  );
  expect(await lista.json()).toEqual({ items: [] });
});

it('voucher sem venda continua permitido', async () => {
  expect((await handleVouchersPost(event('/api/v1/vouchers', 'POST', voucher))).status).toBe(200);
});
