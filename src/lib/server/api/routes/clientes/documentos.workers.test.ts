/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createDataClient } from '$lib/server/data/query';
import type { RequestEvent } from '@sveltejs/kit';

const state = vi.hoisted(() => ({
  client: null as ReturnType<typeof createDataClient> | null,
  userId: '11111111-1111-4111-8111-111111111111'
}));

vi.mock('$lib/server/v1', () => ({
  getAdminClient: () => state.client,
  requireAuthenticatedUser: async () => ({ id: state.userId }),
  resolveUserScope: async () => ({
    userId: state.userId,
    isAdmin: true,
    isMaster: false,
    isFinanceiro: false,
    isGestor: false,
    isVendedor: false,
    usoIndividual: false,
    companyId: null,
    companyIds: [],
    permissoes: {}
  }),
  isUuid: (id: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id),
  ensureModuloAccess: vi.fn(),
  resolveScopedCompanyIds: () => [],
  resolveScopedVendedorIds: async () => [],
  resolveAccessibleClientIds: async () => [],
  logServerError: vi.fn(),
  toErrorResponse: (err: unknown) => {
    const error = err as { status?: number; message?: string; body?: { message?: string } };
    return new Response(error.body?.message || error.message || JSON.stringify(err), {
      status: error.status || 500
    });
  }
}));
vi.mock('$lib/server/auditLog', () => ({ registrarLog: vi.fn() }));

import {
  handleClientesIdDocumentosGet,
  handleClientesIdDocumentosPost,
  handleClientesIdDocumentosDocumentoIdPatch,
  handleClientesIdDocumentosDocumentoIdDelete,
  handleClientesIdDocumentosDocumentoIdArquivoGet
} from './id-documentos';
import { handleClientesIdAcompanhantesAcompanhanteIdDelete } from './id-acompanhantes-acompanhanteId';

const clienteId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const acompanhanteId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const outroCliente = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]);

function event(
  path: string,
  method = 'GET',
  params: Record<string, string> = {},
  form?: FormData
): RequestEvent {
  const url = new URL(`https://vtur.app${path}`);
  return {
    url,
    params,
    request: new Request(url, { method, headers: { origin: url.origin }, body: form }),
    getClientAddress: () => '127.0.0.1'
  } as unknown as RequestEvent;
}

function formDoc(campos: Record<string, string>, arquivo = false) {
  const form = new FormData();
  for (const [k, v] of Object.entries(campos)) form.set(k, v);
  if (arquivo) {
    form.set('arquivo', new File([PDF], 'passaporte.pdf', { type: 'application/pdf' }));
  }
  return form;
}

async function r2Keys() {
  const list = await env.R2.list({ prefix: 'arquivos/clientes-documentos/' });
  return list.objects.map((o) => o.key);
}

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO legado_users (id, nome_completo, uso_individual, active) VALUES (?, ?, 0, 1)'
    ).bind(state.userId, 'Consultor'),
    env.DB.prepare(
      `INSERT INTO legado_clientes (id, nome, cpf, created_at, updated_at, ativo, active)
       VALUES (?, 'Maria Silva', '52998224725', '2026-01-01', '2026-01-01', 1, 1)`
    ).bind(clienteId),
    env.DB.prepare(
      `INSERT INTO legado_clientes (id, nome, cpf, created_at, updated_at, ativo, active)
       VALUES (?, 'Outro', '11144477735', '2026-01-01', '2026-01-01', 1, 1)`
    ).bind(outroCliente),
    env.DB.prepare(
      `INSERT INTO legado_cliente_acompanhantes (id, cliente_id, nome_completo, ativo, created_at, updated_at)
       VALUES (?, ?, 'João Silva', 1, '2026-01-01', '2026-01-01')`
    ).bind(acompanhanteId, clienteId)
  ]);
  state.client = createDataClient({
    db: env.DB,
    r2: env.R2,
    secret: 'segredo-de-teste-com-32-caracteres',
    origin: 'https://vtur.app',
    headers: new Headers()
  });
});

describe('documentos do cliente', () => {
  it('salva, lista, abre, troca o arquivo e exclui documentos do cliente e do acompanhante', async () => {
    const base = `/api/v1/clientes/${clienteId}/documentos`;

    const passaporte = await handleClientesIdDocumentosPost(
      event(
        base,
        'POST',
        { id: clienteId },
        formDoc(
          {
            tipo: 'passaporte',
            numero: 'FX123456',
            data_emissao: '2020-02-10',
            data_validade: '2030-02-09'
          },
          true
        )
      )
    );
    expect(passaporte.status, await passaporte.clone().text()).toBe(200);
    const { item: doc } = await passaporte.json<{
      item: { id: string; tem_arquivo: boolean; pessoa_nome: string; arquivo_path?: string };
    }>();
    expect(doc).toMatchObject({ tem_arquivo: true, pessoa_nome: 'Maria Silva' });
    expect(doc.arquivo_path).toBeUndefined();
    expect(await r2Keys()).toHaveLength(1);

    // RG do acompanhante: validade calculada (10 anos da emissão), sem arquivo
    const rg = await handleClientesIdDocumentosPost(
      event(
        base,
        'POST',
        { id: clienteId },
        formDoc({
          tipo: 'rg',
          numero: '12.345.678-9',
          data_emissao: '2017-05-20',
          acompanhante_id: acompanhanteId
        })
      )
    );
    expect(rg.status, await rg.clone().text()).toBe(200);
    const { item: docRg } = await rg.json<{
      item: { id: string; data_validade: string; pessoa_nome: string };
    }>();
    expect(docRg).toMatchObject({ data_validade: '2027-05-20', pessoa_nome: 'João Silva' });

    const lista = await handleClientesIdDocumentosGet(event(base, 'GET', { id: clienteId }));
    const { items } = await lista.json<{ items: Array<{ id: string }> }>();
    expect(items.map((i) => i.id)).toEqual([doc.id, docRg.id]);

    const arquivo = await handleClientesIdDocumentosDocumentoIdArquivoGet(
      event(`${base}/${doc.id}/arquivo`, 'GET', { id: clienteId, documentoId: doc.id })
    );
    expect(arquivo.status).toBe(200);
    expect(arquivo.headers.get('content-type')).toBe('application/pdf');
    expect(new Uint8Array(await arquivo.arrayBuffer())).toEqual(PDF);

    // documento de um cliente não abre pela URL de outro
    const cruzado = await handleClientesIdDocumentosDocumentoIdArquivoGet(
      event(`/api/v1/clientes/${outroCliente}/documentos/${doc.id}/arquivo`, 'GET', {
        id: outroCliente,
        documentoId: doc.id
      })
    );
    expect(cruzado.status).toBe(404);

    // acompanhante de outro cliente é recusado
    const intruso = await handleClientesIdDocumentosPost(
      event(
        `/api/v1/clientes/${outroCliente}/documentos`,
        'POST',
        { id: outroCliente },
        formDoc({ tipo: 'cnh', acompanhante_id: acompanhanteId })
      )
    );
    expect(intruso.status).toBe(400);

    // validade antes da emissão
    const invalido = await handleClientesIdDocumentosPost(
      event(
        base,
        'POST',
        { id: clienteId },
        formDoc({ tipo: 'cnh', data_emissao: '2026-01-10', data_validade: '2025-01-10' })
      )
    );
    expect(invalido.status).toBe(400);

    // trocar o arquivo apaga o anterior
    const chaveAntiga = (await r2Keys())[0];
    const troca = await handleClientesIdDocumentosDocumentoIdPatch(
      event(
        `${base}/${doc.id}`,
        'PATCH',
        { id: clienteId, documentoId: doc.id },
        formDoc({ numero: 'FX999999' }, true)
      )
    );
    expect(troca.status, await troca.clone().text()).toBe(200);
    expect(await troca.json()).toMatchObject({
      item: { numero: 'FX999999', tipo: 'passaporte', data_validade: '2030-02-09' }
    });
    const chaves = await r2Keys();
    expect(chaves).toHaveLength(1);
    expect(chaves[0]).not.toBe(chaveAntiga);

    const exclusao = await handleClientesIdDocumentosDocumentoIdDelete(
      event(`${base}/${doc.id}`, 'DELETE', { id: clienteId, documentoId: doc.id })
    );
    expect(exclusao.status).toBe(200);
    expect(await r2Keys()).toHaveLength(0);

    // excluir o acompanhante leva os documentos dele
    const semAcomp = await handleClientesIdAcompanhantesAcompanhanteIdDelete(
      event(`/api/v1/clientes/${clienteId}/acompanhantes/${acompanhanteId}`, 'DELETE', {
        id: clienteId,
        acompanhanteId
      })
    );
    expect(semAcomp.status, await semAcomp.clone().text()).toBe(200);
    const restante = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM legado_cliente_documentos WHERE cliente_id = ?'
    )
      .bind(clienteId)
      .first<{ n: number }>();
    expect(restante?.n).toBe(0);
  });
});
