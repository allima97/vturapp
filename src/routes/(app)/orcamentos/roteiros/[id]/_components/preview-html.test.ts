import { describe, expect, it } from 'vitest';
import { buildRoteiroPreviewHtml } from './preview-html';
import {
  newDia,
  newHotel,
  newInvestimento,
  newPagamento,
  newPasseio,
  newTransporte
} from './tipos';

function entrada(cheio: boolean) {
  const t = (o: number, p: Partial<ReturnType<typeof newTransporte>>) => ({
    ...newTransporte(o),
    ...p
  });
  return {
    dias: cheio
      ? [
          {
            ...newDia(1),
            cidade: 'Lisboa',
            data: '2027-01-29',
            percurso: 'GRU → LIS',
            descricao: 'Chegada <b>e</b> check-in'
          },
          { ...newDia(2), cidade: 'Porto', data: '2027-01-31', descricao: 'Ribeira & vinhos' }
        ]
      : [],
    hoteis: cheio
      ? [
          {
            ...newHotel(1),
            cidade: 'Lisboa',
            hotel: 'Hotel A',
            data_inicio: '2027-01-29',
            data_fim: '2027-01-31',
            noites: 2,
            apto: 'Duplo'
          }
        ]
      : [],
    passeios: cheio
      ? [
          {
            ...newPasseio(1),
            cidade: 'Porto',
            passeio: 'Tour "Douro"',
            data_inicio: '2027-02-01',
            ingressos: 'Inclui almoço'
          },
          { ...newPasseio(2, 'Seguro'), passeio: 'Seguro viagem' }
        ]
      : [],
    transportes: cheio
      ? [
          t(1, {
            tipo: 'Aéreo',
            cia_aerea: 'LATAM',
            data_voo: '2027-01-30',
            hora_saida: '08:00',
            aeroporto_saida: 'GRU',
            aeroporto_chegada: 'LIS',
            trecho: 'GRU-LIS'
          }),
          t(2, {
            tipo: 'Aéreo',
            cia_aerea: 'Airlink',
            data_voo: '2027-01-29',
            hora_saida: '22:10',
            aeroporto_saida: 'CPT',
            aeroporto_chegada: 'JNB'
          }),
          t(3, {
            tipo: 'Carro',
            fornecedor: 'Hertz',
            data_inicio: '2027-02-01',
            data_fim: '2027-02-03',
            categoria: 'SUV'
          }),
          t(4, { tipo: 'Trem', descricao: 'Lisboa → Porto', data_inicio: '2027-01-31' })
        ]
      : [],
    investimentos: cheio
      ? [{ ...newInvestimento(1), tipo: 'Por pessoa', valor_por_pessoa: 12345.6 }]
      : [],
    pagamentos: cheio
      ? [
          {
            ...newPagamento(1),
            servico: 'Pacote',
            forma_pagamento: 'PIX',
            valor_total_com_taxas: 24691.2,
            condicao: 'Entrada + saldo',
            condicao_detalhe: '10x sem juros'
          }
        ]
      : [],
    opcionais: [],
    nome: 'Portugal <clássico>',
    clienteNome: cheio ? "Maria D'Ávila" : '',
    duracao: cheio ? '10 dias' : '',
    inicioCidade: cheio ? 'São Paulo' : '',
    fimCidade: cheio ? 'Porto' : '',
    incluiTexto: cheio ? 'Aéreo\nHotéis\nTraslados' : '',
    naoIncluiTexto: cheio ? 'Refeições' : '',
    informacoesImportantes: cheio ? 'Passaporte válido\nSeguro obrigatório' : '',
    mostrarInformacoesPdf: cheio,
    mostrarPagamentoPdf: cheio,
    incluirCabecalhoRodapePdf: cheio,
    mostrarRodapePdf: cheio,
    pdfSettings: cheio
      ? {
          consultor_nome: 'Ana',
          filial_nome: 'Filial SP',
          telefone: '11 9999-0000',
          whatsapp: '11999990000',
          email: 'a@b.com',
          rodape_texto: 'Rodapé',
          endereco_linha1: 'Rua X, 10'
        }
      : {},
    totalInvestimento: cheio ? 12345.6 : 0
  };
}

describe('HTML da prévia do roteiro', () => {
  it('escapa textos digitados pelo usuário', () => {
    const html = buildRoteiroPreviewHtml(entrada(true) as never);
    expect(html).toContain('Portugal &lt;clássico&gt;');
    expect(html).not.toContain('<clássico>');
    expect(html).toContain('Chegada &lt;b&gt;e&lt;/b&gt; check-in');
  });

  it('modelo Moderno usa um único título de voos com as companhias', () => {
    const html = buildRoteiroPreviewHtml(entrada(true) as never, undefined, 'moderno');
    expect(html).toMatch(/Voos • (LATAM • Airlink|Airlink • LATAM)/);
  });

  it('roteiro vazio ainda gera a página com o nome', () => {
    const html = buildRoteiroPreviewHtml(entrada(false) as never);
    expect(html).toContain('<!doctype html');
    expect(html).toContain('Portugal &lt;clássico&gt;');
  });
});
