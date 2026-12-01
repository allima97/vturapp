import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { addMonthsISODate, addDaysISODate, todayISODateLocal } from '$lib/date';
import { situacaoDocumento } from '$lib/clientes/documentos';

const api = vi.hoisted(() => ({ get: vi.fn(), fetch: vi.fn() }));
vi.mock('$lib/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('$lib/services/api')>()),
  apiGet: api.get,
  apiFetch: api.fetch
}));

import DocumentosVencimentoAviso from '$lib/components/clientes/DocumentosVencimentoAviso.svelte';
import DocumentosManager from '$lib/components/clientes/DocumentosManager.svelte';

const hoje = todayISODateLocal();

function doc(campos: Record<string, unknown>) {
  const base = {
    cliente_id: 'cli-1',
    acompanhante_id: null,
    numero: null,
    data_emissao: null,
    data_validade: null,
    arquivo_nome: null,
    arquivo_mime: null,
    arquivo_bytes: null,
    tem_arquivo: false,
    pessoa_nome: 'Maria Silva',
    created_at: '',
    updated_at: '',
    ...campos
  };
  return { ...base, situacao: situacaoDocumento(base as never) };
}

const documentos = [
  // passaporte vence em 2 meses: dentro da janela de 3 meses
  doc({
    id: 'd1',
    tipo: 'passaporte',
    numero: 'FX1',
    data_validade: addMonthsISODate(hoje, 2),
    tem_arquivo: true
  }),
  // RG do acompanhante com 10 anos completados ontem
  doc({
    id: 'd2',
    tipo: 'rg',
    acompanhante_id: 'ac-1',
    pessoa_nome: 'João Silva',
    data_emissao: addDaysISODate(addMonthsISODate(hoje, -120), -1)
  }),
  // CNH com validade longe: não aparece no aviso
  doc({ id: 'd3', tipo: 'cnh', data_validade: addMonthsISODate(hoje, 24) })
];

afterEach(() => {
  api.get.mockReset();
  api.fetch.mockReset();
  document.body.replaceChildren();
});

it('aviso lista só os documentos vencidos ou perto de vencer, do cliente e do acompanhante', async () => {
  api.get.mockResolvedValue({ items: documentos });
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(DocumentosVencimentoAviso, { target, props: { clienteId: 'cli-1' } });
  await vi.waitFor(() => expect(target.querySelector('[role="status"]')).toBeTruthy());
  const itens = [...target.querySelectorAll('li')].map((li) =>
    li.textContent?.replace(/\s+/g, ' ').trim()
  );
  expect(itens).toHaveLength(2);
  expect(itens[0]).toMatch(/^João Silva \(acompanhante\): RG completou 10 anos de emissão/);
  expect(itens[1]).toMatch(/^Maria Silva: Passaporte vence em/);
  expect(api.get).toHaveBeenCalledWith(
    '/api/v1/clientes/cli-1/documentos',
    undefined,
    expect.anything()
  );
  unmount(app);
});

it('formulário envia o documento com arquivo e esconde a validade do RG', async () => {
  api.get.mockImplementation(async (url: string) =>
    url.endsWith('/acompanhantes')
      ? { items: [{ id: 'ac-1', nome_completo: 'João Silva' }] }
      : { items: documentos }
  );
  api.fetch.mockResolvedValue({});
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(DocumentosManager, {
    target,
    props: { clienteId: 'cli-1', clienteNome: 'Maria Silva', editable: true }
  });
  await vi.waitFor(() => expect(target.querySelectorAll('tbody tr')).toHaveLength(3));
  expect(
    [...target.querySelectorAll('td[data-label="Situação"]')].map((td) => td.textContent?.trim())
  ).toEqual([expect.stringMatching(/^Vence em \d+ dias$/), 'Válido', 'Vencido']);

  [...target.querySelectorAll('button')]
    .find((b) => b.textContent?.includes('Novo documento'))!
    .click();
  flushSync();
  const tipo = target.querySelector('#doc-tipo') as unknown as HTMLSelectElement;
  tipo.value = 'rg';
  tipo.dispatchEvent(new Event('change', { bubbles: true }));
  flushSync();
  expect(target.querySelector('#doc-validade')).toBeNull();

  tipo.value = 'passaporte';
  tipo.dispatchEvent(new Event('change', { bubbles: true }));
  flushSync();
  const pessoa = target.querySelector('#doc-pessoa') as unknown as HTMLSelectElement;
  pessoa.value = 'ac-1';
  pessoa.dispatchEvent(new Event('change', { bubbles: true }));
  const validade = target.querySelector<HTMLInputElement>('#doc-validade')!;
  validade.value = '2031-01-31';
  validade.dispatchEvent(new Event('input', { bubbles: true }));
  const arquivo = target.querySelector<HTMLInputElement>('#doc-arquivo')!;
  const file = new File(['%PDF-1.4'], 'passaporte.pdf', { type: 'application/pdf' });
  Object.defineProperty(arquivo, 'files', { value: [file] });
  arquivo.dispatchEvent(new Event('change', { bubbles: true }));
  flushSync();

  [...target.querySelectorAll('button')]
    .find((b) => b.textContent?.includes('Salvar documento'))!
    .click();
  await vi.waitFor(() => expect(api.fetch).toHaveBeenCalled());
  const [url, options] = api.fetch.mock.calls[0];
  expect(url).toBe('/api/v1/clientes/cli-1/documentos');
  expect(options.method).toBe('POST');
  const body = options.body as FormData;
  expect(body.get('tipo')).toBe('passaporte');
  expect(body.get('acompanhante_id')).toBe('ac-1');
  expect(body.get('data_validade')).toBe('2031-01-31');
  expect((body.get('arquivo') as File).name).toBe('passaporte.pdf');
  unmount(app);
});
