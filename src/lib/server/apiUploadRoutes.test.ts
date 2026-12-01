import { describe, expect, it } from 'vitest';
import { isAuthenticatedUploadApi } from './apiUploadRoutes';

describe('rotas da API que aceitam arquivo', () => {
  it('aceita as rotas de upload existentes', () => {
    expect(isAuthenticatedUploadApi('/api/v1/voucher-assets')).toBe(true);
    expect(isAuthenticatedUploadApi('/api/v1/voucher-assets/abc')).toBe(true);
    expect(isAuthenticatedUploadApi('/api/v1/pagamentos/upload')).toBe(true);
    expect(isAuthenticatedUploadApi('/api/v1/admin/crm/tema-arte')).toBe(true);
  });

  it('aceita salvar e editar documentos do cliente', () => {
    const id = '79687f5b-4bad-4015-898a-d2c945a8042b';
    expect(isAuthenticatedUploadApi(`/api/v1/clientes/${id}/documentos`)).toBe(true);
    expect(isAuthenticatedUploadApi(`/api/v1/clientes/${id}/documentos/doc-1`)).toBe(true);
  });

  it('não libera outras rotas para conteúdo que não seja JSON', () => {
    expect(isAuthenticatedUploadApi('/api/v1/clientes/abc')).toBe(false);
    expect(isAuthenticatedUploadApi('/api/v1/clientes/abc/acompanhantes')).toBe(false);
    expect(isAuthenticatedUploadApi('/api/v1/clientes/abc/documentos/doc-1/arquivo')).toBe(false);
    expect(isAuthenticatedUploadApi('/api/v1/voucher-assets-x')).toBe(false);
  });
});
