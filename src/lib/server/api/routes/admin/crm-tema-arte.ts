// POST /api/v1/admin/crm/tema-arte — envio da imagem de uma arte padrão (tema) do CRM.
//
// Antes só dava para informar uma URL. Aqui o admin envia o arquivo: a rota exige a mesma
// permissão de edição do CRM Admin, aceita só PNG, JPEG ou WebP (conferidos pelos bytes, não
// pelo tipo que o navegador informa), até 5 MB, e grava com nome gerado no servidor, sem
// sobrescrever nada. Devolve o caminho e a URL pública para o formulário do tema.
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import {
  ensureModuloAccess,
  getAdminClient,
  requireAuthenticatedUser,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';
import { NO_STORE_HEADERS } from '$lib/server/httpCache';
import { rejectCrossOriginRequest } from '$lib/server/requestGuards';

export const TEMA_ARTE_BUCKET = 'message-template-themes';
/** Mesmo limite do gerador de cartões para incorporar a imagem de fundo. */
export const TEMA_ARTE_MAX_BYTES = 5 * 1024 * 1024;

type TipoImagem = { ext: 'png' | 'jpg' | 'webp'; mime: string; largura: number; altura: number };

/** Identifica PNG, JPEG ou WebP pelos bytes e lê largura e altura. */
export function lerImagem(bytes: Uint8Array): TipoImagem | null {
  const u32 = (i: number) =>
    ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
  const u16be = (i: number) => (bytes[i] << 8) | bytes[i + 1];
  const u16le = (i: number) => bytes[i] | (bytes[i + 1] << 8);
  const u24le = (i: number) => bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16);
  const ascii = (i: number, n: number) => String.fromCharCode(...bytes.slice(i, i + n));

  // PNG: assinatura + IHDR
  if (bytes.length > 24 && bytes[0] === 0x89 && ascii(1, 3) === 'PNG' && ascii(12, 4) === 'IHDR') {
    return { ext: 'png', mime: 'image/png', largura: u32(16), altura: u32(20) };
  }
  // JPEG: procura o marcador SOF (C0–CF, exceto C4, C8 e CC)
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marcador = bytes[i + 1];
      if (marcador === 0xd8 || marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) {
        i += 2;
        continue;
      }
      const tamanho = u16be(i + 2);
      if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
        return { ext: 'jpg', mime: 'image/jpeg', altura: u16be(i + 5), largura: u16be(i + 7) };
      }
      if (tamanho < 2) return null;
      i += 2 + tamanho;
    }
    return null;
  }
  // WebP: RIFF....WEBP + VP8 / VP8L / VP8X
  if (bytes.length > 30 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const chunk = ascii(12, 4);
    if (chunk === 'VP8 ')
      return {
        ext: 'webp',
        mime: 'image/webp',
        largura: u16le(26) & 0x3fff,
        altura: u16le(28) & 0x3fff
      };
    if (chunk === 'VP8L') {
      const b = bytes.slice(21, 25);
      const largura = 1 + (((b[1] & 0x3f) << 8) | b[0]);
      const altura = 1 + (((b[3] & 0x0f) << 10) | (b[2] << 2) | ((b[1] & 0xc0) >> 6));
      return { ext: 'webp', mime: 'image/webp', largura, altura };
    }
    if (chunk === 'VP8X')
      return { ext: 'webp', mime: 'image/webp', largura: 1 + u24le(24), altura: 1 + u24le(27) };
  }
  return null;
}

export async function handleAdminCrmTemaArtePost(event: RequestEvent) {
  try {
    const originError = rejectCrossOriginRequest(event.request);
    if (originError) return originError;

    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);
    if (!scope.isAdmin) {
      ensureModuloAccess(
        scope,
        ['admin', 'parametros_avisos', 'avisos', 'parametros'],
        3,
        'Sem permissão para editar CRM Admin.'
      );
    }

    const tamanhoDeclarado = Number(event.request.headers.get('content-length') || 0);
    if (tamanhoDeclarado > TEMA_ARTE_MAX_BYTES + 64 * 1024) {
      return json({ error: 'A imagem passa de 5 MB.' }, { status: 413, headers: NO_STORE_HEADERS });
    }

    const form = await event.request.formData().catch(() => null);
    const arquivo = form?.get('arquivo');
    if (!(arquivo instanceof File) || arquivo.size === 0) {
      return json(
        { error: 'Envie um arquivo de imagem.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (arquivo.size > TEMA_ARTE_MAX_BYTES) {
      return json({ error: 'A imagem passa de 5 MB.' }, { status: 413, headers: NO_STORE_HEADERS });
    }

    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const imagem = lerImagem(bytes);
    if (!imagem || !imagem.largura || !imagem.altura) {
      return json(
        { error: 'Formato não aceito. Envie PNG, JPG ou WebP.' },
        { status: 415, headers: NO_STORE_HEADERS }
      );
    }

    const caminho = `sistema/${crypto.randomUUID()}.${imagem.ext}`;
    const { error } = await client.storage
      .from(TEMA_ARTE_BUCKET)
      .upload(caminho, bytes, { contentType: imagem.mime, upsert: false });
    if (error) throw error;

    return json(
      {
        storage_path: caminho,
        asset_url: `/api/arquivos/publico/${TEMA_ARTE_BUCKET}/${caminho}`,
        width_px: imagem.largura,
        height_px: imagem.altura
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao enviar a imagem da arte.');
  }
}
