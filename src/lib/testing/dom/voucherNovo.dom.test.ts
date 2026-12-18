import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { readable } from 'svelte/store';

vi.mock('$app/stores', () => ({
  page: readable({ url: new URL('https://example.test/operacao/vouchers/novo?tipo=circuito') })
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('svelte/transition', async (importOriginal) => ({
  ...(await importOriginal<typeof import('svelte/transition')>()),
  fade: () => ({ duration: 0 }),
  slide: () => ({ duration: 0 })
}));
vi.mock('$lib/services/api', () => ({
  apiGet: vi.fn().mockResolvedValue({ company_id: 'empresa' }),
  apiPost: vi.fn(),
  apiFetch: vi.fn(),
  isCanceledApiError: () => false
}));

import NovoVoucher from '../../../routes/(app)/operacao/vouchers/novo/+page.svelte';
import { apiPost } from '$lib/services/api';

afterEach(() => document.body.replaceChildren());

function botao(target: HTMLElement, texto: string) {
  const b = [...target.querySelectorAll('button')].find((x) =>
    x.textContent?.replace(/\s+/g, ' ').trim().includes(texto)
  );
  expect(b, texto).toBeTruthy();
  b!.click();
  flushSync();
}
function digitar(target: HTMLElement, id: string, valor: string) {
  const el = target.querySelector<HTMLInputElement>('#' + id)!;
  expect(el, id).toBeTruthy();
  el.value = valor;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  flushSync();
}
it('voucher novo: as quatro etapas e o rascunho salvo', async () => {
  vi.mocked(apiPost).mockResolvedValue({ id: 'v1' });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(NovoVoucher, { target });
  try {
    await vi.waitFor(() => expect(target.querySelector('#voucher-nome')).not.toBeNull());
    digitar(target, 'voucher-nome', 'Circuito <Europa>');
    digitar(target, 'voucher-data-inicio', '2027-03-01');
    target
      .querySelector('#voucher-data-inicio')!
      .dispatchEvent(new Event('change', { bubbles: true }));
    digitar(target, 'voucher-data-fim', '2027-03-10');
    botao(target, 'Adicionar Passageiro');
    botao(target, 'Dia a Dia');
    botao(target, 'Adicionar Dia');
    botao(target, 'Hotéis');
    botao(target, 'Adicionar Hotel');
    botao(target, 'Extras');
    digitar(target, 'voucher-traslado-chegada-detalhes', 'Van no aeroporto');
    botao(target, 'Adicionar App');
    botao(target, 'Salvar Rascunho');
    await vi.waitFor(() => expect(apiPost).toHaveBeenCalled());
    const [rota, corpo] = vi.mocked(apiPost).mock.calls.at(-1) as [string, any];
    expect(rota).toBe('/api/v1/vouchers');
    const texto = JSON.stringify(corpo);
    expect(texto).toContain('Circuito <Europa>');
    expect(texto).toContain('Van no aeroporto');
    expect(texto).toContain('2027-03-01');
  } finally {
    await unmount(app);
  }
});
