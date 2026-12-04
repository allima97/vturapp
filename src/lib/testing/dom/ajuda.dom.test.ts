import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('$lib/services/api', async (original) => ({
  ...(await original<typeof import('$lib/services/api')>()),
  apiGet: api.get
}));
vi.mock('$app/stores', async () => {
  const { readable } = await import('svelte/store');
  return { page: readable({ url: new URL('https://vtur.app/vendas/nova') }) };
});

// O jsdom não abre <dialog> modal.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

import AjudaGlobal from '$lib/components/ajuda/AjudaGlobal.svelte';
import FieldInput from '$lib/components/ui/form/FieldInput.svelte';
import { ajudaAberta, limparCacheAjuda } from '$lib/ajuda/estado';

const secao = (module_key: string, title: string, md: string) => ({
  id: module_key,
  module_key,
  role_scope: 'all',
  route_pattern: null,
  title,
  summary: `Resumo de ${title}`,
  content_markdown: md,
  tone: 'info',
  sort_order: 1
});

let app: ReturnType<typeof mount> | null = null;

afterEach(() => {
  if (app) unmount(app);
  app = null;
  ajudaAberta.set(false);
  limparCacheAjuda();
  vi.resetAllMocks();
  document.body.replaceChildren();
  localStorage.clear();
});

it('F1 abre a ajuda da tela atual no tópico certo e a busca encontra outros tópicos', async () => {
  api.get.mockResolvedValue({
    sections: [
      secao('visao_geral', 'Visão geral', '## O caminho de uma venda\n\nTexto.'),
      secao(
        'vendas',
        'Vendas',
        '## Passo a passo\n\n### Lançar uma venda\n\n1. Clique em **Nova Venda**.\n\n### Cancelar\n\nUse **Cancelar Venda** quando o cliente desistir.'
      )
    ]
  });
  const target = document.body.appendChild(document.createElement('div'));
  app = mount(AjudaGlobal, { target });

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F1', cancelable: true }));
  flushSync();

  const dialogo = document.querySelector('dialog.painel-ajuda') as HTMLDialogElement;
  await vi.waitFor(() => expect(dialogo.textContent).toContain('Ajuda desta tela'));
  expect(api.get).toHaveBeenCalledWith('/api/v1/documentacao', { ajuda: '1' });
  expect(dialogo.hasAttribute('open')).toBe(true);
  expect(dialogo.querySelector('h3')?.textContent).toBe('Vendas');
  expect(dialogo.querySelector('#ajuda-lancar-uma-venda')).not.toBeNull();
  expect(dialogo.querySelector('header')?.textContent).toContain('Lançar uma venda');
  expect(dialogo.textContent).toContain('Fazer o tour guiado');

  const busca = dialogo.querySelector('input[type="search"]') as HTMLInputElement;
  busca.value = 'desistir';
  busca.dispatchEvent(new Event('input'));
  flushSync();
  expect(dialogo.textContent).toContain('1 resultado(s)');
  expect(dialogo.textContent).toContain('Cancelar');
});

it('o ? só abre a ajuda fora de campos de digitação', () => {
  api.get.mockResolvedValue({ sections: [] });
  const target = document.body.appendChild(document.createElement('div'));
  app = mount(AjudaGlobal, { target });
  const campo = document.body.appendChild(document.createElement('input'));
  campo.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true }));
  flushSync();
  let aberta = false;
  ajudaAberta.subscribe((v) => (aberta = v))();
  expect(aberta).toBe(false);
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true })
  );
  ajudaAberta.subscribe((v) => (aberta = v))();
  expect(aberta).toBe(true);
});

it('campo com ajuda mostra o ? e a explicação ao focar', () => {
  const target = document.body.appendChild(document.createElement('div'));
  app = mount(FieldInput, {
    target,
    props: { label: 'Data de embarque', ajuda: 'Início da viagem.', value: '' }
  });
  const botao = document.querySelector('button[aria-label="Ajuda: Data de embarque"]');
  expect(botao).not.toBeNull();
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  (botao as HTMLButtonElement).focus();
  flushSync();
  expect(document.querySelector('[role="tooltip"]')?.textContent?.trim()).toBe('Início da viagem.');
});
