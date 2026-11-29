import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/server/v1', () => ({
  isUuid: (v?: string | null) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''))
}));

import { podeAcessarConsultoria, resolveConsultoriaAutorIds } from './escopo';

const EMPRESA_A = '11111111-1111-4111-8111-111111111111';
const EMPRESA_B = '22222222-2222-4222-8222-222222222222';

const usuarios = [
  { id: 'gestor-a', company_id: EMPRESA_A },
  { id: 'vend-a', company_id: EMPRESA_A },
  { id: 'vend-b', company_id: EMPRESA_B }
];

function fakeClient() {
  return {
    from: () => ({
      select: () => ({
        in: async (_col: string, ids: string[]) => ({
          data: usuarios.filter((u) => ids.includes(u.company_id)).map((u) => ({ id: u.id })),
          error: null
        })
      })
    })
  } as never;
}

function scope(parcial: Record<string, unknown>) {
  return {
    isAdmin: false,
    isMaster: false,
    isGestor: false,
    companyIds: [],
    ...parcial
  } as never;
}

describe('escopo de consultorias', () => {
  it('admin do sistema não tem filtro', async () => {
    expect(await resolveConsultoriaAutorIds(fakeClient(), scope({ isAdmin: true }), 'adm')).toBe(
      null
    );
  });

  it('gestor vê só autores da própria empresa', async () => {
    const ids = await resolveConsultoriaAutorIds(
      fakeClient(),
      scope({ isGestor: true, companyIds: [EMPRESA_A] }),
      'gestor-a'
    );
    expect(ids?.sort()).toEqual(['gestor-a', 'vend-a']);
    expect(podeAcessarConsultoria(ids, 'vend-b')).toBe(false);
    expect(podeAcessarConsultoria(ids, 'vend-a')).toBe(true);
  });

  it('master vê o portfólio', async () => {
    const ids = await resolveConsultoriaAutorIds(
      fakeClient(),
      scope({ isMaster: true, companyIds: [EMPRESA_A, EMPRESA_B] }),
      'master'
    );
    expect(ids?.sort()).toEqual(['gestor-a', 'master', 'vend-a', 'vend-b']);
  });

  it('vendedor vê só as próprias', async () => {
    const ids = await resolveConsultoriaAutorIds(
      fakeClient(),
      scope({ companyIds: [EMPRESA_A] }),
      'vend-a'
    );
    expect(ids).toEqual(['vend-a']);
    expect(podeAcessarConsultoria(ids, 'gestor-a')).toBe(false);
    expect(podeAcessarConsultoria(ids, null)).toBe(false);
  });
});
