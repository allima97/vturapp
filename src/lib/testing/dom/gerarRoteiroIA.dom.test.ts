import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const mocks = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('$lib/services/api', async (original) => ({
  ...(await original<typeof import('$lib/services/api')>()),
  apiPost: mocks.post
}));

import GerarRoteiroIA from '../../../routes/(app)/orcamentos/roteiros/[id]/_components/GerarRoteiroIA.svelte';

afterEach(() => {
  vi.resetAllMocks();
  document.body.replaceChildren();
});

const digitar = (el: HTMLInputElement | HTMLSelectElement, valor: string) => {
  el.value = valor;
  el.dispatchEvent(
    new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true })
  );
  flushSync();
};
const botao = (texto: string) =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto)!;

it('envia trechos e serviços escolhidos no formulário', async () => {
  mocks.post.mockResolvedValue({ dias: [], opcionais: [], avisos: [] });
  const onAplicar = vi.fn();
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(GerarRoteiroIA, {
    target,
    props: {
      open: true,
      inicial: {
        origem: 'São Paulo',
        destinos: ['Lima', 'Cusco'],
        data_inicio: '2027-02-10',
        data_fim: '2027-02-18'
      },
      onAplicar
    }
  });
  try {
    flushSync();
    botao('+ Aéreo ida e volta').click();
    flushSync();
    botao('+ Trem').click();
    flushSync();
    const cidades = [...document.querySelectorAll<HTMLInputElement>('input[list="ia-cidades"]')];
    expect(cidades.map((c) => c.value)).toEqual([
      'São Paulo',
      'Lima',
      'Cusco',
      'São Paulo',
      '',
      ''
    ]);
    digitar(cidades[4], 'Cusco');
    digitar(cidades[5], 'Águas Calientes');

    digitar(document.getElementById('ia-regime') as unknown as HTMLSelectElement, 'cafe');
    digitar(document.getElementById('ia-traslados') as unknown as HTMLSelectElement, 'so_chegada');
    // Abrangência dos traslados: só em Cusco.
    [...document.querySelectorAll<HTMLButtonElement>('[aria-label="Onde: traslados"] button')]
      .find((b) => b.textContent?.trim() === 'Cusco')!
      .click();
    flushSync();

    botao('Gerar roteiro').click();
    await vi.waitFor(() => expect(mocks.post).toHaveBeenCalled());
    const pedido = mocks.post.mock.calls[0][1];
    expect(pedido.trechos).toEqual([
      { tipo: 'aereo_ida', de: 'São Paulo', para: 'Lima' },
      { tipo: 'aereo_volta', de: 'Cusco', para: 'São Paulo' },
      { tipo: 'trem', de: 'Cusco', para: 'Águas Calientes' }
    ]);
    expect(pedido.regime).toEqual({ tipo: 'cafe', cidades: [] });
    expect(pedido.traslados).toEqual({ tipo: 'so_chegada', cidades: ['Cusco'] });
    expect(pedido.passeios).toBeUndefined();
    expect(pedido).not.toHaveProperty('ordem_fixa');
    await vi.waitFor(() => expect(onAplicar).toHaveBeenCalled());
  } finally {
    await unmount(app);
  }
});

it('avisa quando a data de fim está antes do início', async () => {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(GerarRoteiroIA, {
    target,
    props: {
      open: true,
      inicial: {
        origem: 'Lima',
        destinos: ['Cusco'],
        data_inicio: '2027-02-10',
        data_fim: '2007-02-18'
      },
      onAplicar: vi.fn()
    }
  });
  try {
    flushSync();
    botao('Gerar roteiro').click();
    flushSync();
    expect(document.querySelector('[role="alert"]')?.textContent).toMatch(/Confira o ano/);
    expect(mocks.post).not.toHaveBeenCalled();
  } finally {
    await unmount(app);
  }
});
