import { describe, expect, it } from 'vitest';
import {
  hrefEmitirVoucher,
  hrefVoucherEmitido,
  preencherServicoDaVenda,
  tipoVoucherDoProduto
} from './venda';
import { servicoVazio } from './servicos';

describe('vouchers da venda', () => {
  it('sugere o tipo de voucher pelo tipo de produto', () => {
    expect(tipoVoucherDoProduto('Hotel')).toBe('hotel');
    expect(tipoVoucherDoProduto('Hospedagem nacional')).toBe('hotel');
    expect(tipoVoucherDoProduto('Aéreo')).toBe('passagem');
    expect(tipoVoucherDoProduto('Seguro Viagem')).toBe('seguro');
    expect(tipoVoucherDoProduto('Pacote Aéreo + Hotel')).toBe('circuito');
    expect(tipoVoucherDoProduto('Circuito Europa')).toBe('circuito');
    expect(tipoVoucherDoProduto('Trem')).toBe('trem');
    expect(tipoVoucherDoProduto('Ingressos Disney')).toBe('ingresso');
    expect(tipoVoucherDoProduto('Passeios e receptivos')).toBe('passeio');
    expect(tipoVoucherDoProduto('Cruzeiro')).toBeNull();
    expect(tipoVoucherDoProduto(null, 'Hotel Fasano')).toBe('hotel');
  });

  it('leva o botão de emissão à tela de cada tipo, com a venda e o recibo', () => {
    expect(hrefEmitirVoucher({ tipo: 'hotel', vendaId: 'v1', reciboId: 'r1' })).toBe(
      '/operacao/vouchers/servico?venda_id=v1&recibo_id=r1&tipo=hotel'
    );
    expect(hrefEmitirVoucher({ tipo: 'passagem', vendaId: 'v1', reciboId: 'r1' })).toBe(
      '/operacao/passagens?venda_id=v1&recibo_id=r1&nova=1'
    );
    expect(hrefEmitirVoucher({ tipo: 'circuito', vendaId: 'v1' })).toBe(
      '/operacao/vouchers/novo?venda_id=v1&tipo=circuito'
    );
    expect(hrefEmitirVoucher({ tipo: null, vendaId: 'v1', reciboId: 'r2' })).toBe(
      '/operacao/vouchers/novo?venda_id=v1&recibo_id=r2'
    );
  });

  it('abre o voucher emitido no lugar certo', () => {
    expect(hrefVoucherEmitido('seguro', 'a')).toBe('/operacao/vouchers/servico/comprovante?id=a');
    expect(hrefVoucherEmitido('passagem', 'b')).toBe('/operacao/passagens/comprovante?id=b');
    expect(hrefVoucherEmitido('circuito', 'c')).toBe('/operacao/vouchers/c');
  });
});

describe('pré-preenchimento pela venda', () => {
  it('usa cliente, reserva, datas, produto e cidade sem sobrescrever o que foi digitado', () => {
    const base = servicoVazio('hotel');
    base.campos.cidade = 'Florença';
    const dados = preencherServicoDaVenda('hotel', base, {
      cliente: 'Maria Silva',
      produto: 'Hotel Artemide',
      numeroReserva: 'abc123',
      inicio: '2027-05-10',
      fim: '2027-05-13T00:00:00Z',
      cidade: 'Roma'
    });
    expect(dados.campos).toMatchObject({
      hotel: 'Hotel Artemide',
      cidade: 'Florença',
      check_in: '2027-05-10',
      check_out: '2027-05-13',
      localizador: 'ABC123'
    });
    expect(dados.passageiros[0].nome).toBe('MARIA SILVA');
  });

  it('leva produto e data para o primeiro item de passeios', () => {
    const dados = preencherServicoDaVenda('passeio', servicoVazio('passeio'), {
      produto: 'City tour Lisboa',
      inicio: '2027-06-01'
    });
    expect(dados.itens[0]).toMatchObject({ nome: 'City tour Lisboa', data: '2027-06-01' });
  });
});
