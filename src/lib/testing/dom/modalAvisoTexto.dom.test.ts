import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('$lib/services/api', async (original) => ({
  ...(await original<typeof import('$lib/services/api')>()),
  apiGet: api.get,
  apiPost: api.post
}));

import Modal from '$lib/components/modais/ModalAvisoCliente.svelte';

afterEach(() => {
  vi.resetAllMocks();
  document.body.replaceChildren();
});

const biblioteca = {
  categories: [{ id: 'cat-aniv', nome: 'Aniversário' }],
  themes: [
    { id: 'tema-1', nome: 'birthday-elegant', categoria_id: 'cat-aniv', asset_url: '/a.png' }
  ],
  messages: [
    {
      id: 'oficial',
      nome: 'Aniversário clássico',
      titulo: 'Feliz Aniversário!',
      corpo: 'Um ano incrível, {nome_completo}!',
      categoria: 'aniversario'
    },
    {
      id: 'admin',
      nome: 'Aniversário viajante',
      titulo: 'Parabéns, viajante!',
      corpo: 'Boas viagens no novo ano, {nome_completo}!',
      categoria: 'Aniversário',
      scope: 'system'
    },
    {
      id: 'natal',
      nome: 'Natal',
      titulo: 'Feliz Natal',
      corpo: 'Texto de Natal.',
      categoria: 'Natal'
    }
  ],
  signature: null,
  settings: null
};

it('modal de aviso: campo Texto lista os textos da ocasião e troca a mensagem', async () => {
  api.get.mockImplementation(async (url: string) =>
    url.includes('/crm/library') ? biblioteca : { items: [] }
  );
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Modal, {
    target,
    props: {
      open: true,
      clienteId: 'c1',
      clienteNome: 'Maria Souza',
      clienteTelefone: '11999999999'
    }
  });
  try {
    const selectTemplate = await vi.waitFor(() => {
      const el = document.querySelector('#aviso-template') as HTMLSelectElement | null;
      expect(el?.options.length).toBe(2);
      return el!;
    });
    selectTemplate.value = 'tema-1';
    selectTemplate.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();

    const selectTexto = await vi.waitFor(() => {
      const el = document.querySelector('#aviso-texto') as HTMLSelectElement | null;
      expect(el).toBeTruthy();
      return el!;
    });
    const opcoes = [...selectTexto.options].map((o) => o.textContent?.trim());
    expect(opcoes).toEqual(['Aniversário clássico', 'Aniversário viajante']);

    const mensagem = () =>
      (document.querySelector('#mensagem-aviso') as HTMLTextAreaElement | null)?.value || '';
    await vi.waitFor(() => expect(mensagem()).toBe('Um ano incrível, Maria Souza!'));

    selectTexto.value = 'admin';
    selectTexto.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => expect(mensagem()).toBe('Boas viagens no novo ano, Maria Souza!'));
  } finally {
    await unmount(app);
  }
});
