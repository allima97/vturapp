import { describe, expect, it } from 'vitest';
import { montarParametrosCartao } from './templates-send';

const base = {
  nomeDestinatario: 'Maria',
  titulo: 'Feliz aniversário',
  corpo: 'Parabéns!',
  assinatura: 'Ana',
  versao: '1'
};
const estilo = (content: Record<string, string>) => ({ content });

describe('cartão do e-mail de modelo', () => {
  it('usa a frase do rodapé e o cargo definidos no modelo', () => {
    const p = montarParametrosCartao({
      ...base,
      templateSignatureStyle: estilo({ footerLead: 'Com carinho,', consultantRole: 'Consultora' }),
      theme: {
        nome: 'Aniversário',
        signature_style: estilo({ footerLead: 'Do tema', consultantRole: 'Tema' })
      }
    });
    expect(p.get('footer_lead')).toBe('Com carinho,');
    expect(p.get('cargo_consultor')).toBe('Consultora');
    expect(p.get('theme_name')).toBe('Aniversário');
  });

  it('cai para o estilo do tema quando o modelo não define', () => {
    const p = montarParametrosCartao({
      ...base,
      templateSignatureStyle: estilo({ consultantRole: 'Do modelo' }),
      theme: { nome: 'Natal', signature_style: estilo({ footerLead: 'Boas festas,' }) }
    });
    expect(p.get('footer_lead')).toBe('Boas festas,');
    expect(p.get('cargo_consultor')).toBe('Do modelo');
  });

  it('modelo pode deixar a frase do rodapé vazia de propósito', () => {
    const p = montarParametrosCartao({
      ...base,
      templateSignatureStyle: estilo({ footerLead: '' }),
      theme: { nome: 'Natal', signature_style: estilo({ footerLead: 'Boas festas,' }) }
    });
    expect(p.has('footer_lead')).toBe(true);
    expect(p.get('footer_lead')).toBe('');
  });

  it('sem estilo no modelo nem no tema, deixa o padrão do gerador', () => {
    const p = montarParametrosCartao({ ...base });
    expect(p.has('footer_lead')).toBe(false);
    expect(p.has('cargo_consultor')).toBe(false);
    expect(p.has('body_offset_x')).toBe(false);
  });

  it('repassa o deslocamento do texto quando informado', () => {
    const p = montarParametrosCartao({ ...base, textOffsetX: 12, textOffsetY: -8 });
    expect(p.get('body_offset_x')).toBe('12');
    expect(p.get('body_offset_y')).toBe('-8');
  });
});
