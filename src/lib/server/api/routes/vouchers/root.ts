// Migrado para Hono de src/routes/api/v1/vouchers/+server.ts — corpo IDÊNTICO ao original
// (só nome/assinatura do handler e caminhos de import mudaram). Ver src/lib/server/api/app.ts.
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import {
  ensureModuloAccess,
  getAdminClient,
  isUuid,
  logServerError,
  requireAuthenticatedUser,
  resolveScopedCompanyIds,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';
import { DYNAMIC_READ_HEADERS, NO_STORE_HEADERS } from '$lib/server/httpCache';
import { readJsonBodyLimited, rejectCrossOriginRequest } from '$lib/server/requestGuards';
import { chunkArray, QUERY_IN_BATCH_SIZE } from '$lib/utils/array';
import { complementarListaOperacional } from '$lib/server/destinoOperacional';
import { isIndividualVoucherScope } from './scope';
import { validarVinculoVenda } from '$lib/server/vendaVinculo';

const MAX_VOUCHER_BODY_BYTES = 512 * 1024;

type VoucherListRow = {
  id: string | null;
  updated_at: string | null;
  [key: string]: unknown;
};

type VoucherDiaDraft = {
  dia_numero?: number | null;
  titulo?: string | null;
  descricao?: string | null;
  data_referencia?: string | null;
  cidade?: string | null;
  destino_geografico_id?: string | null;
};

type VoucherHotelDraft = {
  cidade?: string | null;
  destino_geografico_id?: string | null;
  hotel?: string | null;
  endereco?: string | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  noites?: number | null;
  telefone?: string | null;
  contato?: string | null;
  status?: string | null;
  observacao?: string | null;
};

type VoucherCreateBody = {
  provider?: string | null;
  nome?: string | null;
  codigo_sistema?: string | null;
  codigo_fornecedor?: string | null;
  reserva_online?: string | null;
  passageiros?: string | null;
  tipo_acomodacao?: string | null;
  operador?: string | null;
  resumo?: string | null;
  extra_data?: Record<string, unknown> | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  ativo?: boolean;
  viagem_id?: string | null;
  venda_id?: string | null;
  venda_recibo_id?: string | null;
  dias?: VoucherDiaDraft[];
  hoteis?: VoucherHotelDraft[];
};

export async function handleVouchersGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    if (!scope.isAdmin) {
      ensureModuloAccess(
        scope,
        ['operacao_vouchers', 'vouchers', 'operacao'],
        1,
        'Sem acesso a Vouchers.'
      );
    }

    const companyIds = resolveScopedCompanyIds(scope, event.url.searchParams.get('company_id'));

    const buildQuery = (companyIdsFilter?: string[]) => {
      let query = client
        .from('vouchers')
        .select(
          `
          id, company_id, provider, nome, codigo_sistema, codigo_fornecedor,
          reserva_online, passageiros, tipo_acomodacao, operador, resumo,
          data_inicio, data_fim, ativo, extra_data, created_at, updated_at,
          voucher_dias(id, dia_numero, titulo, descricao, data_referencia, cidade, ordem),
          voucher_hoteis(id, cidade, hotel, endereco, data_inicio, data_fim, noites, telefone, contato, status, observacao, ordem)
        `
        )
        .order('updated_at', { ascending: false })
        .limit(500);

      if (isIndividualVoucherScope(scope)) {
        query = query.is('company_id', null).eq('created_by', user.id);
      } else if (companyIdsFilter && companyIdsFilter.length > 0)
        query = query.in('company_id', companyIdsFilter);
      return query;
    };

    const fetchItems = async () => {
      if (companyIds.length <= QUERY_IN_BATCH_SIZE) {
        const { data, error } = await buildQuery(companyIds);
        if (error) throw error;
        return data || [];
      }

      const rows: VoucherListRow[] = [];
      for (const batch of chunkArray(companyIds)) {
        const { data, error } = await buildQuery(batch);
        if (error) throw error;
        rows.push(...(data || []));
      }

      const rowsById = new Map<string, VoucherListRow>();
      for (const row of rows) {
        rowsById.set(String(row?.id || ''), row);
      }

      return Array.from(rowsById.values())
        .sort((left, right) =>
          String(right?.updated_at || '').localeCompare(String(left?.updated_at || ''))
        )
        .slice(0, 500);
    };

    return json({ success: true, items: await fetchItems() }, { headers: DYNAMIC_READ_HEADERS });
  } catch (err: unknown) {
    return toErrorResponse(err, 'Erro ao carregar vouchers.');
  }
}

export async function handleVouchersPost(event: RequestEvent) {
  try {
    const originError = rejectCrossOriginRequest(event.request);
    if (originError) return originError;
    const bodyResult = await readJsonBodyLimited(event.request, MAX_VOUCHER_BODY_BYTES);
    if (!bodyResult.ok) return bodyResult.response;

    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    if (!scope.isAdmin) {
      ensureModuloAccess(
        scope,
        ['operacao_vouchers', 'vouchers', 'operacao'],
        2,
        'Sem permissão para criar vouchers.'
      );
    }

    const body: VoucherCreateBody =
      bodyResult.data && typeof bodyResult.data === 'object'
        ? (bodyResult.data as VoucherCreateBody)
        : {};
    const companyId = isIndividualVoucherScope(scope) ? null : scope.companyId;
    if (!companyId && !isIndividualVoucherScope(scope)) {
      return json(
        { error: 'Selecione uma empresa para criar o voucher.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    let viagemId: string | null = null;
    const requestedViagemId = String(body.viagem_id || '').trim();
    if (requestedViagemId) {
      if (!isUuid(requestedViagemId)) {
        return json({ error: 'Viagem inválida.' }, { status: 400, headers: NO_STORE_HEADERS });
      }
      const { data: viagemScope, error: viagemError } = await client
        .from('viagens')
        .select('id, company_id')
        .eq('id', requestedViagemId)
        .maybeSingle();
      if (viagemError) throw viagemError;
      if (!companyId || !viagemScope || viagemScope.company_id !== companyId) {
        return json(
          { error: 'Viagem não encontrada ou fora do escopo.' },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }
      viagemId = viagemScope.id;
    }

    const vinculo = await validarVinculoVenda(
      event.platform?.env?.DB,
      companyId,
      body.venda_id,
      body.venda_recibo_id
    );
    if (!vinculo.ok)
      return json({ error: vinculo.error }, { status: vinculo.status, headers: NO_STORE_HEADERS });

    const { data: voucher, error: voucherError } = await client
      .from('vouchers')
      .insert([
        {
          company_id: companyId,
          created_by: user.id,
          viagem_id: viagemId,
          venda_id: vinculo.venda_id,
          venda_recibo_id: vinculo.venda_recibo_id,
          provider: body.provider || 'special_tours',
          nome: String(body.nome || '').trim(),
          codigo_sistema: body.codigo_sistema || null,
          codigo_fornecedor: body.codigo_fornecedor || null,
          reserva_online: body.reserva_online || null,
          passageiros: body.passageiros || null,
          tipo_acomodacao: body.tipo_acomodacao || null,
          operador: body.operador || null,
          resumo: body.resumo || null,
          extra_data: body.extra_data || {},
          data_inicio: body.data_inicio || null,
          data_fim: body.data_fim || null,
          ativo: body.ativo !== false
        }
      ])
      .select('id')
      .single();

    if (voucherError) throw voucherError;

    if (Array.isArray(body.dias) && body.dias.length > 0) {
      const diasPreparados = await complementarListaOperacional(
        body.dias,
        event.platform?.env?.DB,
        event.platform?.env?.GEO_DB,
        'cidade'
      );
      if (!diasPreparados.ok)
        return json(
          { error: diasPreparados.error },
          { status: diasPreparados.status, headers: NO_STORE_HEADERS }
        );
      const diasPayload = diasPreparados.itens.map((dia, index) => ({
        voucher_id: voucher.id,
        dia_numero: dia.dia_numero || index + 1,
        titulo: dia.titulo || null,
        descricao: String(dia.descricao || ''),
        data_referencia: dia.data_referencia || null,
        cidade: dia.cidade || null,
        ...(dia.destino_geografico_id ? { destino_geografico_id: dia.destino_geografico_id } : {}),
        ordem: index
      }));
      const { error: diasError } = await client.from('voucher_dias').insert(diasPayload);
      if (diasError) logServerError('[vouchers POST] Erro ao inserir dias', diasError);
    }

    if (Array.isArray(body.hoteis) && body.hoteis.length > 0) {
      const hoteisPreparados = await complementarListaOperacional(
        body.hoteis,
        event.platform?.env?.DB,
        event.platform?.env?.GEO_DB,
        'cidade'
      );
      if (!hoteisPreparados.ok)
        return json(
          { error: hoteisPreparados.error },
          { status: hoteisPreparados.status, headers: NO_STORE_HEADERS }
        );
      const hoteisPayload = hoteisPreparados.itens.map((hotel, index) => ({
        voucher_id: voucher.id,
        cidade: String(hotel.cidade || ''),
        ...(hotel.destino_geografico_id
          ? { destino_geografico_id: hotel.destino_geografico_id }
          : {}),
        hotel: String(hotel.hotel || ''),
        endereco: hotel.endereco || null,
        data_inicio: hotel.data_inicio || null,
        data_fim: hotel.data_fim || null,
        noites: hotel.noites ?? null,
        telefone: hotel.telefone || null,
        contato: hotel.contato || null,
        status: hotel.status || null,
        observacao: hotel.observacao || null,
        ordem: index
      }));
      const { error: hoteisError } = await client.from('voucher_hoteis').insert(hoteisPayload);
      if (hoteisError) logServerError('[vouchers POST] Erro ao inserir hoteis', hoteisError);
    }

    return json({ success: true, item: { id: voucher.id } }, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    return toErrorResponse(err, 'Erro ao criar voucher.');
  }
}
