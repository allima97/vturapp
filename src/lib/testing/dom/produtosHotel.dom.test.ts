import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

const mocks = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn(), post: vi.fn() }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$lib/services/api', () => ({
  apiGet: mocks.get,
  apiFetch: vi.fn(),
  apiPost: mocks.post,
  apiPatch: mocks.patch,
  apiDelete: vi.fn(),
  isCanceledApiError: () => false
}));
vi.mock('$lib/stores/ui', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import ProdutoOperacionalForm from '$lib/components/cadastros/ProdutoOperacionalForm.svelte';

const base = {
  tipos: [
    { id: 'hotel', nome: 'Hotel', tipo: 'hotel' },
    { id: 'passeio', nome: 'Passeio', tipo: 'passeio' }
  ],
  cidades: [{ id: 'gramado', nome: 'Gramado' }],
  fornecedores: [{ id: 'forn', nome_fantasia: 'Broker X' }]
};

afterEach(() => {
  vi.clearAllMocks();
  document.body.replaceChildren();
});

async function abrir(produtoId: string | null = null, produto: Record<string, unknown> = {}) {
  mocks.get.mockImplementation(async (path: string) => (path.endsWith('/base') ? base : produto));
  mocks.post.mockResolvedValue({ data: { id: 'novo' } });
  mocks.patch.mockResolvedValue({ data: { id: 'p1' } });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(ProdutoOperacionalForm, { target, props: { produtoId } });
  await vi.waitFor(() => expect(target.querySelector('#produto-tipo')).toBeTruthy());
  return { target, app };
}

function preencher(target: HTMLElement, id: string, value: string) {
  const el = target.querySelector<HTMLInputElement>(`#${id}`)!;
  expect(el, id).toBeTruthy();
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  flushSync();
}

function enviar(target: HTMLElement) {
  target
    .querySelector('form')!
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  flushSync();
}

const campos = (target: HTMLElement) =>
  [...target.querySelectorAll('form label')].map((l) =>
    (l.textContent || '').replace('*', '').trim()
  );

it('novo hotel mostra somente os campos do hotel e salva os contatos', async () => {
  const { target, app } = await abrir();
  preencher(target, 'produto-tipo', 'passeio');
  expect(target.querySelector('#produto-telefone')).toBeNull();
  preencher(target, 'produto-atracao', 'Descartar');

  preencher(target, 'produto-tipo', 'hotel');
  expect(campos(target)).toEqual([
    'Tipo de produto',
    'Cidade',
    'Nome',
    'Endereço',
    'Telefone',
    'WhatsApp',
    'E-mail',
    'Site',
    'Fornecedor'
  ]);
  expect(target.textContent).not.toContain('Tarifas');

  preencher(target, 'produto-cidade', 'gramado');
  preencher(target, 'produto-nome', 'Hotel Serra');
  preencher(target, 'produto-endereco', 'Rua das Flores, 100');
  preencher(target, 'produto-telefone', '5432861234');
  preencher(target, 'produto-whatsapp', '+351 912 345 678');
  preencher(target, 'produto-email', 'reservas@serra.com');
  preencher(target, 'produto-site', 'www.serra.com');
  preencher(target, 'produto-fornecedor', 'Broker X');
  enviar(target);

  await vi.waitFor(() =>
    expect(mocks.post).toHaveBeenCalledWith(
      '/api/v1/produtos/create',
      expect.objectContaining({
        tipo_produto: 'hotel',
        cidade_id: 'gramado',
        nome: 'Hotel Serra',
        endereco: 'Rua das Flores, 100',
        telefone: '(54) 3286-1234',
        whatsapp: '+351 912 345 678',
        email: 'reservas@serra.com',
        site: 'www.serra.com',
        fornecedor_id: 'forn',
        todas_as_cidades: false,
        atracao_principal: '',
        ativo: true
      })
    )
  );
  await unmount(app);
});

it('editar hotel preserva os dados antigos que a tela não mostra', async () => {
  const { target, app } = await abrir('p1', {
    nome: 'Hotel Serra',
    tipo_produto: 'hotel',
    cidade_id: 'gramado',
    telefone: '(54) 3286-1234',
    informacoes_importantes: 'Check-in 15h'
  });
  await vi.waitFor(() =>
    expect(target.querySelector<HTMLInputElement>('#produto-telefone')?.value).toBe(
      '(54) 3286-1234'
    )
  );
  expect(campos(target)).toContain('Cadastro ativo');
  enviar(target);
  await vi.waitFor(() =>
    expect(mocks.patch).toHaveBeenCalledWith(
      '/api/v1/produtos/p1',
      expect.objectContaining({
        telefone: '(54) 3286-1234',
        informacoes_importantes: 'Check-in 15h'
      })
    )
  );
  await unmount(app);
});
