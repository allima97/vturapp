import { describe, expect, it } from 'vitest';
import {
  construirLinkWhatsApp,
  construirLinkWhatsAppComTexto,
  normalizarTelefoneWhatsApp
} from './whatsapp';

describe('normalizarTelefoneWhatsApp', () => {
  it('acrescenta o 55 em celular e fixo brasileiros', () => {
    expect(normalizarTelefoneWhatsApp('(11) 98676-0276')).toBe('5511986760276');
    expect(normalizarTelefoneWhatsApp('(11) 3456-7890')).toBe('551134567890');
  });
  it('acrescenta o 55 mesmo quando o DDD é 55', () => {
    expect(normalizarTelefoneWhatsApp('(55) 99123-4567')).toBe('5555991234567');
  });
  it('mantém número que já tem o 55', () => {
    expect(normalizarTelefoneWhatsApp('55 11 98676-0276')).toBe('5511986760276');
    expect(normalizarTelefoneWhatsApp('+55 (11) 98676-0276')).toBe('5511986760276');
  });
  it('remove o zero de discagem e respeita números internacionais', () => {
    expect(normalizarTelefoneWhatsApp('011 98676-0276')).toBe('5511986760276');
    expect(normalizarTelefoneWhatsApp('+1 (305) 555-0100')).toBe('13055550100');
    expect(normalizarTelefoneWhatsApp('00351 912 345 678')).toBe('351912345678');
  });
  it('usa o código do país informado e ignora vazio', () => {
    expect(normalizarTelefoneWhatsApp('912345678', '351')).toBe('351912345678');
    expect(normalizarTelefoneWhatsApp('')).toBeNull();
    expect(normalizarTelefoneWhatsApp(null)).toBeNull();
  });
});

describe('links do WhatsApp', () => {
  it('sempre saem com o código do país', () => {
    expect(construirLinkWhatsApp('(11) 98676-0276')).toBe('https://wa.me/5511986760276');
    expect(construirLinkWhatsAppComTexto('(11) 98676-0276', 'Olá')).toBe(
      'https://wa.me/5511986760276?text=Ol%C3%A1'
    );
  });
});
