import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { readable } from 'svelte/store';

vi.mock('$app/stores', () => ({
  page: readable({ url: new URL('https://example.test/operacao/vouchers/novo?viagem_id=v9') })
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$lib/services/api', () => ({
  apiGet: vi.fn().mockResolvedValue({}),
  apiPost: vi.fn(),
  apiFetch: vi.fn(),
  isCanceledApiError: () => false
}));

import NovoVoucher from '../../../routes/(app)/operacao/vouchers/novo/+page.svelte';
import { goto } from '$app/navigation';

afterEach(() => document.body.replaceChildren());

function botao(target: HTMLElement, texto: string) {
  const b = [...target.querySelectorAll('button')].find(
    (x) => x.querySelector('.font-semibold')?.textContent?.trim() === texto
  );
  expect(b, texto).toBeTruthy();
  b!.click();
  flushSync();
}

it('novo voucher começa pela escolha do tipo e leva cada tipo à sua tela', async () => {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(NovoVoucher, { target });
  try {
    await vi.waitFor(() => expect(target.textContent).toContain('Qual voucher você vai emitir?'));
    for (const tipo of [
      'Hotel',
      'Circuito',
      'Passagem Aérea',
      'Ticket de trem',
      'Passeios',
      'Ingressos',
      'Seguro Viagem'
    ])
      expect(target.textContent).toContain(tipo);
    expect(target.querySelector('#voucher-nome')).toBeNull();

    botao(target, 'Hotel');
    expect(goto).toHaveBeenLastCalledWith('/operacao/vouchers/servico?tipo=hotel&viagem_id=v9');
    botao(target, 'Passagem Aérea');
    expect(goto).toHaveBeenLastCalledWith('/operacao/passagens?nova=1');

    botao(target, 'Circuito');
    await vi.waitFor(() => expect(target.querySelector('#voucher-nome')).not.toBeNull());
  } finally {
    unmount(app);
  }
});
