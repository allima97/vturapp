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

const hotel = (cidade: string, nome: string, ci: string, co: string) => ({
  ordem: 0,
  cidade,
  hotel: nome,
  endereco: '',
  data_inicio: ci,
  data_fim: co,
  noites: null,
  qtd_apto: null,
  apto: '',
  categoria: '',
  regime: '',
  tipo_tarifa: '',
  qtd_adultos: null,
  qtd_criancas: null,
  valor_original: null,
  valor_final: 900
});

it('com hotéis: manda estadias, período e itens; grava a estadia nova na aba Hotéis', async () => {
  mocks.post.mockResolvedValue({ dias: [], opcionais: [], avisos: [] });
  const onAplicar = vi.fn();
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(GerarRoteiroIA, {
    target,
    props: {
      open: true,
      inicial: { origem: 'São Paulo' },
      hoteis: [
        hotel('Lisboa', 'Marquês', '2027-02-10', '2027-02-13'),
        hotel('Porto', 'Cristal', '2027-02-13', '2027-02-15')
      ],
      transportes: [],
      passeios: [
        {
          ordem: 0,
          cidade: 'Lisboa',
          passeio: 'Oceanário',
          fornecedor: '',
          data_inicio: '2027-02-11',
          data_fim: '',
          tipo: 'Ingresso',
          ingressos: 'Incluído',
          qtd_adultos: null,
          qtd_criancas: null,
          valor_original: 50,
          valor_final: 50
        }
      ],
      onAplicar
    }
  });
  try {
    flushSync();
    // Plano na prévia: voo noturno (09/02) até o check-out do Porto (15/02).
    expect(document.body.textContent).toMatch(/Gerar roteiro · 7 dias/);
    botao('+ Adicionar cidade').click();
    flushSync();
    const cidade = document.querySelector<HTMLInputElement>('[aria-label="Cidade da estadia 3"]')!;
    digitar(cidade, 'Coimbra');
    expect(document.body.textContent).toMatch(/1 novo\(s\)/);

    botao('Gerar roteiro · 8 dias').click();
    await vi.waitFor(() => expect(mocks.post).toHaveBeenCalled());
    const pedido = mocks.post.mock.calls[0][1];
    expect(pedido.data_inicio).toBe('2027-02-09');
    expect(pedido.data_fim).toBe('2027-02-16');
    expect(pedido.destinos).toEqual(['Lisboa', 'Porto', 'Coimbra']);
    expect(pedido.estadias).toHaveLength(3);
    expect(pedido.itens).toEqual([
      { tipo: 'ingresso', nome: 'Oceanário', data: '2027-02-11', cidade: 'Lisboa' }
    ]);
    await vi.waitFor(() => expect(onAplicar).toHaveBeenCalled());
    const hoteis = onAplicar.mock.calls[0][2];
    expect(hoteis.map((h: { cidade: string }) => h.cidade)).toEqual(['Lisboa', 'Porto', 'Coimbra']);
    expect(hoteis[0].valor_final).toBe(900);
  } finally {
    await unmount(app);
  }
});

it('descrever a viagem: lê as noites do texto e vira a tabela de estadias', async () => {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(GerarRoteiroIA, {
    target,
    props: { open: true, inicial: { origem: 'São Paulo' }, onAplicar: vi.fn() }
  });
  try {
    flushSync();
    expect(document.body.textContent).toMatch(/Para maior precisão, informe as datas/);
    digitar(document.querySelector<HTMLInputElement>('input[type="date"]')!, '2027-02-09');
    const texto = document.querySelector<HTMLTextAreaElement>('textarea')!;
    texto.value = 'Monte um roteiro visitando 7 dias Lisboa, 3 dias Fátima, 4 dias Porto, etc.';
    texto.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    botao('Montar estadias').click();
    flushSync();
    expect(document.body.textContent).toMatch(/Entendemos assim/);
    botao('Confirmar estadias →').click();
    flushSync();
    const cidades = [
      ...document.querySelectorAll<HTMLInputElement>('[aria-label^="Cidade da estadia"]')
    ].map((c) => c.value);
    expect(cidades).toEqual(['Lisboa', 'Fátima', 'Porto']);
    expect(document.body.textContent).toMatch(/Gerar roteiro · 16 dias/);
  } finally {
    await unmount(app);
  }
});

it('estilo parques e versão nova: manda estilo, parques e nova_versao, e força substituir', async () => {
  mocks.post.mockResolvedValue({ dias: [], opcionais: [], avisos: [] });
  const onAplicar = vi.fn();
  const target = document.createElement('div');
  document.body.appendChild(target);
  const app = mount(GerarRoteiroIA, {
    target,
    props: {
      open: true,
      inicial: { origem: 'São Paulo' },
      hoteis: [hotel('Orlando', '', '2027-07-10', '2027-07-20')],
      onAplicar
    }
  });
  try {
    flushSync();
    const radio = [...document.querySelectorAll<HTMLInputElement>('input[name="ia-estilo"]')].find(
      (r) => r.value === 'parques'
    )!;
    radio.click();
    flushSync();
    const campo = [...document.querySelectorAll<HTMLInputElement>('input')].find((i) =>
      i.placeholder.startsWith('Ex.: Magic Kingdom')
    )!;
    digitar(campo, 'Magic Kingdom, Epcot, SeaWorld, Busch Gardens');
    expect(document.body.textContent).toMatch(/9 dia\(s\) livre\(s\) · 4 parque\(s\) · 3 descanso/);

    // Sem genérico em querySelectorAll: o tipo vem do nome da tag ('select').
    const modoSelect = Array.from(document.querySelectorAll('select')).find((s) =>
      Array.from(s.options).some((o) => o.value === 'juntar')
    ) as HTMLSelectElement;
    modoSelect.value = 'juntar';
    modoSelect.dispatchEvent(new Event('change', { bubbles: true }));
    flushSync();
    const nova = [...document.querySelectorAll<HTMLLabelElement>('label')]
      .find((l) => l.textContent?.includes('Gerar uma versão nova'))!
      .querySelector('input')!;
    nova.click();
    flushSync();
    expect(modoSelect.value).toBe('substituir');
    expect(modoSelect.disabled).toBe(true);
    expect(document.body.textContent).toMatch(/Do zero: limpa o dia a dia/);

    botao('Gerar roteiro · 12 dias').click();
    await vi.waitFor(() => expect(mocks.post).toHaveBeenCalled());
    const pedido = mocks.post.mock.calls[0][1];
    expect(pedido.estilo).toBe('parques');
    expect(pedido.parques).toEqual(['Magic Kingdom', 'Epcot', 'SeaWorld', 'Busch Gardens']);
    expect(pedido.nova_versao).toBe(true);
    await vi.waitFor(() => expect(onAplicar).toHaveBeenCalled());
    expect(onAplicar.mock.calls[0][1]).toBe('substituir');
  } finally {
    await unmount(app);
  }
});
