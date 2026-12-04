import { describe, expect, it } from 'vitest';
import { secaoVisivelNaAjuda } from './root';

describe('seções visíveis na ajuda do sistema', () => {
  const vendedor = { isAdmin: false, isMaster: false };
  const master = { isAdmin: false, isMaster: true };
  const admin = { isAdmin: true, isMaster: false };

  it('inativas nunca aparecem', () => {
    expect(secaoVisivelNaAjuda({ role_scope: 'all', is_active: false }, admin)).toBe(false);
    expect(secaoVisivelNaAjuda({ role_scope: 'all', is_active: 0 }, vendedor)).toBe(false);
  });

  it('admin só para admin; master para master e admin; o resto para todos', () => {
    for (const role of ['all', 'vendedor', 'gestor'])
      expect(secaoVisivelNaAjuda({ role_scope: role, is_active: 1 }, vendedor)).toBe(true);
    expect(secaoVisivelNaAjuda({ role_scope: 'admin', is_active: true }, vendedor)).toBe(false);
    expect(secaoVisivelNaAjuda({ role_scope: 'admin', is_active: true }, master)).toBe(false);
    expect(secaoVisivelNaAjuda({ role_scope: 'admin', is_active: true }, admin)).toBe(true);
    expect(secaoVisivelNaAjuda({ role_scope: 'master', is_active: true }, vendedor)).toBe(false);
    expect(secaoVisivelNaAjuda({ role_scope: 'master', is_active: true }, master)).toBe(true);
  });
});
