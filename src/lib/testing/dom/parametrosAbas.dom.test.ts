import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const api = vi.hoisted(() => ({ fetch: vi.fn(), get: vi.fn() }));
const nav = vi.hoisted(() => ({ goto: vi.fn() }));
vi.mock('$app/navigation', async (original) => ({
  ...(await original<typeof import('$app/navigation')>()),
  goto: nav.goto
}));
vi.mock('$lib/services/api', async (original) => ({
  ...(await original<typeof import('$lib/services/api')>()),
  apiFetch: api.fetch,
  apiGet: api.get
}));
vi.mock('$lib/stores/permissoes', async () => {
  const { readable } = await import('svelte/store');
  return {
    permissoes: Object.assign(readable({ ready: true, isSystemAdmin: true }), { can: () => true })
  };
});

import Page from '../../../routes/(app)/parametros/+page.svelte';
import RegrasFinanceiro from '../../../routes/(app)/financeiro/regras/+page.svelte';
import Lgpd from '../../../routes/(app)/admin/lgpd/+page.svelte';
import TabsHarness from './harness/RoteiroTabsHarness.svelte';

// O painel de opções (bottom sheet) usa ResizeObserver, que o jsdom não tem.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('troca as abas próprias de LGPD pelo menu e carrega a seção selecionada', async () => {
  api.get.mockResolvedValue({ items: [], atividades: [] });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Lgpd, { target });
  try {
    flushSync();
    const select = target.querySelector('select')!;
    select.value = 'atividades';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    await vi.waitFor(() =>
      expect(api.get).toHaveBeenCalledWith(
        '/api/v1/lgpd/admin/atividades',
        undefined,
        expect.any(AbortSignal)
      )
    );
    expect(target.textContent).toContain('Atividades de Tratamento');
  } finally {
    await unmount(app);
  }
});

it('abre as ações de solicitações pendentes no mobile sem alterar as concluídas', async () => {
  vi.stubGlobal('innerWidth', 375);
  api.get.mockResolvedValue({
    items: [
      {
        id: '1',
        titular_nome: 'Pessoa pendente',
        titular_email: 'pendente@example.com',
        tipo: 'acesso',
        status: 'recebida',
        created_at: '2025-01-01',
        prazo_legal: '2025-02-01',
        prazo_vencido: false
      },
      {
        id: '2',
        titular_nome: 'Pessoa concluída',
        titular_email: 'concluida@example.com',
        tipo: 'acesso',
        status: 'concluida',
        created_at: '2025-01-01',
        prazo_legal: '2025-02-01',
        prazo_vencido: false
      }
    ]
  });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Lgpd, { target });
  try {
    await vi.waitFor(() => expect(target.querySelectorAll('tbody tr')).toHaveLength(2));
    const [pending, completed] = target.querySelectorAll<HTMLTableRowElement>('tbody tr');
    // Mobile: cartão sem botões; tocar abre o painel de opções do registro.
    expect(pending.querySelectorAll('button')).toHaveLength(0);
    expect(pending.getAttribute('data-opcoes')).toBe('true');
    expect(completed.hasAttribute('data-opcoes')).toBe(false);
    pending.click();
    flushSync();
    await vi.waitFor(() =>
      expect(document.querySelector('.vtur-row-options button')).not.toBeNull()
    );
    document.querySelector<HTMLButtonElement>('.vtur-row-options button')!.click();
    flushSync();
    expect(target.textContent).toContain('Responder Solicitação');
    // O selo de status é HTML sanitizado de forma assíncrona (DOMPurify).
    await vi.waitFor(() => expect(completed.textContent).toContain('Concluída'));
  } finally {
    await unmount(app);
  }
});

it('aciona a mesma navegação ao selecionar uma aba com callback no menu móvel', async () => {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(TabsHarness, { target });
  try {
    flushSync();
    const select = target.querySelector('select')!;
    select.value = 'hoteis';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    expect(target.querySelector('[data-testid="aba-atual"]')?.textContent).toBe('hoteis');
  } finally {
    await unmount(app);
  }
});

it('navega pelas abas de parâmetros pelo seletor e mantém a seleção sincronizada com as abas', async () => {
  api.fetch.mockResolvedValue({});
  api.get.mockResolvedValue({});
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    flushSync();
    const select = target.querySelector('select')!;
    expect([...select.options].map((option) => option.textContent?.trim())).toEqual([
      'Parâmetros do Sistema',
      'Regras de Comissão ↗',
      'Personalizar Menu'
    ]);
    // Regras de comissão têm um lugar só (Financeiro → Regras): a aba leva até lá.
    select.value = 'regras';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    expect(nav.goto).toHaveBeenCalledWith('/financeiro/regras');
    expect(target.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain(
      'Parâmetros do Sistema'
    );
    const menu = [...target.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((tab) =>
      tab.textContent?.includes('Personalizar Menu')
    )!;
    menu.click();
    flushSync();
    expect(select.value).toBe('personalizar');
    await vi.waitFor(() => expect(target.textContent).toContain('Resetar'));
  } finally {
    await unmount(app);
  }
});

it('mostra os valores das faixas e só libera edição após selecionar o cartão', async () => {
  vi.stubGlobal('innerWidth', 375);
  api.fetch.mockResolvedValue({});
  api.get.mockResolvedValue({});
  const target = document.createElement('div');
  document.body.appendChild(target);
  // Edição de faixas agora vive só em Financeiro → Regras.
  const app = mount(RegrasFinanceiro, { target });
  try {
    flushSync();
    const button = (label: string) =>
      [...target.querySelectorAll('button')].find((item) => item.textContent?.trim() === label)!;
    button('Nova Regra').click();
    flushSync();
    const type = target.querySelector('#regra-tipo');
    if (!(type instanceof HTMLSelectElement)) throw new Error('Campo de tipo não encontrado');
    type.value = 'ESCALONAVEL';
    type.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    button('+ Faixa PRE').click();
    flushSync();
    const row = target.querySelector<HTMLTableRowElement>('tbody tr[aria-expanded]')!;
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(row.querySelector('.vtur-table-cell-preview')?.textContent).toBe('PRE');
    row.click();
    expect(row.getAttribute('aria-expanded')).toBe('true');
    const input = row.querySelector<HTMLInputElement>('input[type="number"]')!;
    input.value = '42';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    row.click();
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(row.querySelectorAll('.vtur-table-cell-preview')[1].textContent).toBe('42');
  } finally {
    await unmount(app);
  }
});

it('Parâmetros do sistema: campos editados vão no salvar', async () => {
  vi.stubGlobal('innerWidth', 1280);
  api.get.mockResolvedValue({});
  api.fetch.mockImplementation(async (path: string, init?: { method?: string }) => {
    if (path === '/api/v1/parametros/sistema' && init?.method === 'POST') return { id: 'p1' };
    if (path === '/api/v1/parametros/sistema')
      return {
        params: {
          company_id: 'e1',
          usar_taxas_na_meta: false,
          foco_valor: 'bruto',
          conciliacao_regra_ativa: true,
          conciliacao_meta_atingida: 10
        },
        origem: 'banco'
      };
    return {};
  });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    await vi.waitFor(() =>
      expect(target.querySelector<HTMLInputElement>('#conciliacao-batida')?.value).toBe('10')
    );
    const rotulo = [...target.querySelectorAll('label')].find((l) =>
      l.textContent?.includes('Meta considera taxas')
    )!;
    const checkbox = document.getElementById(rotulo.htmlFor) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    checkbox.click();
    const select = document.getElementById('foco-valores') as unknown as HTMLSelectElement;
    select.value = 'liquido';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    const meta = target.querySelector<HTMLInputElement>('#conciliacao-batida')!;
    meta.value = '12.5';
    meta.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    [...target.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Salvar parâmetros'))!
      .click();
    await vi.waitFor(() =>
      expect(api.fetch).toHaveBeenCalledWith(
        '/api/v1/parametros/sistema',
        expect.objectContaining({
          method: 'POST',
          body: expect.objectContaining({
            usar_taxas_na_meta: true,
            foco_valor: 'liquido',
            conciliacao_meta_atingida: 12.5
          })
        })
      )
    );
  } finally {
    await unmount(app);
  }
});
