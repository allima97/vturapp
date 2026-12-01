import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), fetch: vi.fn() }));
vi.mock('$lib/services/api', async (original) => ({
  ...(await original<typeof import('$lib/services/api')>()),
  apiGet: api.get,
  apiPost: api.post,
  apiFetch: api.fetch
}));
vi.mock('$lib/stores/permissoes', async () => {
  const { readable } = await import('svelte/store');
  return {
    permissoes: Object.assign(readable({ ready: true, isSystemAdmin: true }), { can: () => true })
  };
});

import Page from '../../../routes/(app)/admin/crm/+page.svelte';

afterEach(() => {
  vi.resetAllMocks();
  document.body.replaceChildren();
});

function botao(target: HTMLElement, texto: string) {
  const b = [...target.querySelectorAll('button')].find((x) => x.textContent?.includes(texto));
  expect(b, texto).toBeTruthy();
  b!.click();
  flushSync();
}

it('CRM Admin: envia a imagem da arte e usa a URL devolvida no tema', async () => {
  api.get.mockResolvedValue({ categorias: [], temas: [], templates: [] });
  api.fetch.mockResolvedValue({
    storage_path: 'sistema/abc.png',
    asset_url: '/api/arquivos/publico/message-template-themes/sistema/abc.png',
    width_px: 1024,
    height_px: 1024
  });
  api.post.mockResolvedValue({ ok: true });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    await vi.waitFor(() => expect(api.get).toHaveBeenCalled());
    flushSync();
    botao(target, 'Temas de Arte');
    botao(target, 'Novo Tema');
    const entrada = document.querySelector<HTMLInputElement>('#crm-tema-arquivo')!;
    expect(entrada).toBeTruthy();
    const arquivo = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'arte.png', {
      type: 'image/png'
    });
    Object.defineProperty(entrada, 'files', { value: [arquivo], configurable: true });
    entrada.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => expect(api.fetch).toHaveBeenCalled());
    const [rota, opcoes] = api.fetch.mock.calls[0] as [string, { method: string; body: FormData }];
    expect(rota).toBe('/api/v1/admin/crm/tema-arte');
    expect(opcoes.method).toBe('POST');
    expect((opcoes.body.get('arquivo') as File).name).toBe('arte.png');
    await vi.waitFor(() =>
      expect(document.querySelector<HTMLInputElement>('#crm-tema-url')?.value).toBe(
        '/api/arquivos/publico/message-template-themes/sistema/abc.png'
      )
    );
    // aviso de medida fora do padrão 1080 × 1080
    expect(document.body.textContent).toContain('1024 × 1024 px');
  } finally {
    await unmount(app);
  }
});

it('CRM Admin: aba Especificações mostra layout, prompt e imagem-guia', async () => {
  api.get.mockResolvedValue({ categorias: [], temas: [], templates: [] });
  const escrever = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: escrever },
    configurable: true
  });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(Page, { target });
  try {
    await vi.waitFor(() => expect(api.get).toHaveBeenCalled());
    flushSync();
    botao(target, 'Especificações');
    const painel = target.querySelector('[data-testid="crm-especificacao-artes"]')!;
    expect(painel).toBeTruthy();
    expect(painel.textContent).toContain('1080 × 1080 px');
    expect(painel.textContent).toContain('290 → 1010');
    const guia = painel.querySelector('img')!;
    expect(guia.getAttribute('src')).toBe(
      '/assets/cards/especificacao/guia-layout-cartao-vturapp.png'
    );
    const prompt = () =>
      target.querySelector('[data-testid="crm-especificacao-prompt"]')!.textContent ?? '';
    expect(prompt()).toContain('Crie a arte de fundo');
    botao(target, 'English');
    expect(prompt()).toContain('Create the background artwork');
    botao(target, 'Copiar prompt');
    await vi.waitFor(() =>
      expect(escrever).toHaveBeenCalledWith(expect.stringContaining('Create the background'))
    );
  } finally {
    await unmount(app);
  }
});
