import { afterEach, expect, it, vi } from 'vitest';
import { mount, unmount } from 'svelte';

vi.mock('$lib/services/api', () => ({
  apiGet: vi.fn().mockResolvedValue({
    items: [
      {
        id: 'v1',
        tipo: 'hotel',
        nome: 'Hotel Artemide — Roma',
        venda_recibo_id: 'r1',
        href: '/operacao/vouchers/servico/comprovante?id=v1'
      }
    ]
  }),
  isCanceledApiError: () => false
}));

import CardVouchers from '../../../routes/(app)/vendas/[id]/_components/CardVouchers.svelte';

afterEach(() => document.body.replaceChildren());

it('mostra o voucher emitido de cada serviço e o botão para emitir os que faltam', async () => {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(CardVouchers, {
    target,
    props: {
      vendaId: 'venda-1',
      venda: {
        cancelada: false,
        recibos: [
          { id: 'r1', numero_recibo: '1001', tipo_produtos: { nome: 'Hotel' } },
          { id: 'r2', numero_recibo: '1002', tipo_produtos: { nome: 'Seguro Viagem' } }
        ]
      },
      getReciboProdutoNome: (r: { id?: string | null }) =>
        r.id === 'r1' ? 'Hotel Artemide' : 'Assist Card'
    }
  });
  try {
    await vi.waitFor(() => expect(target.textContent).toContain('Hotel Artemide — Roma'));
    const texto = target.textContent?.replace(/\s+/g, ' ') || '';
    expect(texto).toContain('1 serviço desta venda ainda não tem voucher.');
    expect(texto).toContain('Voucher de Seguro Viagem');
    expect(
      target.querySelector('a[href="/operacao/vouchers/servico/comprovante?id=v1"]')
    ).not.toBeNull();
    const emitir = [...target.querySelectorAll<HTMLAnchorElement>('a')].find((a) =>
      a.textContent?.includes('Emitir voucher')
    );
    expect(emitir?.getAttribute('href')).toBe(
      '/operacao/vouchers/servico?venda_id=venda-1&recibo_id=r2&tipo=seguro'
    );
  } finally {
    unmount(app);
  }
});
