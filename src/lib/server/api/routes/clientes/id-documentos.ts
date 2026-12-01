// Documentos de identificação do cliente e dos acompanhantes (passaporte, RG, CNH, CIN).
// Os arquivos ficam no bucket privado `clientes-documentos` e só saem pela rota
// /api/v1/clientes/:id/documentos/:documentoId/arquivo, que confere o acesso ao cliente.
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import {
  getAdminClient,
  isUuid,
  requireAuthenticatedUser,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';
import { ensureClienteAccess } from '$lib/server/clientes';
import { NO_STORE_HEADERS } from '$lib/server/httpCache';
import { invalidateClientReadModels } from '$lib/server/readModelCache';
import { readFormDataBodyLimited, rejectCrossOriginRequest } from '$lib/server/requestGuards';
import { validateUploadedFile } from '$lib/server/uploadValidation';
import { registrarLog } from '$lib/server/auditLog';
import { CLIENTE_DOCUMENTOS_BUCKET } from '$lib/server/clienteDocumentos';
import {
  DOCUMENTO_MAX_BYTES,
  DOCUMENTO_MIME_TYPES,
  isTipoDocumento,
  situacaoDocumento,
  validadeEfetiva,
  type TipoDocumento
} from '$lib/clientes/documentos';

const MAX_REQUEST_BYTES = DOCUMENTO_MAX_BYTES + 256 * 1024;
const MAX_NUMERO_CHARS = 40;
const COLUNAS =
  'id, cliente_id, acompanhante_id, company_id, tipo, numero, data_emissao, data_validade, arquivo_path, arquivo_nome, arquivo_mime, arquivo_bytes, created_at, updated_at';

type DocumentoRow = {
  id: string;
  cliente_id: string;
  acompanhante_id: string | null;
  company_id: string | null;
  tipo: TipoDocumento;
  numero: string | null;
  data_emissao: string | null;
  data_validade: string | null;
  arquivo_path: string | null;
  arquivo_nome: string | null;
  arquivo_mime: string | null;
  arquivo_bytes: number | null;
  created_at: string;
  updated_at: string;
};

// A rota vive no Hono: o parâmetro não existe nos tipos gerados pelas pastas do SvelteKit.
function documentoIdDe(event: RequestEvent) {
  return String((event.params as Record<string, string | undefined>).documentoId || '').trim();
}

function erro(mensagem: string, status = 400) {
  return json({ error: mensagem }, { status, headers: NO_STORE_HEADERS });
}

function dataOuNull(value: FormDataEntryValue | null): string | null | false {
  const texto = String(value ?? '').trim();
  if (!texto) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [ano, mes, dia] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia || ano < 1900 || ano > 2200) {
    return false;
  }
  return texto;
}

/** Resposta para a tela: sem o caminho interno do arquivo, com a situação de vencimento. */
function paraTela(row: DocumentoRow, pessoaNome: string) {
  const { arquivo_path, ...resto } = row;
  return {
    ...resto,
    pessoa_nome: pessoaNome,
    tem_arquivo: Boolean(arquivo_path),
    situacao: situacaoDocumento(row)
  };
}

async function carregarContexto(event: RequestEvent, minLevel: number) {
  const client = getAdminClient();
  const user = await requireAuthenticatedUser(event);
  const scope = await resolveUserScope(client, user.id);
  const clienteId = String(event.params.id || '').trim();
  const filters = await ensureClienteAccess(client, scope, clienteId, null, null, minLevel);
  return { client, user, scope, clienteId, filters };
}

async function carregarPessoas(client: ReturnType<typeof getAdminClient>, clienteId: string) {
  const [{ data: cliente, error: clienteError }, { data: acompanhantes, error: acompError }] =
    await Promise.all([
      client.from('clientes').select('id, nome, company_id').eq('id', clienteId).maybeSingle(),
      client.from('cliente_acompanhantes').select('id, nome_completo').eq('cliente_id', clienteId)
    ]);
  if (clienteError) throw clienteError;
  if (acompError) throw acompError;
  const nomes = new Map<string, string>();
  for (const a of (acompanhantes || []) as Array<{ id: string; nome_completo: string | null }>) {
    nomes.set(a.id, String(a.nome_completo || '').trim() || 'Acompanhante');
  }
  return {
    cliente: cliente as { id: string; nome: string | null; company_id: string | null } | null,
    acompanhantes: nomes
  };
}

async function carregarDocumento(
  client: ReturnType<typeof getAdminClient>,
  clienteId: string,
  documentoId: string
) {
  if (!isUuid(documentoId)) return null;
  const { data, error } = await client
    .from('cliente_documentos')
    .select(COLUNAS)
    .eq('id', documentoId)
    .eq('cliente_id', clienteId)
    .maybeSingle();
  if (error) throw error;
  return (data as DocumentoRow | null) || null;
}

export async function handleClientesIdDocumentosGet(event: RequestEvent) {
  try {
    const { client, clienteId } = await carregarContexto(event, 1);
    const [{ cliente, acompanhantes }, { data, error }] = await Promise.all([
      carregarPessoas(client, clienteId),
      client
        .from('cliente_documentos')
        .select(COLUNAS)
        .eq('cliente_id', clienteId)
        .order('created_at', { ascending: true })
    ]);
    if (error) throw error;
    const nomeCliente = String(cliente?.nome || '').trim() || 'Cliente';
    const items = ((data || []) as DocumentoRow[]).map((row) =>
      paraTela(
        row,
        row.acompanhante_id ? acompanhantes.get(row.acompanhante_id) || 'Acompanhante' : nomeCliente
      )
    );
    return json({ items }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar documentos.');
  }
}

type CamposValidos = {
  tipo: TipoDocumento;
  numero: string | null;
  data_emissao: string | null;
  data_validade: string | null;
  acompanhante_id: string | null;
};

function lerCampos(
  form: FormData,
  atual?: DocumentoRow | null
): { ok: true; campos: CamposValidos } | { ok: false; response: Response } {
  const tipoRaw = form.has('tipo') ? String(form.get('tipo') || '').trim() : atual?.tipo;
  if (!isTipoDocumento(tipoRaw)) {
    return { ok: false, response: erro('Escolha o tipo: passaporte, RG, CNH ou CIN.') };
  }
  const numero = form.has('numero')
    ? String(form.get('numero') || '')
        .trim()
        .slice(0, MAX_NUMERO_CHARS) || null
    : (atual?.numero ?? null);
  const emissao = form.has('data_emissao')
    ? dataOuNull(form.get('data_emissao'))
    : (atual?.data_emissao ?? null);
  const validadeInformada = form.has('data_validade')
    ? dataOuNull(form.get('data_validade'))
    : (atual?.data_validade ?? null);
  if (emissao === false || validadeInformada === false) {
    return { ok: false, response: erro('Data inválida. Use o formato dia/mês/ano.') };
  }
  // RG não tem validade impressa: vale como vencimento 10 anos após a emissão.
  const validade =
    tipoRaw === 'rg' ? validadeEfetiva({ tipo: 'rg', data_emissao: emissao }) : validadeInformada;
  if (emissao && validade && validade < emissao) {
    return {
      ok: false,
      response: erro('A data de validade não pode ser anterior à data de emissão.')
    };
  }
  const acompanhanteRaw = form.has('acompanhante_id')
    ? String(form.get('acompanhante_id') || '').trim()
    : String(atual?.acompanhante_id || '');
  if (acompanhanteRaw && !isUuid(acompanhanteRaw)) {
    return { ok: false, response: erro('Acompanhante inválido.') };
  }
  return {
    ok: true,
    campos: {
      tipo: tipoRaw,
      numero,
      data_emissao: emissao,
      data_validade: validade,
      acompanhante_id: acompanhanteRaw || null
    }
  };
}

async function lerArquivo(form: FormData) {
  const entry = form.get('arquivo');
  if (!(entry instanceof File) || entry.size <= 0) return { ok: true as const, arquivo: null };
  const validation = await validateUploadedFile(entry, {
    allowedMimeTypes: DOCUMENTO_MIME_TYPES,
    maxSizeBytes: DOCUMENTO_MAX_BYTES
  });
  if (!validation.ok) {
    const mensagem =
      validation.error === 'Arquivo muito grande.'
        ? 'Arquivo muito grande. Tamanho máximo: 10 MB.'
        : 'Envie a cópia em PDF, JPG, PNG ou WebP.';
    return { ok: false as const, response: erro(mensagem) };
  }
  return {
    ok: true as const,
    arquivo: { file: entry, mime: validation.mimeType, extension: validation.extension }
  };
}

async function gravarArquivo(
  client: ReturnType<typeof getAdminClient>,
  clienteId: string,
  arquivo: { file: File; mime: string; extension: string }
) {
  const path = `${clienteId}/${crypto.randomUUID()}.${arquivo.extension}`;
  const { error } = await client.storage
    .from(CLIENTE_DOCUMENTOS_BUCKET)
    .upload(path, arquivo.file, { contentType: arquivo.mime, upsert: false });
  if (error) throw error;
  return {
    arquivo_path: path,
    arquivo_nome: String(arquivo.file.name || `documento.${arquivo.extension}`).slice(0, 200),
    arquivo_mime: arquivo.mime,
    arquivo_bytes: arquivo.file.size
  };
}

async function lerFormulario(event: RequestEvent) {
  const originError = rejectCrossOriginRequest(event.request);
  if (originError) return { ok: false as const, response: originError };
  const result = await readFormDataBodyLimited(
    event.request,
    MAX_REQUEST_BYTES,
    'Arquivo muito grande. Tamanho máximo: 10 MB.'
  );
  if (!result.ok) return { ok: false as const, response: result.response };
  return { ok: true as const, form: result.formData };
}

export async function handleClientesIdDocumentosPost(event: RequestEvent) {
  try {
    const formResult = await lerFormulario(event);
    if (!formResult.ok) return formResult.response;
    const { client, user, scope, clienteId, filters } = await carregarContexto(event, 2);

    const campos = lerCampos(formResult.form);
    if (!campos.ok) return campos.response;
    const arquivo = await lerArquivo(formResult.form);
    if (!arquivo.ok) return arquivo.response;

    const { cliente, acompanhantes } = await carregarPessoas(client, clienteId);
    if (!cliente) return erro('Cliente não encontrado.', 404);
    const { acompanhante_id } = campos.campos;
    if (acompanhante_id && !acompanhantes.has(acompanhante_id)) {
      return erro('Acompanhante não pertence a este cliente.');
    }

    const dadosArquivo = arquivo.arquivo
      ? await gravarArquivo(client, clienteId, arquivo.arquivo)
      : {};
    const { data, error } = await client
      .from('cliente_documentos')
      .insert({
        ...campos.campos,
        ...dadosArquivo,
        cliente_id: clienteId,
        company_id: cliente.company_id || scope.companyId || null,
        created_by: user.id
      })
      .select(COLUNAS)
      .single();
    if (error) {
      if ('arquivo_path' in dadosArquivo) {
        await client.storage.from(CLIENTE_DOCUMENTOS_BUCKET).remove([dadosArquivo.arquivo_path]);
      }
      throw error;
    }
    const row = data as DocumentoRow;

    registrarLog(event, {
      userId: user.id,
      modulo: 'Clientes',
      acao: 'cliente_documento_salvo',
      detalhes: {
        cliente_id: clienteId,
        documento_id: row.id,
        acompanhante_id: row.acompanhante_id,
        tipo: row.tipo,
        arquivo: Boolean(row.arquivo_path)
      }
    });
    invalidateClientReadModels({ companyIds: filters.companyIds, userId: user.id });

    const nome = row.acompanhante_id
      ? acompanhantes.get(row.acompanhante_id) || 'Acompanhante'
      : String(cliente.nome || '').trim() || 'Cliente';
    return json(
      { item: paraTela(row, nome), message: 'Documento salvo.' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao salvar documento.');
  }
}

export async function handleClientesIdDocumentosDocumentoIdPatch(event: RequestEvent) {
  try {
    const formResult = await lerFormulario(event);
    if (!formResult.ok) return formResult.response;
    const { client, user, clienteId, filters } = await carregarContexto(event, 2);
    const atual = await carregarDocumento(client, clienteId, documentoIdDe(event));
    if (!atual) return erro('Documento não encontrado.', 404);

    const campos = lerCampos(formResult.form, atual);
    if (!campos.ok) return campos.response;
    const arquivo = await lerArquivo(formResult.form);
    if (!arquivo.ok) return arquivo.response;
    const removerArquivo = String(formResult.form.get('remover_arquivo') || '') === '1';

    const { cliente, acompanhantes } = await carregarPessoas(client, clienteId);
    const { acompanhante_id } = campos.campos;
    if (acompanhante_id && !acompanhantes.has(acompanhante_id)) {
      return erro('Acompanhante não pertence a este cliente.');
    }

    let dadosArquivo: Record<string, unknown> = {};
    if (arquivo.arquivo) {
      dadosArquivo = await gravarArquivo(client, clienteId, arquivo.arquivo);
    } else if (removerArquivo) {
      dadosArquivo = {
        arquivo_path: null,
        arquivo_nome: null,
        arquivo_mime: null,
        arquivo_bytes: null
      };
    }

    const { data, error } = await client
      .from('cliente_documentos')
      .update({ ...campos.campos, ...dadosArquivo })
      .eq('id', atual.id)
      .eq('cliente_id', clienteId)
      .select(COLUNAS)
      .single();
    if (error) {
      if (typeof dadosArquivo.arquivo_path === 'string') {
        await client.storage
          .from(CLIENTE_DOCUMENTOS_BUCKET)
          .remove([dadosArquivo.arquivo_path as string]);
      }
      throw error;
    }
    // Arquivo antigo só sai depois que a linha nova foi gravada.
    if (atual.arquivo_path && 'arquivo_path' in dadosArquivo) {
      await client.storage.from(CLIENTE_DOCUMENTOS_BUCKET).remove([atual.arquivo_path]);
    }
    const row = data as DocumentoRow;

    registrarLog(event, {
      userId: user.id,
      modulo: 'Clientes',
      acao: 'cliente_documento_salvo',
      detalhes: {
        cliente_id: clienteId,
        documento_id: row.id,
        acompanhante_id: row.acompanhante_id,
        tipo: row.tipo,
        arquivo: Boolean(row.arquivo_path)
      }
    });
    invalidateClientReadModels({ companyIds: filters.companyIds, userId: user.id });

    const nome = row.acompanhante_id
      ? acompanhantes.get(row.acompanhante_id) || 'Acompanhante'
      : String(cliente?.nome || '').trim() || 'Cliente';
    return json(
      { item: paraTela(row, nome), message: 'Documento atualizado.' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao atualizar documento.');
  }
}

export async function handleClientesIdDocumentosDocumentoIdDelete(event: RequestEvent) {
  try {
    const originError = rejectCrossOriginRequest(event.request);
    if (originError) return originError;
    const { client, user, clienteId, filters } = await carregarContexto(event, 2);
    const atual = await carregarDocumento(client, clienteId, documentoIdDe(event));
    if (!atual) return erro('Documento não encontrado.', 404);

    const { error } = await client
      .from('cliente_documentos')
      .delete()
      .eq('id', atual.id)
      .eq('cliente_id', clienteId);
    if (error) throw error;
    if (atual.arquivo_path) {
      await client.storage.from(CLIENTE_DOCUMENTOS_BUCKET).remove([atual.arquivo_path]);
    }

    registrarLog(event, {
      userId: user.id,
      modulo: 'Clientes',
      acao: 'cliente_documento_excluido',
      detalhes: {
        cliente_id: clienteId,
        documento_id: atual.id,
        acompanhante_id: atual.acompanhante_id,
        tipo: atual.tipo
      }
    });
    invalidateClientReadModels({ companyIds: filters.companyIds, userId: user.id });

    return json({ message: 'Documento excluído.' }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao excluir documento.');
  }
}

export async function handleClientesIdDocumentosDocumentoIdArquivoGet(event: RequestEvent) {
  try {
    const { client, user, clienteId } = await carregarContexto(event, 1);
    const atual = await carregarDocumento(client, clienteId, documentoIdDe(event));
    if (!atual || !atual.arquivo_path) return erro('Arquivo não encontrado.', 404);

    const { data, error } = await client.storage
      .from(CLIENTE_DOCUMENTOS_BUCKET)
      .download(atual.arquivo_path);
    if (error || !data) return erro('Arquivo não encontrado.', 404);

    registrarLog(event, {
      userId: user.id,
      modulo: 'Clientes',
      acao: 'cliente_documento_baixado',
      detalhes: { cliente_id: clienteId, documento_id: atual.id, tipo: atual.tipo }
    });

    const nome = String(atual.arquivo_nome || 'documento').replace(/["\r\n]/g, '');
    const baixar = event.url.searchParams.get('download') === '1';
    return new Response(data as BodyInit, {
      headers: {
        ...NO_STORE_HEADERS,
        'Content-Type': atual.arquivo_mime || 'application/octet-stream',
        'Content-Disposition': `${baixar ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(nome)}`,
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (err) {
    return toErrorResponse(err, 'Erro ao abrir documento.');
  }
}
