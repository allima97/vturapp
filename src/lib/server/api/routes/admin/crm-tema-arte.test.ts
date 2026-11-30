import type { RequestEvent } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  upload: vi.fn(),
  scope: { isAdmin: true } as Record<string, unknown>,
  negar: false
}));
vi.mock('$lib/server/v1', () => ({
  getAdminClient: () => ({ storage: { from: () => ({ upload: m.upload }) } }),
  requireAuthenticatedUser: async () => ({ id: 'u1' }),
  resolveUserScope: async () => m.scope,
  ensureModuloAccess: () => {
    if (m.negar)
      throw Object.assign(new Error('Sem permissão para editar CRM Admin.'), { status: 403 });
  },
  toErrorResponse: (err: { status?: number; message?: string }) =>
    Response.json({ error: err.message }, { status: err.status || 500 })
}));
vi.mock('$lib/server/requestGuards', () => ({ rejectCrossOriginRequest: () => null }));

import { handleAdminCrmTemaArtePost, lerImagem } from './crm-tema-arte';

function png(largura: number, altura: number) {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  b.set([0x49, 0x48, 0x44, 0x52], 12);
  new DataView(b.buffer).setUint32(16, largura);
  new DataView(b.buffer).setUint32(20, altura);
  return b;
}
function jpeg(largura: number, altura: number) {
  // SOI, APP0 curto (tamanho 4), SOF0 com altura/largura
  return new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0x00,
    0x04,
    0x00,
    0x00,
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    altura >> 8,
    altura & 0xff,
    largura >> 8,
    largura & 0xff,
    0x03,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
  ]);
}
function webpVp8x(largura: number, altura: number) {
  const b = new Uint8Array(34);
  b.set(
    [...'RIFF'].map((c) => c.charCodeAt(0)),
    0
  );
  b.set(
    [...'WEBP'].map((c) => c.charCodeAt(0)),
    8
  );
  b.set(
    [...'VP8X'].map((c) => c.charCodeAt(0)),
    12
  );
  const w = largura - 1;
  const h = altura - 1;
  b.set([w & 0xff, (w >> 8) & 0xff, (w >> 16) & 0xff], 24);
  b.set([h & 0xff, (h >> 8) & 0xff, (h >> 16) & 0xff], 27);
  return b;
}

function evento(arquivo: Blob | null) {
  const corpo = new FormData();
  if (arquivo) corpo.set('arquivo', arquivo, 'arte.png');
  const request = new Request('https://vtur.app/api/v1/admin/crm/tema-arte', {
    method: 'POST',
    body: corpo
  });
  return { request, url: new URL(request.url) } as unknown as RequestEvent;
}

describe('leitura do cabeçalho da imagem', () => {
  it('reconhece PNG, JPEG e WebP e lê as medidas', () => {
    expect(lerImagem(png(1080, 1080))).toMatchObject({ ext: 'png', largura: 1080, altura: 1080 });
    expect(lerImagem(jpeg(1024, 768))).toMatchObject({ ext: 'jpg', largura: 1024, altura: 768 });
    expect(lerImagem(webpVp8x(1080, 1350))).toMatchObject({
      ext: 'webp',
      largura: 1080,
      altura: 1350
    });
  });
  it('recusa o que não é imagem, mesmo com nome .png', () => {
    expect(
      lerImagem(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))
    ).toBeNull();
    expect(lerImagem(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});

describe('POST /api/v1/admin/crm/tema-arte', () => {
  beforeEach(() => {
    m.upload.mockReset().mockResolvedValue({ data: {}, error: null });
    m.scope = { isAdmin: true };
    m.negar = false;
  });

  it('grava a imagem com nome gerado, sem sobrescrever, e devolve URL e medidas', async () => {
    const r = await handleAdminCrmTemaArtePost(
      evento(new Blob([png(1080, 1080)], { type: 'image/png' }))
    );
    expect(r.status).toBe(200);
    const corpo = (await r.json()) as { storage_path: string; asset_url: string };
    expect(corpo.storage_path).toMatch(/^sistema\/[0-9a-f-]{36}\.png$/);
    expect(corpo.asset_url).toBe(
      `/api/arquivos/publico/message-template-themes/${corpo.storage_path}`
    );
    expect(corpo).toMatchObject({ width_px: 1080, height_px: 1080 });
    expect(m.upload).toHaveBeenCalledWith(corpo.storage_path, expect.any(Uint8Array), {
      contentType: 'image/png',
      upsert: false
    });
  });

  it('recusa arquivo que não é imagem', async () => {
    const r = await handleAdminCrmTemaArtePost(evento(new Blob(['<svg/>'], { type: 'image/png' })));
    expect(r.status).toBe(415);
    expect(m.upload).not.toHaveBeenCalled();
  });

  it('recusa imagem acima de 5 MB', async () => {
    const grande = new Uint8Array(5 * 1024 * 1024 + 10);
    grande.set(png(1080, 1080));
    const r = await handleAdminCrmTemaArtePost(evento(new Blob([grande], { type: 'image/png' })));
    expect(r.status).toBe(413);
    expect(m.upload).not.toHaveBeenCalled();
  });

  it('recusa sem permissão de edição do CRM Admin', async () => {
    m.scope = { isAdmin: false };
    m.negar = true;
    const r = await handleAdminCrmTemaArtePost(
      evento(new Blob([png(1080, 1080)], { type: 'image/png' }))
    );
    expect(r.status).toBe(403);
    expect(m.upload).not.toHaveBeenCalled();
  });

  it('recusa envio sem arquivo', async () => {
    const r = await handleAdminCrmTemaArtePost(evento(null));
    expect(r.status).toBe(400);
  });
});
