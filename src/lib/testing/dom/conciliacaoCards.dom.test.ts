import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { parseConciliacaoImportText } from '$lib/conciliacao/importParser';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('$lib/services/api', async (original) => ({
  ...(await original<typeof import('$lib/services/api')>()),
  apiGet: api.get,
  apiPost: api.post
}));

import Page from '../../../routes/(app)/financeiro/conciliacao/+page.svelte';

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('permite editar os valores da importação após selecionar o cartão', async () => {
  vi.stubGlobal('innerWidth', 375);
  api.get.mockResolvedValue({});
  api.post.mockResolvedValue({ matches: {} });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    flushSync();
    const importButton = [...target.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Importar'
    )!;
    importButton.click();
    flushSync();
    const textarea = target.querySelector<HTMLTextAreaElement>('#conciliacao-paste')!;
    textarea.value =
      'DOCUMENTO;DESCRICAO;VALOR_LANCAMENTOS;TAXAS\n12345;BAIXA DE RECIBO;1234,56;50,00';
    expect(parseConciliacaoImportText(textarea.value).linhas).toHaveLength(1);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    await vi.waitFor(() => expect(target.querySelector('tbody tr[aria-expanded]')).not.toBeNull());
    const row = target.querySelector<HTMLTableRowElement>('tbody tr[aria-expanded]')!;
    const cell = row.querySelector<HTMLTableCellElement>('td[data-label="Lançamentos"]')!;
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(cell.querySelector('.vtur-table-cell-preview')?.textContent).toBe('1.234,56');
    row.click();
    const input = cell.querySelector<HTMLInputElement>('input')!;
    input.value = '2000';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    row.click();
    flushSync();
    expect(cell.querySelector('.vtur-table-cell-preview')?.textContent).toBe('20,00');
  } finally {
    await unmount(app);
  }
});

it('Visão geral: o filtro de recibo da aba extraída continua filtrando a lista', async () => {
  vi.stubGlobal('innerWidth', 1280);
  const registros = [
    {
      id: 'r1',
      documento: '11111',
      status: 'BAIXA',
      descricao: 'BAIXA A',
      movimento_data: '2027-01-10',
      valor_lancamentos: 100,
      conciliado: true
    },
    {
      id: 'r2',
      documento: '22222',
      status: 'BAIXA',
      descricao: 'BAIXA B',
      movimento_data: '2027-01-11',
      valor_lancamentos: 200,
      conciliado: false
    }
  ];
  api.get.mockImplementation(async (path: string) =>
    path === '/api/v1/conciliacao/list'
      ? registros
      : path === '/api/v1/user/context'
        ? { company_id: 'e1', empresas: [{ id: 'e1', nome: 'Agência' }] }
        : {}
  );
  api.post.mockResolvedValue({});
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  const contador = () =>
    target.textContent
      ?.replace(/\s+/g, ' ')
      .match(/(\d+) de (\d+) registro/)
      ?.slice(1, 3);
  try {
    await vi.waitFor(() => expect(contador()).toEqual(['2', '2']));
    const busca = target.querySelector<HTMLInputElement>('#vg-documento')!;
    busca.value = '22222';
    busca.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    await vi.waitFor(() => expect(contador()).toEqual(['1', '2']));
  } finally {
    await unmount(app);
  }
});

it('Importação: trocar a data do movimento atualiza as linhas da prévia', async () => {
  vi.stubGlobal('innerWidth', 1280);
  api.get.mockResolvedValue({});
  api.post.mockResolvedValue({ matches: {} });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    flushSync();
    [...target.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Importar')!
      .click();
    flushSync();
    const textarea = target.querySelector<HTMLTextAreaElement>('#conciliacao-paste')!;
    textarea.value = 'DOCUMENTO;DESCRICAO;VALOR_LANCAMENTOS;TAXAS\n12345;BAIXA DE RECIBO;100,00;0';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    const celulaData = () => target.querySelector('td[data-label="Data"]')?.textContent?.trim();
    await vi.waitFor(() => expect(celulaData()).toBeTruthy());
    const data = target.querySelector<HTMLInputElement>('#conciliacao-import-movimento-date')!;
    data.value = '2027-03-15';
    data.dispatchEvent(new Event('input', { bubbles: true }));
    data.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    await vi.waitFor(() => expect(celulaData()).toBe('15/03/2027'));
  } finally {
    await unmount(app);
  }
});

it('Detalhes: editar o valor das taxas recalcula e vai no salvar', async () => {
  vi.stubGlobal('innerWidth', 1280);
  const registro = {
    id: 'r1',
    documento: '11111',
    status: 'BAIXA',
    descricao: 'BAIXA DE RECIBO',
    movimento_data: '2027-01-10',
    valor_lancamentos: 1000,
    valor_taxas: 100,
    conciliado: false,
    venda_id: 'v1',
    venda_recibo_id: 'rc1'
  };
  api.get.mockImplementation(async (path: string) =>
    path === '/api/v1/conciliacao/list' ? [registro] : {}
  );
  api.post.mockResolvedValue({});
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    await vi.waitFor(() => expect(target.querySelector('tr[role="button"]')).not.toBeNull());
    target.querySelector<HTMLTableRowElement>('tr[role="button"]')!.click();
    flushSync();
    const taxas = () => document.getElementById('conciliacao-valor-taxas') as HTMLInputElement;
    await vi.waitFor(() => expect(taxas()).not.toBeNull());
    expect(taxas().disabled).toBe(true);
    [...document.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Editar')!
      .click();
    flushSync();
    expect(taxas().disabled).toBe(false);
    const vendaRealAntes = (
      document.getElementById('conciliacao-valor-venda-real') as HTMLInputElement
    ).value;
    taxas().value = '25000';
    taxas().dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    const vendaRealDepois = (
      document.getElementById('conciliacao-valor-venda-real') as HTMLInputElement
    ).value;
    expect(vendaRealDepois).not.toBe(vendaRealAntes);
    [...document.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Salvar')!
      .click();
    await vi.waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        '/api/v1/conciliacao/assign',
        expect.objectContaining({ conciliacaoId: 'r1', valorTaxas: 250, vendaId: 'v1' })
      )
    );
  } finally {
    await unmount(app);
  }
});
