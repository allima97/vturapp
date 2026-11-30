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
  vendasGeograficasAtivas: false,
  modulosOperacionaisGeograficosAtivos: false,
  campoGeografico: () => ({})
}));
vi.mock('$app/stores', async () => {
  const { readable } = await import('svelte/store');
  return {
    page: readable({
      params: { id: 'venda-1' },
      url: new URL('https://vtur.app/vendas/nova')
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

import NovaVenda from '../../../routes/(app)/vendas/nova/+page.svelte';

const base = {
  user: { id: 'vendedor', can_assign_vendedor: false },
  clientes: [{ id: 'cliente', nome: 'Cliente Teste' }],
  cidades: [{ id: 'lisboa', nome: 'Lisboa' }],
  produtos: [{ id: 'produto', nome: 'Produto', tipo_produto: 'tipo', todas_as_cidades: true }],
  tipos: [{ id: 'tipo', nome: 'Tipo' }],
  tiposPacote: [{ id: 'tp', nome: 'Pacote' }],
  formasPagamento: [{ id: 'pix', nome: 'PIX' }]
};

afterEach(() => {
  vi.clearAllMocks();
  document.body.replaceChildren();
});

function click(target: HTMLElement, text: string) {
  const button = [...target.querySelectorAll('button')].find((item) =>
    item.textContent?.includes(text)
  );
  expect(button, `Botão ${text}`).toBeTruthy();
  button!.click();
  flushSync();
}

function digitar(target: HTMLElement, id: string, value: string) {
  const input = target.querySelector<HTMLInputElement>(`#${id}`)!;
  expect(input).toBeTruthy();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  flushSync();
}

function escolher(target: HTMLElement, id: string, value: string) {
  const el = target.querySelector(`#${id}`) as unknown as HTMLSelectElement;
  expect(el, `#${id}`).toBeTruthy();
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  flushSync();
}

it('venda nova: as três etapas enviam o que foi preenchido', async () => {
  mocks.get.mockResolvedValue(base);
  mocks.fetch.mockResolvedValue({});
  mocks.post.mockResolvedValue({ venda_id: 'nova-1' });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(NovaVenda, { target });
  try {
    await vi.waitFor(() => expect(target.querySelector('#venda-nova-cliente')).toBeTruthy());
    const cliente = target.querySelector<HTMLInputElement>('#venda-nova-cliente')!;
    cliente.dispatchEvent(new Event('focus'));
    digitar(target, 'venda-nova-cliente', 'Cliente');
    await vi.waitFor(() => expect(target.textContent).toContain('Cliente Teste'));
    click(target, 'Cliente Teste');
    target.querySelector('#venda-nova-cidade')!.dispatchEvent(new Event('focus'));
    digitar(target, 'venda-nova-cidade', 'Lis');
    await vi.waitFor(() => expect(target.textContent).toContain('Lisboa'));
    click(target, 'Lisboa');
    digitar(target, 'venda-nova-data-venda', '2026-11-09');
    digitar(target, 'venda-nova-data-embarque', '2026-11-20');
    digitar(target, 'venda-nova-data-final', '2026-11-25');
    click(target, 'Recibos');
    await vi.waitFor(() =>
      expect(target.querySelector('#venda-nova-recibo-numero-0')).toBeTruthy()
    );
    escolher(target, 'venda-nova-recibo-tipo-0', 'tipo');
    escolher(target, 'venda-nova-recibo-produto-0', 'produto');
    digitar(target, 'venda-nova-recibo-numero-0', 'REC-123');
    escolher(target, 'venda-nova-recibo-pacote-0', 'Pacote');
    digitar(target, 'venda-nova-recibo-inicio-0', '2026-11-20');
    digitar(target, 'venda-nova-recibo-fim-0', '2026-11-25');
    digitar(target, 'venda-nova-recibo-total-0', '1500');
    click(target, 'Forma de pagamento');
    if (!target.querySelector('#venda-nova-pagamento-forma-0'))
      throw new Error(
        'etapa 3 não abriu: ' +
          [...target.querySelectorAll('[role="alert"], .text-red-600')]
            .map((e) => e.textContent?.trim())
            .join(' | ') +
          ' toast:' +
          JSON.stringify(mocks.error.mock.calls)
      );
    await vi.waitFor(() =>
      expect(target.querySelector('#venda-nova-pagamento-forma-0')).toBeTruthy()
    );
    escolher(target, 'venda-nova-pagamento-forma-0', 'pix');
    digitar(target, 'venda-nova-pagamento-total-0', '1500');
    target
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await vi
      .waitFor(() => expect(mocks.post).toHaveBeenCalled(), { timeout: 2000 })
      .catch(() => {
        throw new Error(
          'não enviou: ' +
            [...target.querySelectorAll('.text-red-600, .text-red-500, [role="alert"]')]
              .map((e) => e.textContent?.trim())
              .join(' | ') +
            ' toast:' +
            JSON.stringify(mocks.error.mock.calls)
        );
      });
    const [rota, payload] = mocks.post.mock.calls[0] as [string, any];
    expect(rota).toBe('/api/v1/vendas/create');
    expect(payload.venda).toMatchObject({
      cliente_id: 'cliente',
      vendedor_id: 'vendedor',
      data_embarque: '2026-11-20'
    });
    expect(payload.recibos[0]).toMatchObject({
      numero_recibo: 'REC-123',
      tipo_produto_id: 'tipo',
      produto_resolvido_id: 'produto',
      destino_cidade_id: 'lisboa',
      tipo_pacote: 'Pacote',
      data_fim: '2026-11-25',
      valor_total: '15.00' // o campo de dinheiro lê os dígitos como centavos
    });
    expect(payload.pagamentos[0].forma_pagamento_id).toBe('pix');
  } finally {
    await unmount(app);
  }
});
