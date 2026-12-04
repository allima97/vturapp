import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AJUDA_ROTAS, ajudaDaRota } from './rotas';

const RAIZ = process.cwd();
const APP = join(RAIZ, 'src/routes/(app)');

/** module_key → títulos (## e ###) de cada seção do manual. */
function manual() {
  const pasta = join(RAIZ, 'docs/manual');
  const mapa = new Map<string, string[]>();
  for (const f of readdirSync(pasta).filter((x) => /^\d+-.*\.md$/.test(x))) {
    const texto = readFileSync(join(pasta, f), 'utf8');
    const modulo = texto.match(/^module_key:\s*(\S+)/m)![1];
    mapa.set(
      modulo,
      [...texto.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1].trim())
    );
  }
  return mapa;
}

function rotasDoSistema(pasta = APP): string[] {
  const rotas: string[] = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) rotas.push(...rotasDoSistema(caminho));
    else if (nome === '+page.svelte')
      rotas.push(
        '/' +
          relative(APP, pasta)
            .split('/')
            .filter(Boolean)
            .map((s) => (s.startsWith('[') ? '123' : s))
            .join('/')
      );
  }
  return rotas.map((r) => (r === '/' ? '/' : r.replace(/\/$/, '')));
}

describe('ajuda contextual', () => {
  const secoes = manual();

  it('toda regra aponta para uma seção e um tópico que existem no manual', () => {
    for (const [rota, regra] of Object.entries(AJUDA_ROTAS)) {
      expect(secoes.has(regra.modulo), `${rota} → ${regra.modulo}`).toBe(true);
      if (regra.topico)
        expect(secoes.get(regra.modulo), `${rota} → ${regra.topico}`).toContain(regra.topico);
    }
  });

  it('toda tela do sistema tem uma ajuda específica (não cai na visão geral)', () => {
    const semAjuda = rotasDoSistema().filter(
      (r) => r !== '/' && ajudaDaRota(r).modulo === 'visao_geral'
    );
    expect(semAjuda).toEqual([]);
  });

  it('rotas com ID e subpáginas usam a regra mais específica', () => {
    expect(ajudaDaRota('/financeiro/comissoes/calculo')).toMatchObject({
      modulo: 'financeiro',
      topico: 'Calcular, pagar e fechar comissões'
    });
    expect(ajudaDaRota('/vendas/7b1c/editar').topico).toBe('Consultar e editar');
    expect(ajudaDaRota('/orcamentos/roteiros/abc').topico).toBe('Gerar o dia a dia com IA');
    expect(ajudaDaRota('/clientes/abc/editar').topico).toBe('Cadastrar acompanhantes');
    expect(ajudaDaRota('/parametros/cambios?x=1').modulo).toBe('parametros');
  });
});
