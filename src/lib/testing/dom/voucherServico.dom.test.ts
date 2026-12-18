import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { readable } from 'svelte/store';

vi.mock('$app/stores', () => ({
  page: readable({
    url: new URL('https://example.test/operacao/vouchers/servico?tipo=hotel&viagem_id=viagem-1')
  })
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$lib/services/api', () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
  apiDelete: vi.fn(),
  apiFetch: vi.fn(),
  isCanceledApiError: () => false
}));

import VoucherServico from '../../../routes/(app)/operacao/vouchers/servico/+page.svelte';
import { apiPost } from '$lib/services/api';
import { goto } from '$app/navigation';

afterEach(() => document.body.replaceChildren());

function digitar(target: HTMLElement, id: string, valor: string) {
  const el = target.querySelector<HTMLInputElement>('#' + id)!;
  expect(el, id).toBeTruthy();
  el.value = valor;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  flushSync();
}

function botao(target: HTMLElement, texto: string) {
  const b = [...target.querySelectorAll('button')].find((x) =>
    x.textContent?.replace(/\s+/g, ' ').trim().includes(texto)
  );
  expect(b, texto).toBeTruthy();
  b!.click();
  flushSync();
}

it('cria um voucher de hotel com fornecedor, confirmação, quarto e hóspede', async () => {
  vi.mocked(apiPost).mockResolvedValue({ item: { id: 'novo-id' } });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(VoucherServico, { target });
  try {
    await vi.waitFor(() => expect(target.querySelector('#servico-hotel')).not.toBeNull());
    expect(target.querySelector('#servico-fornecedor')).not.toBeNull();
    expect(target.querySelector('#servico-confirmacao_fornecedor')).not.toBeNull();

    // Sem os obrigatórios não salva.
    botao(target, 'Salvar voucher');
    expect(apiPost).not.toHaveBeenCalled();

    digitar(target, 'servico-hotel', 'Hotel Artemide');
    digitar(target, 'servico-cidade', 'Roma');
    digitar(target, 'servico-check_in', '2027-05-10');
    digitar(target, 'servico-check_out', '2027-05-13');
    digitar(target, 'servico-localizador', 'abc123');
    digitar(target, 'servico-fornecedor', 'Hotelbeds');
    digitar(target, 'servico-confirmacao_fornecedor', 'HB-998877');
    digitar(target, 'item-0-categoria', 'Superior');
    digitar(target, 'item-0-tipo_quarto', 'Duplo');
    for (const opcao of ['Piscina', 'Wi-Fi grátis']) {
      const label = [...target.querySelectorAll('#servico-comodidades label')].find(
        (l) => l.textContent?.trim() === opcao
      );
      expect(label, opcao).toBeTruthy();
      label!.querySelector('input')!.click();
      flushSync();
    }
    digitar(target, 'pax-0-nome', 'maria silva');
    expect(target.textContent?.replace(/\s+/g, ' ')).toContain('Hospedagem de 3 noites.');

    botao(target, 'Salvar voucher');
    await vi.waitFor(() => expect(apiPost).toHaveBeenCalledTimes(1));
    const [url, body] = vi.mocked(apiPost).mock.calls[0] as [string, Record<string, unknown>];
    expect(url).toBe('/api/v1/vouchers');
    expect(body).toMatchObject({
      provider: 'hotel',
      nome: 'Hotel Artemide — Roma',
      codigo_fornecedor: 'ABC123',
      operador: 'Hotelbeds',
      passageiros: 'MARIA SILVA',
      data_inicio: '2027-05-10',
      data_fim: '2027-05-13',
      viagem_id: 'viagem-1'
    });
    const servico = (body.extra_data as { servico: { campos: Record<string, string> } }).servico;
    expect(servico.campos.confirmacao_fornecedor).toBe('HB-998877');
    expect(servico.campos.hora_check_in).toBe('14:00');
    // Comodidades na ordem da lista, não na ordem dos cliques.
    expect(servico.campos.comodidades).toBe('Wi-Fi grátis, Piscina');
    await vi.waitFor(() =>
      expect(goto).toHaveBeenCalledWith('/operacao/vouchers/servico?id=novo-id', {
        replaceState: true
      })
    );
  } finally {
    unmount(app);
  }
});
