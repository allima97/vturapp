// Migrado para Hono de src/routes/api/v1/dashboard/aniversariantes/+server.ts — corpo IDÊNTICO ao original
// (só nome/assinatura do handler e caminhos de import mudaram). Ver src/lib/server/api/app.ts.
import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import {
  getAdminClient,
  requireAuthenticatedUser,
  resolveAccessibleClientIds,
  resolveScopedCompanyIds,
  resolveUserScope,
  toErrorResponse
} from '$lib/server/v1';
import { resolveCompanyClienteIds } from '$lib/server/clientes';
import { addDaysISODate, parseISODateParts, todayISODateLocal } from '$lib/date';
import {
  buildReadModelCacheKey,
  getCachedReadModel,
  READ_MODEL_TAGS,
  scopeCacheTags
} from '$lib/server/readModelCache';
import { DYNAMIC_READ_HEADERS } from '$lib/server/httpCache';
import { chunkArray } from '$lib/utils/array';

type ClienteAniversarianteRow = {
  id: string;
  nome: string | null;
  nascimento: string | null;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
};

type AcompanhanteAniversarianteRow = {
  id: string;
  cliente_id: string | null;
  nome_completo: string | null;
  data_nascimento: string | null;
  telefone: string | null;
};

type AniversarianteItem = {
  id: string;
  nome: string | null;
  nascimento: string | null;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  aniversario_hoje: boolean;
  pessoa_tipo: 'cliente' | 'acompanhante';
  cliente_id: string | null;
  /** Para acompanhantes: nome do cliente principal ("Acompanhante de ..."). */
  cliente_nome: string | null;
};

/** Extrai mês (1–12) e dia (1–31) de uma string "YYYY-MM-DD" sem criar Date,
 *  evitando qualquer problema de timezone/DST. */
function extractMonthDay(nascimento: string | null): { month: number; day: number } | null {
  if (!nascimento) return null;
  const m = String(nascimento)
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return { month: Number(m[2]), day: Number(m[3]) };
}

function isBirthdayInRange(nascimento: string | null, diasAfrente = 30): boolean {
  const parts = extractMonthDay(nascimento);
  if (!parts) return false;

  const hojeIso = todayISODateLocal();

  for (let i = 0; i <= diasAfrente; i++) {
    const check = parseISODateParts(addDaysISODate(hojeIso, i));
    if (check && parts.month === check.month && parts.day === check.day) {
      return true;
    }
  }
  return false;
}

function isToday(nascimento: string | null): boolean {
  const parts = extractMonthDay(nascimento);
  if (!parts) return false;
  const hoje = parseISODateParts(todayISODateLocal());
  return Boolean(hoje && parts.month === hoje.month && parts.day === hoje.day);
}

function clampIntParam(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export async function handleDashboardAniversariantesGet(event: RequestEvent) {
  try {
    const client = getAdminClient();
    const user = await requireAuthenticatedUser(event);
    const scope = await resolveUserScope(client, user.id);

    const { searchParams } = event.url;
    const diasAfrente = Math.min(90, Math.max(1, Number(searchParams.get('dias') || 30)));
    const hasExplicitLimit = searchParams.has('limit');
    const outputLimit = clampIntParam(searchParams.get('limit'), 500, 1, 500);
    const companyIds = resolveScopedCompanyIds(scope, searchParams.get('company_id'));
    const vazio = () =>
      json({ items: [], hoje: 0, proximos: 0 }, { headers: DYNAMIC_READ_HEADERS });

    // Quais clientes entram na lista. null = todos (administrador sem filtro de empresa).
    // Os acompanhantes vêm pelo cliente a que pertencem, não pela empresa gravada neles:
    // acompanhantes sem empresa (ou de cliente sem empresa) também aparecem.
    let modoEscopo: 'todos' | 'individual' | 'vendedor' | 'empresa';
    let clienteIdsEscopo: string[] | null;

    if (scope.usoIndividual) {
      // Uso individual: não há empresa; valem os clientes do próprio usuário.
      modoEscopo = 'individual';
      clienteIdsEscopo = await resolveAccessibleClientIds(client, {
        companyIds,
        vendedorIds: [user.id]
      });
    } else if (scope.isVendedor) {
      if (companyIds.length === 0) return vazio();
      modoEscopo = 'vendedor';
      const clienteRows = await getCachedReadModel<Array<{ cliente_id?: string | null }>>({
        key: buildReadModelCacheKey('dashboard:aniversariantes-vendedor-clientes', {
          userId: user.id,
          companyIds
        }),
        tags: [
          READ_MODEL_TAGS.sales,
          READ_MODEL_TAGS.dashboard,
          ...scopeCacheTags({ companyIds, userId: user.id, vendedorIds: [user.id] })
        ],
        ttlMs: 300_000,
        staleTtlMs: 1_800_000,
        loader: async () => {
          const rows = await Promise.all(
            chunkArray(companyIds).map(async (companyBatch) => {
              const { data, error } = await client
                .from('vendas')
                .select('cliente_id')
                .eq('vendedor_id', user.id)
                .not('cliente_id', 'is', null)
                .in('company_id', companyBatch)
                .limit(5000);
              if (error) throw error;
              return (data || []) as Array<{ cliente_id?: string | null }>;
            })
          );
          return rows.flat();
        }
      });
      clienteIdsEscopo = Array.from(
        new Set(
          (clienteRows || []).map((row) => String(row?.cliente_id || '').trim()).filter(Boolean)
        )
      );
    } else if (companyIds.length > 0) {
      // Mesmos clientes da tela Clientes (inclui os ligados à empresa por clientes_company).
      modoEscopo = 'empresa';
      clienteIdsEscopo = await resolveCompanyClienteIds(client, companyIds);
    } else if (scope.isAdmin) {
      modoEscopo = 'todos';
      clienteIdsEscopo = null;
    } else {
      return vazio();
    }

    if (clienteIdsEscopo && clienteIdsEscopo.length === 0) return vazio();

    const escopoIds = clienteIdsEscopo;
    const lotesClientes = escopoIds ? chunkArray(escopoIds) : [null];
    const chaveEscopo = {
      modo: modoEscopo,
      companyIds,
      userId: modoEscopo === 'individual' || modoEscopo === 'vendedor' ? user.id : null
    };
    const tagsEscopo = [
      READ_MODEL_TAGS.clients,
      READ_MODEL_TAGS.dashboard,
      ...scopeCacheTags({
        companyIds,
        userId: user.id,
        vendedorIds: modoEscopo === 'vendedor' ? [user.id] : []
      })
    ];

    const [clientes, acompanhantes] = await Promise.all([
      getCachedReadModel<ClienteAniversarianteRow[]>({
        key: buildReadModelCacheKey('dashboard:aniversariantes-clientes-v2', chaveEscopo),
        tags: tagsEscopo,
        ttlMs: 300_000,
        staleTtlMs: 1_800_000,
        loader: async () => {
          const batchRows = await Promise.all(
            lotesClientes.map(async (lote) => {
              let q = client
                .from('clientes')
                .select('id, nome, nascimento, telefone, whatsapp, email')
                .not('nascimento', 'is', null)
                .limit(2000);
              if (lote) q = q.in('id', lote);
              const { data, error } = await q;
              if (error) throw error;
              return (data || []) as ClienteAniversarianteRow[];
            })
          );
          return batchRows.flat();
        }
      }),
      getCachedReadModel<AcompanhanteAniversarianteRow[]>({
        key: buildReadModelCacheKey('dashboard:aniversariantes-acompanhantes-v2', chaveEscopo),
        tags: tagsEscopo,
        ttlMs: 300_000,
        staleTtlMs: 1_800_000,
        loader: async () => {
          const batchRows = await Promise.all(
            lotesClientes.map(async (lote) => {
              let q = client
                .from('cliente_acompanhantes')
                .select('id, cliente_id, nome_completo, data_nascimento, telefone')
                .eq('ativo', true)
                .not('data_nascimento', 'is', null)
                .limit(4000);
              if (lote) q = q.in('cliente_id', lote);
              const { data, error } = await q;
              if (error) throw error;
              return (data || []) as AcompanhanteAniversarianteRow[];
            })
          );
          return batchRows.flat();
        }
      })
    ]);

    function getNextBirthdayMs(nascimento: string | null, hojeMs: number, hojeYear: number) {
      const birth = parseISODateParts(nascimento);
      if (!birth) return Number.POSITIVE_INFINITY;
      let nextMs = Date.UTC(hojeYear, birth.month - 1, birth.day);
      if (nextMs < hojeMs) nextMs = Date.UTC(hojeYear + 1, birth.month - 1, birth.day);
      return nextMs;
    }

    const hoje = parseISODateParts(todayISODateLocal());
    const hojeMs = hoje ? Date.UTC(hoje.year, hoje.month - 1, hoje.day) : 0;
    const hojeYear = hoje?.year ?? new Date().getFullYear();

    const clientesAniv = (clientes || [])
      .filter((c) => isBirthdayInRange(c.nascimento, diasAfrente))
      .map(
        (c): AniversarianteItem => ({
          id: c.id,
          nome: c.nome,
          nascimento: c.nascimento,
          telefone: c.telefone,
          whatsapp: c.whatsapp,
          email: null as string | null,
          aniversario_hoje: isToday(c.nascimento),
          pessoa_tipo: 'cliente' as const,
          cliente_id: c.id as string | null,
          cliente_nome: null
        })
      );

    const acompanhantesAniv = (acompanhantes || [])
      .filter((a) => isBirthdayInRange(a.data_nascimento, diasAfrente))
      .map(
        (a): AniversarianteItem => ({
          id: a.id,
          nome: a.nome_completo,
          nascimento: a.data_nascimento,
          telefone: a.telefone,
          whatsapp: null as string | null,
          email: null as string | null,
          aniversario_hoje: isToday(a.data_nascimento),
          pessoa_tipo: 'acompanhante' as const,
          cliente_id: a.cliente_id as string | null,
          cliente_nome: null
        })
      );

    // Nome do cliente principal de cada acompanhante, para a tela mostrar de quem é.
    const nomesPrincipais = new Map<string, string>();
    for (const c of clientes || []) {
      if (c.id && c.nome) nomesPrincipais.set(c.id, c.nome);
    }
    const principaisFaltando = Array.from(
      new Set(
        acompanhantesAniv
          .map((a) => String(a.cliente_id || '').trim())
          .filter((id) => id && !nomesPrincipais.has(id))
      )
    );
    if (principaisFaltando.length > 0) {
      const lotes = await Promise.all(
        chunkArray(principaisFaltando).map(async (lote) => {
          const { data, error } = await client.from('clientes').select('id, nome').in('id', lote);
          if (error) throw error;
          return (data || []) as Array<{ id: string; nome: string | null }>;
        })
      );
      for (const row of lotes.flat()) {
        if (row.id && row.nome) nomesPrincipais.set(row.id, row.nome);
      }
    }
    for (const a of acompanhantesAniv) {
      a.cliente_nome = a.cliente_id ? nomesPrincipais.get(a.cliente_id) || null : null;
    }

    const aniversariantesFiltrados = [...clientesAniv, ...acompanhantesAniv].sort(
      (a, b) =>
        getNextBirthdayMs(a.nascimento, hojeMs, hojeYear) -
        getNextBirthdayMs(b.nascimento, hojeMs, hojeYear)
    );

    const aniversariantes = hasExplicitLimit
      ? aniversariantesFiltrados.slice(0, outputLimit)
      : aniversariantesFiltrados;
    const hojeCount = aniversariantesFiltrados.reduce(
      (total, a) => total + (a.aniversario_hoje ? 1 : 0),
      0
    );

    return json(
      {
        items: aniversariantes,
        hoje: hojeCount,
        proximos: aniversariantesFiltrados.length
      },
      { headers: DYNAMIC_READ_HEADERS }
    );
  } catch (err) {
    return toErrorResponse(err, 'Erro ao carregar aniversariantes.');
  }
}
