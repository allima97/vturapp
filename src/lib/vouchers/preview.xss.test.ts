import { describe, expect, it } from 'vitest';

import { buildVoucherPreviewDocument } from './preview';
import type { VoucherProvider, VoucherRecord } from './types';

// Os campos do voucher são digitados pelo usuário (ou importados de PDF do fornecedor)
// e viram HTML por concatenação. Nenhum deles pode chegar cru ao documento.
const P = '<img src=x onerror="alert(1)">';

function voucherMalicioso(provider: VoucherProvider): VoucherRecord {
  return {
    id: 'voucher-xss',
    company_id: 'company-1',
    provider,
    nome: P,
    status: 'rascunho',
    codigo_fornecedor: P,
    reserva_online: P,
    passageiros: `${P}\n${P}`,
    tipo_acomodacao: P,
    operador: P,
    resumo: P,
    data_inicio: '2026-06-10',
    data_fim: '2026-06-20',
    ativo: true,
    extra_data: {
      traslado_chegada: { detalhes: P, notas: P, telefone_transferista: P },
      traslado_saida: { detalhes: P, notas: P, telefone_transferista: P }
    },
    voucher_dias: [{ dia_numero: 1, titulo: P, descricao: P, ordem: 0 }],
    voucher_hoteis: [
      {
        cidade: P,
        hotel: P,
        endereco: P,
        data_inicio: '2026-06-10',
        data_fim: '2026-06-12',
        noites: 2,
        telefone: P,
        contato: P,
        status: P,
        observacao: P,
        ordem: 0
      }
    ]
  };
}

describe('buildVoucherPreviewDocument — escape de HTML (XSS)', () => {
  it.each(['special_tours', 'europamundo', 'sato_tours'] as const)(
    'não deixa HTML dos campos passar cru (%s)',
    (provider) => {
      const html = buildVoucherPreviewDocument(voucherMalicioso(provider));
      expect(html).not.toContain('<img src=x');
      expect(html).not.toMatch(/onerror="alert/);
    }
  );

  // A pré-visualização roda num iframe com sandbox sem 'allow-scripts': o documento
  // não pode depender de script (nem trazer nenhum).
  it.each(['special_tours', 'europamundo', 'sato_tours'] as const)(
    'gera documento sem script (%s)',
    (provider) => {
      const html = buildVoucherPreviewDocument(voucherMalicioso(provider));
      expect(html).not.toMatch(/<script\b/i);
      // atributo de evento dentro de uma tag (o texto escapado, como onerror=&quot;, não conta)
      expect(html).not.toMatch(/<[^>]*\son[a-z]+\s*=[^>]*>/i);
      expect(html).not.toMatch(/(href|src)\s*=\s*["']?\s*javascript:/i);
    }
  );
});
