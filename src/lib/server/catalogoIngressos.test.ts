import { describe, expect, it, vi } from 'vitest';
import { aprenderIngressos, categoriaDosDetalhes, listarIngressos } from './catalogoIngressos';

function dbFalso(linhas: unknown[] = []) {
  const comandos: { sql: string; args: unknown[] }[] = [];
  const db = {
    prepare: (sql: string) => ({
      bind: (...args: unknown[]) => {
        const cmd = { sql, args };
        return {
          ...cmd,
          all: async () => ({ results: linhas }),
          first: async () => null,
          __cmd: cmd
        };
      }
    }),
    batch: vi.fn(async (lista: { __cmd: { sql: string; args: unknown[] } }[]) => {
      comandos.push(...lista.map((c) => c.__cmd));
      return [];
    })
  } as unknown as D1Database;
  return { db, comandos };
}

describe('catálogo de ingressos', () => {
  it('aprende ingressos com nome e cidade, sem repetir na mesma gravação', async () => {
    const { db, comandos } = dbFalso();
    await aprenderIngressos(db, 'empresa-1', 'user-1', [
      { cidade: 'Orlando', nome: 'Walt Disney World', categoria: '4 dias' },
      { cidade: 'orlando', nome: '  walt disney  world ' },
      { cidade: 'Orlando', nome: '' },
      { cidade: '', nome: 'Sem cidade' },
      { cidade: 'Orlando', nome: 'Universal', fornecedor: 'Disney Destinations' }
    ]);
    expect(comandos).toHaveLength(2);
    expect(comandos[0].args.slice(1, 4)).toEqual(['empresa-1', 'texto:orlando', 'Orlando']);
    expect(comandos[0].args[7]).toBe('4 dias');
    expect(comandos[1].args[8]).toBe('Disney Destinations');
  });

  it('não grava nada sem itens e lista pela identidade da cidade', async () => {
    const { db, comandos } = dbFalso([{ nome: 'Universal', categoria: '', fornecedor: '' }]);
    await aprenderIngressos(db, null, null, []);
    expect(comandos).toHaveLength(0);
    expect(await listarIngressos(db, 'empresa-1', 'Orlando')).toEqual([
      { nome: 'Universal', categoria: '', fornecedor: '' }
    ]);
    expect(await listarIngressos(db, 'empresa-1', '')).toEqual([]);
  });

  it('lê a categoria dos detalhes em texto ou objeto', () => {
    expect(categoriaDosDetalhes('{"categoria":"Inteira"}')).toBe('Inteira');
    expect(categoriaDosDetalhes({ categoria: ' Meia ' })).toBe('Meia');
    expect(categoriaDosDetalhes('x')).toBe('');
  });
});
