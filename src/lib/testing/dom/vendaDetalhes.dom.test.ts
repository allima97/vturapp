import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  fetch: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  goto: vi.fn(),
  error: vi.fn()
}));
vi.mock('$lib/config/destinosGeograficos', () => ({
  vendasGeograficasAtivas: true,
  modulosOperacionaisGeograficosAtivos: false,
  campoGeografico: () => ({})
}));
vi.mock('$app/stores', async () => {
  const { readable } = await import('svelte/store');
  return {
    page: readable({
      params: { id: 'venda-1' },
      url: new URL('https://vtur.app/vendas/venda-1/editar')
    })
  };
});
vi.mock('$app/navigation', () => ({ goto: mocks.goto }));
vi.mock('$lib/services/session', () => ({ ensureServerSessionCookie: vi.fn() }));
vi.mock('$lib/services/api', () => ({
  apiGet: mocks.get,
  apiFetch: mocks.fetch,
  apiPost: mocks.post,
  apiPatch: mocks.patch,
  isCanceledApiError: () => false,
  ApiError: class extends Error {}
}));
vi.mock('$lib/stores/ui', () => ({
  toast: { error: mocks.error, success: vi.fn(), warning: vi.fn() }
}));
vi.mock('$lib/stores/permissoes', async () => {
  const { readable } = await import('svelte/store');
  return { permissoes: readable({ ready: true, isSystemAdmin: true }) };
});
import DetalhesVenda from '../../../routes/(app)/vendas/[id]/+page.svelte';

const venda = {
  id: 'venda-1',
  codigo: 'V-001',
  status: 'confirmada',
  cancelada: false,
  conciliado: false,
  data_venda: '2026-11-09',
  data_embarque: '2026-11-20',
  data_final: '2026-11-25',
  vendedor: { nome_completo: 'Ana <Souza>' },
  cliente: { nome: 'Cliente & Cia', email: 'c@x.com', telefone: '11 9' },
  valor_total: 3000,
  valor_taxas: 120,
  valor_total_pago: 2500,
  notas: 'Obs <b>importante</b>',
  destino_cidade: { nome: 'Lisboa' },
  recibos: [
    {
      id: 'r1',
      numero_recibo: '101',
      valor_total: 2000,
      data_inicio: '2026-11-20',
      data_fim: '2026-11-25',
      tipo_pacote: 'Pacote',
      produto: { nome: 'Pacote Europa' },
      destino_cidade: { nome: 'Lisboa' },
      tipo_produtos: { nome: 'Pacote', tipo: 'pacote' }
    },
    {
      id: 'r2',
      numero_recibo: '102',
      valor_total: 1000,
      produto: { nome: 'Seguro' },
      tipo_produtos: { nome: 'Seguro', tipo: 'seguro' }
    }
  ],
  pagamentos: [
    { valor_total: 1500, forma_nome: 'PIX', parcelas_qtd: 1, paga_comissao: true },
    {
      valor_total: 1000,
      forma_pagamento: { nome: 'Cartão' },
      parcelas_qtd: 10,
      operacao: 'Crédito',
      paga_comissao: false
    }
  ]
};
const ranking = {
  recibos: [
    {
      recibo_id: 'r1',
      numero_recibo: '101',
      provisorio: false,
      conciliacao_status: 'conciliado',
      tem_conciliacao: true,
      valor_ranking_efetivo: 1800,
      venda_valor_total: 2000,
      conc_valor_ranking: 1800,
      ranking_produto_nome: 'Pacotes',
      diverge: true,
      divergencia_valor: -200,
      diverge_taxas: true,
      divergencia_taxas: 15,
      rateio: {
        percentual_origem: 60,
        percentual_destino: 40,
        vendedor_destino: { nome_completo: 'Bia' }
      },
      conc_meta: {
        valor_lancamentos: 2000,
        valor_descontos: 100,
        valor_abatimentos: 50,
        valor_nao_comissionavel: 50
      }
    },
    {
      recibo_id: 'r2',
      numero_recibo: '102',
      provisorio: true,
      valor_ranking_efetivo: 1000,
      venda_valor_total: 1000,
      is_seguro_viagem: true,
      divergencia_valor: null,
      divergencia_taxas: null
    }
  ],
  totais: {
    algum_provisorio: true,
    algum_diverge: true,
    valor_ranking_efetivo: 2800,
    divergencia_total: -200,
    divergencia_taxas_total: 15
  }
};

it('detalhes da venda: cards de recibos, pagamentos, resumo e ranking', async () => {
  vi.stubGlobal('innerWidth', 1280);
  mocks.fetch.mockResolvedValue(venda);
  mocks.get.mockImplementation(async (path: string) =>
    path.endsWith('/ranking-recibos')
      ? ranking
      : path.endsWith('/cadastro-base')
        ? { produtos: [], cidades: [], tiposPacote: [] }
        : {}
  );
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(DetalhesVenda, { target });
  try {
    await vi.waitFor(() => expect(target.textContent).toContain('Pacotes'));
    const texto = target.textContent!.replace(/\s+/g, ' ');
    // recibos e pagamentos
    expect(texto).toMatch(/101.*Lisboa.*20\/11\/2026 - 25\/11\/2026.*2\.000,00/);
    expect(texto).toContain('PIX');
    expect(texto).toContain('Cartão');
    // ranking: rateio e divergência
    expect(texto).toContain('Bia');
    expect(texto).toMatch(/Diferença: R\$\s?200,00\s*\(conciliação menor\)/);
    // textos do usuário escapados
    expect(target.innerHTML).toContain('Cliente &amp; Cia');
    expect(target.innerHTML).not.toContain('<b>importante</b>');
  } finally {
    await unmount(app);
  }
});
