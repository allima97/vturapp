import { describe, expect, it } from 'vitest';
import { prepareWrite } from './query';

describe('prepareWrite: created_at', () => {
  it('preenche created_at no insert quando não informado', () => {
    const antes = Date.now();
    const row = prepareWrite('logs', { modulo: 'perfil', acao: 'perfil_atualizado' });
    expect(typeof row.created_at).toBe('string');
    expect(Date.parse(row.created_at as string)).toBeGreaterThanOrEqual(antes - 1000);
  });

  it('mantém created_at informado', () => {
    const row = prepareWrite('logs', {
      modulo: 'perfil',
      acao: 'perfil_atualizado',
      created_at: '2026-01-02T03:04:05.000Z'
    });
    expect(row.created_at).toBe('2026-01-02T03:04:05.000Z');
  });

  it('não mexe em created_at no update', () => {
    const row = prepareWrite('logs', { acao: 'x' }, 'update');
    expect(row.created_at).toBeUndefined();
  });
});
