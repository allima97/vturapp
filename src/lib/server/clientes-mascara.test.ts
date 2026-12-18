import { describe, expect, it } from 'vitest';
import { mascararDocumentoDisplay } from './clientes';

describe('mascararDocumentoDisplay', () => {
  it('mascara CPF e CNPJ mantendo só o começo e o fim', () => {
    expect(mascararDocumentoDisplay('140.123.456-03')).toBe('140.***.***-03');
    expect(mascararDocumentoDisplay('12345678000190')).toBe('12.***.***/0001-90');
  });
  it('trata vazio e formatos inesperados', () => {
    expect(mascararDocumentoDisplay(null)).toBe('-');
    expect(mascararDocumentoDisplay('123456')).toBe('**3456');
  });
});
