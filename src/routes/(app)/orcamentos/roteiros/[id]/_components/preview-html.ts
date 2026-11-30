// HTML da prévia/PDF do roteiro (antes dentro do +page.svelte, ~940 linhas).
// Recebe o estado da tela em `entrada` e só lê; o corpo é o mesmo de antes.
import { VTUR_LOGO_URL } from '$lib/brand';
import { diffDaysISODate, formatISODateBR, parseISODateParts } from '$lib/date';
import { roteiroCardStyles } from '$lib/utils/printLayout';
import { roteiroCheckChips, roteiroPdfThemeCss, roteiroXChips } from '$lib/quote/roteiroPdfTheme';
import { roteiroFlightStyles, sortFlightsByDeparture } from '$lib/quote/printFlights';
import { MODERNO_CANON_CSS, ROT3_META_SEP, rot3ChecksHtml } from '$lib/quote/modernoCanon';
import { printHelperScriptTag } from '$lib/security/printHelper';
import { removerPasseiosIncorporados, type RoteiroOpcionalCidade } from '$lib/roteiroOpcionais';
import { formatBRL } from './formatadores';
import { renderPreviewDia } from './preview-dia';
import {
  buildRoteiroCardSection,
  categoriaPasseioPdf,
  renderPreviewCarros,
  renderPreviewFlights,
  renderPreviewHotels,
  renderPreviewInvestimentos,
  renderPreviewPasseios,
  renderPreviewSeguros,
  renderPreviewTrens,
  renderRot3Carros,
  renderRot3Passeios,
  renderRot3Seguros,
  renderRot3Trens
} from './preview-cards';
import { nomeCidadeNoPdf } from './preview-cidade';
import type {
  RotDia,
  RotHotel,
  RotInvestimento,
  RotPagamento,
  RotPasseio,
  RotTransporte
} from './tipos';

export type PdfSettings = {
  consultor_nome?: string;
  filial_nome?: string;
  endereco_linha1?: string;
  endereco_linha2?: string;
  endereco_linha3?: string;
  telefone?: string;
  whatsapp?: string;
  whatsapp_codigo_pais?: string;
  email?: string;
  rodape_texto?: string;
  imagem_complementar_url?: string;
  imagem_complementar_path?: string;
};

export type PreviewPdfAssets = {
  qrUrl: string | null;
  complementUrl: string | null;
};

export type DadosPreviewRoteiro = {
  dias: RotDia[];
  hoteis: RotHotel[];
  passeios: RotPasseio[];
  transportes: RotTransporte[];
  investimentos: RotInvestimento[];
  pagamentos: RotPagamento[];
  opcionais: RoteiroOpcionalCidade[];
  nome: string;
  clienteNome: string;
  duracao: string;
  inicioCidade: string;
  fimCidade: string;
  incluiTexto: string;
  naoIncluiTexto: string;
  informacoesImportantes: string;
  mostrarInformacoesPdf: boolean;
  mostrarPagamentoPdf: boolean;
  incluirCabecalhoRodapePdf: boolean;
  mostrarRodapePdf: boolean;
  pdfSettings: PdfSettings;
  totalInvestimento: number;
};

export function escapePreviewHtml(value: string | number | null | undefined) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPreviewList(items: string[]) {
  const filtered = items.map((item) => String(item || '').trim()).filter(Boolean);
  if (filtered.length === 0) {
    return '<p class="empty">Nenhum conteúdo informado.</p>';
  }
  return `<ul>${filtered.map((item) => `<li>${escapePreviewHtml(item)}</li>`).join('')}</ul>`;
}

export function buildPreviewCards<T>(items: T[], render: (item: T, index: number) => string) {
  if (items.length === 0) {
    return '<p class="empty">Nenhum conteúdo informado.</p>';
  }
  return items.map(render).join('');
}

export function formatPreviewDate(value: string | null | undefined) {
  const formatted = formatISODateBR(value);
  return formatted === '-' ? '' : formatted;
}

export function faixaPeriodo(start: string, end: string) {
  const inicio = parseISODateParts(start);
  const fim = parseISODateParts(end);
  if (!inicio) return formatPreviewDate(end);
  if (!fim || inicio.iso === fim.iso) return formatISODateBR(inicio.iso);
  const dia = String(inicio.day).padStart(2, '0');
  const mes = String(inicio.month).padStart(2, '0');
  if (inicio.year === fim.year) return `${dia}/${mes} a ${formatISODateBR(fim.iso)}`;
  return `${formatISODateBR(inicio.iso)} a ${formatISODateBR(fim.iso)}`;
}

export function buildPreviewSection(title: string, content: string) {
  if (!content.trim()) return '';
  return `<section class="section"><h2>${escapePreviewHtml(title)}</h2><div class="grid">${content}</div></section>`;
}

export function buildPreviewListSection(
  title: string,
  items: string[],
  chips: boolean | 'x' = false
) {
  const filtered = items.map((item) => String(item || '').trim()).filter(Boolean);
  if (filtered.length === 0) return '';
  const body =
    chips === 'x'
      ? roteiroXChips(filtered, escapePreviewHtml)
      : chips
        ? roteiroCheckChips(filtered, escapePreviewHtml)
        : buildPreviewList(filtered);
  return `<section class="section"><h2>${escapePreviewHtml(title)}</h2>${body}</section>`;
}

export function buildRoteiroPreviewHtml(
  entrada: DadosPreviewRoteiro,
  assets: PreviewPdfAssets = { qrUrl: null, complementUrl: null },
  modeloInicial: 'completo' | 'moderno' = 'completo'
) {
  const {
    dias,
    hoteis,
    passeios,
    transportes,
    investimentos,
    pagamentos,
    opcionais,
    nome,
    clienteNome,
    duracao,
    inicioCidade,
    fimCidade,
    incluiTexto,
    naoIncluiTexto,
    informacoesImportantes,
    mostrarInformacoesPdf,
    mostrarPagamentoPdf,
    incluirCabecalhoRodapePdf,
    mostrarRodapePdf,
    pdfSettings,
    totalInvestimento
  } = entrada;
  const diasItems = dias.filter((dia) => dia.cidade || dia.percurso || dia.data || dia.descricao);
  const diasHtml =
    diasItems.length > 0
      ? buildPreviewCards(diasItems, (dia, index) =>
          renderPreviewDia(dia, index, formatPreviewDate)
        )
      : '';

  const transportesItems = sortFlightsByDeparture(
    transportes.filter((item) => item.trecho || item.cia_aerea || item.fornecedor || item.data_voo)
  );
  const transportesHtml = renderPreviewFlights(transportesItems, formatPreviewDate);

  const hoteisItems = hoteis.filter((item) => item.hotel || item.cidade);
  const hoteisHtml = renderPreviewHotels(hoteisItems, formatPreviewDate);

  const passeiosItems = passeios.filter((item) => item.passeio || item.cidade);
  const passeiosGerais = passeiosItems.filter((item) => categoriaPasseioPdf(item.tipo) === 'geral');
  const carrosItems = passeiosItems.filter((item) => categoriaPasseioPdf(item.tipo) === 'carro');
  const trensItems = passeiosItems.filter((item) => categoriaPasseioPdf(item.tipo) === 'trem');
  const segurosItems = passeiosItems.filter((item) => categoriaPasseioPdf(item.tipo) === 'seguro');
  const ingressosItems = passeiosItems.filter(
    (item) => categoriaPasseioPdf(item.tipo) === 'ingresso'
  );
  const passeiosHtml = renderPreviewPasseios(passeiosGerais, formatPreviewDate);
  const carrosHtml = renderPreviewCarros(carrosItems, formatPreviewDate);
  const trensHtml = renderPreviewTrens(trensItems, formatPreviewDate);
  const segurosHtml = renderPreviewSeguros(segurosItems, formatPreviewDate);
  // Ingressos: card próprio, no mesmo formato dos passeios em cada estilo.
  const ingressosHtml = renderPreviewPasseios(ingressosItems, formatPreviewDate);

  const investimentosItems = investimentos.filter(
    (item) =>
      item.tipo || Number(item.valor_por_pessoa || 0) > 0 || Number(item.valor_por_apto || 0) > 0
  );
  const investimentosHtml = renderPreviewInvestimentos(investimentosItems);
  const investimentoTotalTexto =
    totalInvestimento > 0
      ? `${investimentos[0]?.tipo === 'Por apto' ? 'Total por apto' : 'Total por pessoa'}: R$ ${formatBRL(totalInvestimento)}`
      : '';

  const pagamentosItems = pagamentos.filter(
    (item) => item.servico || item.forma_pagamento || item.condicao || item.valor_total_com_taxas
  );
  const pagamentosHtml =
    pagamentosItems.length > 0
      ? buildPreviewCards(
          pagamentosItems,
          (item) =>
            `<article class="card compact"><h3>${escapePreviewHtml(item.servico || 'Pagamento')}</h3><p>${escapePreviewHtml([item.forma_pagamento, item.valor_total_com_taxas != null ? `R$ ${formatBRL(Number(item.valor_total_com_taxas || 0))}` : ''].filter(Boolean).join(' • '))}</p></article>`
        )
      : '';

  // ── Investimento e Pagamento (compartilhado Padrão + Moderno) ──────────
  let rot3InvestHtmlShared = '';
  if (investimentosItems.length > 0) {
    // O Tipo da 1ª linha define o quadro: "Por pessoa" (valor × pessoas) ou
    // "Por apto" (valor × apartamentos).
    const porApto = String(investimentosItems[0]?.tipo || '').trim() === 'Por apto';
    const qtdAdultos = Number(investimentosItems[0]?.qtd_apto || 1) || 1;
    const somaLinhas = investimentosItems.reduce(
      (s, i) =>
        s +
        (Number(i.valor_por_apto || 0) ||
          Number(i.valor_por_pessoa || 0) * (Number(i.qtd_apto || 1) || 1)),
      0
    );
    const totalAdultos = somaLinhas || totalInvestimento * qtdAdultos;
    const unidade = porApto
      ? qtdAdultos !== 1
        ? 'APTOS'
        : 'APTO'
      : qtdAdultos !== 1
        ? 'PESSOAS'
        : 'PESSOA';
    const rotuloTotal = `TOTAL DA VIAGEM (${qtdAdultos} ${unidade})`;
    const rotuloUnit = porApto ? 'POR APTO' : 'POR PESSOA';
    const subTotal = porApto
      ? `Valor total da proposta para ${qtdAdultos} apartamento${qtdAdultos !== 1 ? 's' : ''}`
      : `Valor total da proposta para ${qtdAdultos} pessoa${qtdAdultos !== 1 ? 's' : ''}`;
    const subPessoa = porApto ? 'Valor por apartamento' : 'Valor individual por pessoa';
    const dtHoje = new Date();
    const dtAm = new Date(dtHoje);
    dtAm.setDate(dtAm.getDate() + 1);
    const fDt = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const emis = fDt(dtHoje);
    const valid = fDt(dtAm);
    const consultorNome = pdfSettings?.consultor_nome || '';
    const _icoP = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="display:inline;vertical-align:middle;margin-right:4px;margin-bottom:1px"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`;
    const _icoG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="display:inline;vertical-align:middle;margin-right:4px;margin-bottom:1px"><circle cx="8" cy="8" r="3.5"/><circle cx="16" cy="9" r="2.5"/><path d="M1 20c0-3.5 3.1-6 8-6s7.5 2.3 8 5.5"/><path d="M18 15c2.5.5 5 2 5 5" stroke-dasharray="3 2"/></svg>`;
    const _icoClock = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline;vertical-align:middle;margin-right:5px;margin-bottom:1px;opacity:0.85"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>`;
    rot3InvestHtmlShared = `<div class="rot3-inv-box">
        <div class="rot3-inv-col">
          <div class="rot3-inv-label">${_icoP}${rotuloUnit}</div>
          <div class="rot3-inv-valor">R$&nbsp;${formatBRL(totalInvestimento)}</div>
          <div class="rot3-inv-sub">${subPessoa}</div>
        </div>
        <div class="rot3-inv-divider"></div>
        <div class="rot3-inv-col">
          <div class="rot3-inv-label">${_icoG}${rotuloTotal}</div>
          <div class="rot3-inv-valor">R$&nbsp;${formatBRL(totalAdultos)}</div>
          <div class="rot3-inv-sub">${subTotal}</div>
        </div>
      </div>
      <div class="rot3-inv-footer rot3-inv-footer--padrao">${_icoClock}Emissão em ${emis}&nbsp;•&nbsp;Tarifas válidas até ${valid}${consultorNome ? `&nbsp;•&nbsp;Reserve com ${escapePreviewHtml(consultorNome)} via WhatsApp` : ''}</div>`;
  }

  let rot3PagamentosHtmlShared = '';
  if (pagamentosItems.length > 0) {
    // "(N Paxs)" no cabeçalho só quando o investimento é por pessoa.
    const qtdPaxPag =
      String(investimentosItems[0]?.tipo || '').trim() === 'Por apto'
        ? 0
        : Number(investimentosItems[0]?.qtd_apto || 0) || 0;
    const paxLabel = qtdPaxPag > 1 ? ` (${qtdPaxPag} Pax${qtdPaxPag > 1 ? 's' : ''})` : '';
    const colHdrPag = `<div class="rot3-pag-header-row rot3-pag-header-row--padrao">
        <div class="rot3-pag-h1">Modalidade</div>
        <div class="rot3-pag-h2">Condição Comercial</div>
        <div class="rot3-pag-h3">Valor Total${paxLabel}</div>
      </div>`;
    const rowsPag = pagamentosItems
      .map((p) => {
        const modalidade = escapePreviewHtml(String(p.forma_pagamento || '—').trim());
        const servicoRaw = String(p.servico || '').trim();
        const nlIdx = servicoRaw.indexOf('\n');
        const ptIdx = servicoRaw.indexOf('. ');
        const splitIdx = nlIdx >= 0 ? nlIdx : ptIdx >= 0 && ptIdx < 80 ? ptIdx + 1 : -1;
        const condTitulo = String(p.condicao || '').trim()
          ? escapePreviewHtml(String(p.condicao).trim())
          : splitIdx > 0
            ? escapePreviewHtml(servicoRaw.slice(0, splitIdx).trim())
            : escapePreviewHtml(servicoRaw);
        const condDesc = String(p.condicao_detalhe || '').trim()
          ? escapePreviewHtml(String(p.condicao_detalhe).trim())
          : !String(p.condicao || '').trim() && splitIdx > 0
            ? escapePreviewHtml(servicoRaw.slice(splitIdx).trim())
            : '';
        const valorTotal = p.valor_total_com_taxas
          ? `R$&nbsp;${formatBRL(Number(p.valor_total_com_taxas))}`
          : '—';
        const valorPax = String(p.valor_detalhe || '').trim()
          ? escapePreviewHtml(String(p.valor_detalhe).trim())
          : p.valor_total_com_taxas && qtdPaxPag > 1
            ? `R$&nbsp;${formatBRL(Number(p.valor_total_com_taxas) / qtdPaxPag)}&nbsp;/ pax`
            : '';
        return `<div class="rot3-pag-row">
          <div class="rot3-pag-c1">
            <div class="rot3-pag-modal">${modalidade}</div>
            ${String(p.forma_detalhe || '').trim() ? `<div class="rot3-pag-pax">${escapePreviewHtml(String(p.forma_detalhe).trim())}</div>` : ''}
          </div>
          <div class="rot3-pag-c2">
            ${condTitulo ? `<div class="rot3-pag-cond-titulo">${condTitulo}</div>` : ''}
            ${condDesc ? `<div class="rot3-pag-cond-desc">${condDesc}</div>` : ''}
          </div>
          <div class="rot3-pag-c3">
            <div class="rot3-pag-valor">${valorTotal}</div>
            ${valorPax ? `<div class="rot3-pag-pax">${valorPax}</div>` : ''}
          </div>
        </div>`;
      })
      .join('');
    const obsGerais = `<div class="rot3-pag-obs"><span class="rot3-pag-obs-label">Observações Gerais:</span> Valores sujeitos à disponibilidade e alteração sem aviso prévio até a efetivação da reserva. Os passeios opcionais não estão incluídos no valor total do pacote e podem ser adicionados a qualquer momento conforme preferência dos viajantes.</div>`;
    rot3PagamentosHtmlShared = `<div class="rot3-pag-tabela">${colHdrPag}${rowsPag}${obsGerais}</div>`;
  }

  const includesSection = buildPreviewListSection('O roteiro inclui', incluiTexto.split('\n'));
  const excludesSection = buildPreviewListSection(
    'O roteiro não inclui',
    naoIncluiTexto.split('\n')
  );
  const infoSection = buildPreviewListSection(
    'Informações importantes',
    informacoesImportantes.split('\n')
  );

  const footerLines = String(pdfSettings.rodape_texto || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rightLines = [
    pdfSettings.consultor_nome ? `Consultor: ${pdfSettings.consultor_nome}` : '',
    pdfSettings.telefone ? `Telefone: ${pdfSettings.telefone}` : '',
    pdfSettings.whatsapp ? `WhatsApp: ${pdfSettings.whatsapp}` : '',
    pdfSettings.email ? `E-mail: ${pdfSettings.email}` : ''
  ].filter(Boolean);

  const citiesLine = [inicioCidade, fimCidade].filter(Boolean).join(' • ');
  const periodText = (() => {
    const firstDia =
      diasItems.find((item) => item.data)?.data ||
      transportesItems.find((item) => item.data_voo || item.data_inicio)?.data_voo ||
      transportesItems.find((item) => item.data_inicio)?.data_inicio ||
      '';
    const lastDia =
      [...diasItems].reverse().find((item) => item.data)?.data ||
      [...transportesItems]
        .reverse()
        .find((item) => item.data_fim || item.data_voo || item.data_inicio)?.data_fim ||
      '';
    if (firstDia && lastDia) return faixaPeriodo(firstDia, lastDia);
    return formatPreviewDate(firstDia || lastDia);
  })();

  const headerCardHtml = `
      <section class="preview-header-card">
        <table class="preview-header-table">
          <tbody>
            <tr>
              <td class="preview-header-left">
                <img src="${VTUR_LOGO_URL}" class="preview-logo" alt="VTur" />
                <div class="preview-header-copy">
                  ${pdfSettings.filial_nome ? `<div>${escapePreviewHtml(`Filial: ${pdfSettings.filial_nome}`)}</div>` : ''}
                  ${pdfSettings.endereco_linha1 ? `<div>${escapePreviewHtml(pdfSettings.endereco_linha1)}</div>` : ''}
                  ${pdfSettings.endereco_linha2 ? `<div>${escapePreviewHtml(pdfSettings.endereco_linha2)}</div>` : ''}
                  ${pdfSettings.endereco_linha3 ? `<div>${escapePreviewHtml(pdfSettings.endereco_linha3)}</div>` : ''}
                </div>
              </td>
              <td class="preview-header-right">
                <table class="preview-header-right-inner">
                  <tbody>
                    <tr>
                      <td class="preview-right-lines">
                        ${assets.qrUrl ? '<div class="preview-qr-label">Aponte para o QR Code abaixo e chame o consultor:</div>' : ''}
                        ${rightLines.map((line) => `<div>${escapePreviewHtml(line)}</div>`).join('')}
                      </td>
                      ${assets.qrUrl ? `<td class="preview-qr-cell"><img src="${escapePreviewHtml(assets.qrUrl)}" class="preview-qr" alt="QR Code WhatsApp" /></td>` : ''}
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="preview-header-divider"></div>
      </section>`;

  const titleCardHtml = `
      <section class="preview-title-card">
        <div class="preview-title-kicker">Roteiro Personalizado</div>
        <h1 class="preview-title-name">${escapePreviewHtml(nome || 'Roteiro')}</h1>
        ${clienteNome ? `<div class="mu preview-title-meta">Para: <b style="color:#1F2937">${escapePreviewHtml(clienteNome)}</b></div>` : ''}
        ${citiesLine ? `<div class="mu preview-title-meta">Cidades: <b style="color:#1F2937">${escapePreviewHtml(citiesLine)}</b></div>` : ''}
      </section>`;
  const summaryBandHtml = periodText
    ? `<div class="rot-band"><div><b>Período</b><span>${escapePreviewHtml(periodText)}</span></div>${duracao ? `<div><b>Duração</b><span>${escapePreviewHtml(duracao)} dias</span></div>` : ''}</div>`
    : '';

  const footerHtml =
    footerLines.length > 0
      ? `<section class="preview-footer-card"><div>${footerLines.map((line) => escapePreviewHtml(line)).join('<br/>')}</div>${assets.complementUrl ? `<div class="preview-complement-img"><img src="${escapePreviewHtml(assets.complementUrl)}" alt="Imagem complementar" /></div>` : ''}</section>`
      : '';

  const cidadeOrigemResumo = nomeCidadeNoPdf(
    (inicioCidade.split('•')[0] || '').trim()
  ).toLowerCase();
  const cidadesResumo: string[] = [];
  for (const dia of diasItems) {
    const cidadeCurta = nomeCidadeNoPdf((dia.cidade || '').trim());
    if (
      cidadeCurta &&
      cidadeCurta.toLowerCase() !== cidadeOrigemResumo &&
      !cidadesResumo.includes(cidadeCurta)
    )
      cidadesResumo.push(cidadeCurta);
  }
  const resumoRoteiroHtml = cidadesResumo.length
    ? `<div class="rot2-bloco"><div class="rot2-bloco-label">Resumo do Roteiro</div><div class="rot2-rota">${escapePreviewHtml(cidadesResumo.join(' → '))}</div></div>`
    : '';

  let cidadeAnterior = '';
  const rot2DiasHtml = diasItems.length
    ? diasItems
        .map((dia, index) => {
          const cidadeCurta = nomeCidadeNoPdf((dia.cidade || '').trim());
          const percursoTxt = (dia.percurso || '').trim();
          let rota = percursoTxt;
          if (!rota && cidadeCurta) {
            rota =
              cidadeAnterior && cidadeAnterior !== cidadeCurta
                ? `${cidadeAnterior} → ${cidadeCurta}`
                : cidadeCurta;
          }
          if (cidadeCurta) cidadeAnterior = cidadeCurta;
          const dataMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dia.data || '');
          const dataTxt = dataMatch
            ? `${dataMatch[3]}/${dataMatch[2]}`
            : dia.data
              ? formatPreviewDate(dia.data)
              : '';
          const rotaSetas = rota.replace(/\s+-\s+/g, ' → ');
          const cabecalho = [`Dia ${index + 1}`, dataTxt, rotaSetas].filter(Boolean).join(' • ');
          return `<div class="rot2-dia">
              <div class="rot2-dia-head">${escapePreviewHtml(cabecalho)}</div>
              ${dia.descricao ? `<p>${escapePreviewHtml(dia.descricao).replace(/\n/g, '<br>')}</p>` : ''}
            </div>`;
        })
        .join('')
    : '';

  const rot2MetaLinha = [
    periodText ? `Período: ${periodText}` : '',
    duracao ? `Duração: ${duracao} dias` : ''
  ]
    .filter(Boolean)
    .join(' • ');

  const itinerarioBodyHtml = `
      <div class="rot2-doc">
        <div class="rot2-kicker">Roteiro Personalizado</div>
        <h1 class="rot2-title">${escapePreviewHtml((nome || 'Roteiro').toUpperCase())}</h1>
        ${clienteNome ? `<div class="rot2-para">Para: ${escapePreviewHtml(clienteNome)}</div>` : ''}
        ${rot2MetaLinha ? `<div class="rot2-meta">${escapePreviewHtml(rot2MetaLinha)}</div>` : ''}
        ${resumoRoteiroHtml}
        ${rot2DiasHtml ? `<section class="rot2-itin"><h2>Itinerário Detalhado</h2>${rot2DiasHtml}</section>` : ''}
      </div>
      ${buildRoteiroCardSection('Passagem Aérea', transportesHtml, 'preview-airfare-section')}
      ${buildRoteiroCardSection('Aluguel de Carro', carrosHtml, 'preview-carros-section')}
      ${buildRoteiroCardSection('Hotéis Sugeridos', hoteisHtml, 'preview-hotels-section')}
      ${buildRoteiroCardSection('Trem', trensHtml, 'preview-trens-section')}
      ${buildRoteiroCardSection('Passeios e Serviços', passeiosHtml, 'preview-passeios-section')}
      ${buildRoteiroCardSection('Ingressos', ingressosHtml, 'preview-ingressos-section')}
      ${buildRoteiroCardSection('Seguro Viagem', segurosHtml, 'preview-seguros-section')}
      ${rot3InvestHtmlShared ? `<section class="roteiro-print-section preview-investimento-section"><h2 class="rot-sh" style="text-align:center;font-size:14px;justify-content:center;">Investimento</h2>${rot3InvestHtmlShared}</section>` : buildRoteiroCardSection('Investimento', investimentosHtml, 'preview-investimento-section', investimentoTotalTexto)}
      ${mostrarPagamentoPdf && rot3PagamentosHtmlShared ? `<section class="roteiro-print-section preview-pagamento-section"><h2 class="rot-sh" style="text-align:center;font-size:14px;justify-content:center;">Pagamento</h2>${rot3PagamentosHtmlShared}</section>` : mostrarPagamentoPdf ? buildPreviewSection('Pagamento', pagamentosHtml) : ''}
      ${buildPreviewListSection('O que está incluído', incluiTexto.split('\n'), true)}
      ${buildPreviewListSection('O que não está incluído', naoIncluiTexto.split('\n'), 'x')}
      ${mostrarInformacoesPdf ? buildPreviewListSection('Informações Importantes', informacoesImportantes.split('\n')) : ''}
      ${incluirCabecalhoRodapePdf && mostrarRodapePdf ? footerHtml : ''}
      <div class="rot2-doc-footer">Roteiro Personalizado${nome ? ` • ${escapePreviewHtml(nome)}` : ''}</div>`;

  // ── Modelo Moderno ────────────────────────────────────────────────────
  let cidadeAnterior2 = '';
  const rot3DiasHtml = diasItems.length
    ? diasItems
        .map((dia, index) => {
          const cidadeCurta = nomeCidadeNoPdf((dia.cidade || '').trim());
          const percursoTxt = (dia.percurso || '').trim();
          let rota = percursoTxt;
          if (!rota && cidadeCurta) {
            rota =
              cidadeAnterior2 && cidadeAnterior2 !== cidadeCurta
                ? `${cidadeAnterior2} → ${cidadeCurta}`
                : cidadeCurta;
          }
          if (cidadeCurta) cidadeAnterior2 = cidadeCurta;
          const dataMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dia.data || '');
          const diaDDMM = dataMatch ? `${dataMatch[3]}/${dataMatch[2]}` : '';
          const pillLabel = [`Dia ${index + 1}`, diaDDMM].filter(Boolean).join(' • ');
          const rotaSetas = rota.replace(/\s+-\s+/g, ' → ');
          return `<div class="rot3-dia">
              <div class="rot3-dia-pill-col">
                <div class="rot3-dia-pill">${escapePreviewHtml(pillLabel)}</div>
              </div>
              <div class="rot3-dia-mid">
                <div class="rot3-dia-dot"></div>
              </div>
              <div class="rot3-dia-body">
                ${rotaSetas ? `<div class="rot3-dia-rota">${escapePreviewHtml(rotaSetas)}</div>` : ''}
                ${dia.descricao ? `<p class="rot3-dia-desc">${escapePreviewHtml(dia.descricao).replace(/\n/g, '<br>')}</p>` : ''}
              </div>
            </div>`;
        })
        .join('')
    : '';

  // Resumo do Moderno: cidades do itinerário (na ordem dos dias) + todas as
  // "Cidades Visitadas" (mesma informação que o modelo completo exibe em "Cidades:").
  const rot3SplitCidades = (valor: string | null | undefined) =>
    String(valor || '')
      .split(/\s*[•|\/]\s*/)
      .map((parte) => nomeCidadeNoPdf(parte.trim()))
      .filter(Boolean);
  const rot3Visitadas = rot3SplitCidades([inicioCidade, fimCidade].filter(Boolean).join(' • '));
  const rot3Tem = (lista: string[], cidade: string) =>
    lista.some((item) => item.toLowerCase() === cidade.toLowerCase());
  const rot3PrimeiroTrecho = String(transportesItems[0]?.trecho || '');
  const rot3OrigemVoo = nomeCidadeNoPdf(
    (rot3PrimeiroTrecho.split(/\s*(?:→|->|—|--)\s*|\s+[-–]\s+/)[0] || '').trim()
  );
  const rot3CidadesResumo: string[] = [];
  for (const dia of diasItems) {
    for (const c of rot3SplitCidades(dia.cidade)) {
      // cidade de embarque (ex.: São Paulo) só entra se estiver nas Cidades Visitadas
      const ehOrigem =
        rot3OrigemVoo &&
        c.toLowerCase() === rot3OrigemVoo.toLowerCase() &&
        !rot3Tem(rot3Visitadas, c);
      if (!ehOrigem && !rot3Tem(rot3CidadesResumo, c)) rot3CidadesResumo.push(c);
    }
  }
  for (const c of rot3Visitadas) {
    if (!rot3Tem(rot3CidadesResumo, c)) rot3CidadesResumo.push(c);
  }

  const _calIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;margin-right:3px;position:relative;top:-1px"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const _clkIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;margin-right:3px;position:relative;top:-1px"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
  const rot3MetaItens = [
    periodText
      ? `${_calIcon}<b>Período:</b> <span class="rot3-meta-val">${escapePreviewHtml(periodText)}</span>`
      : '',
    duracao
      ? `${_clkIcon}<b>Duração:</b> <span class="rot3-meta-val">${escapePreviewHtml(duracao)} dias</span>`
      : ''
  ].filter(Boolean);

  // ── Moderno: section wrapper helper
  const buildRot3Secao = (titulo: string, conteudo: string) => {
    if (!conteudo.trim()) return '';
    return `<section class="rot3-secao"><h2 class="rot3-secao-titulo">${escapePreviewHtml(titulo)}</h2>${conteudo}</section>`;
  };

  // ── Moderno: bordered info/list box
  const buildRot3InfoBox = (items: string[], tipo?: 'inclui' | 'naoinclui') => {
    const filtered = items.map((s) => String(s || '').trim()).filter(Boolean);
    if (!filtered.length) return '';
    const icoVerde = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" style="display:inline;vertical-align:middle;margin-right:5px;flex-shrink:0"><circle cx="6" cy="6" r="5.5" fill="#16A34A" opacity="0.15"/><path d="M3.2 6l1.8 1.8L9 4" stroke="#16A34A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const icoVerm = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" style="display:inline;vertical-align:middle;margin-right:5px;flex-shrink:0"><circle cx="6" cy="6" r="5.5" fill="#DC2626" opacity="0.15"/><path d="M4 4l4 4M8 4l-4 4" stroke="#DC2626" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const ico = tipo === 'inclui' ? icoVerde : tipo === 'naoinclui' ? icoVerm : '';
    return `<div class="rot3-info-box"><ul class="rot3-info-list rot3-info-list--icon">${filtered.map((s) => `<li>${ico}${escapePreviewHtml(s)}</li>`).join('')}</ul></div>`;
  };

  // ── Moderno: Passagem Aérea — cards verticais com cores rot3
  let rot3FlightsHtml = '';
  if (transportesItems.length > 0) {
    // Um único grupo, na ordem de embarque: "Voos • LATAM • Airlink"
    const cias = transportesItems
      .map((t) => String(t.cia_aerea || '').trim())
      .filter(
        (cia, i, todas) =>
          cia && todas.findIndex((c) => c.toLowerCase() === cia.toLowerCase()) === i
      );
    const groupsMap = new Map<string, typeof transportesItems>([
      [['Voos', ...cias].join(' • '), transportesItems]
    ]);
    let inner = '';
    for (const [gk, grpItems] of groupsMap) {
      inner += `<div class="rot3-grupo-header">${escapePreviewHtml(gk)}</div>`;
      for (const t of grpItems) {
        const trechoPartes = (t.trecho || '').split(/\s*(?:→|->|—|--)\s*|\s+[-–]\s+/);
        const cidOrig = nomeCidadeNoPdf((trechoPartes[0] || '').trim());
        const cidDest = nomeCidadeNoPdf((trechoPartes[1] || '').trim());
        const trechoDisplay =
          cidOrig && cidDest
            ? `${escapePreviewHtml(cidOrig)} → ${escapePreviewHtml(cidDest)}`
            : escapePreviewHtml(t.trecho || '');
        const descVoo = String(t.descricao || '').trim();
        const dSaida = formatPreviewDate(t.data_voo || t.data_inicio || '');
        const aeOrig = (t.aeroporto_saida || '').split(',')[0].trim().toUpperCase();
        const aeDest = (t.aeroporto_chegada || '').split(',')[0].trim().toUpperCase();
        const horaSaida = (t.hora_saida || '').replace(/\s*\(\+\d+\)\s*$/, '').trim();
        const horaCheg = (t.hora_chegada || '').replace(/\s*\(\+\d+\)\s*$/, '').trim();
        // Mesmo cálculo do modelo completo (sem depender de fuso/horário de verão).
        const offDias = diffDaysISODate(t.data_voo || t.data_inicio, t.data_fim);
        const dOff = offDias != null && offDias > 0 ? offDias : 0;
        const plusHtml = dOff > 0 ? ` +${dOff}` : '';
        const fromPart = [aeOrig, horaSaida].filter(Boolean).join('\u00a0');
        const toPart = [aeDest, horaCheg].filter(Boolean).join('\u00a0');
        const rotaLine =
          fromPart || toPart
            ? `${escapePreviewHtml(fromPart)} → ${escapePreviewHtml(toPart)}${plusHtml}`
            : '';
        const dCheg = formatPreviewDate(t.data_fim || t.data_voo || '');
        // Mesma disposição do orçamento:
        // L1 cidades | horários | ✓ · L2 saída cidade • data | chegada cidade • data · L3 cia • voo
        const saidaLine = [cidOrig ? `Saída de ${escapePreviewHtml(cidOrig)}` : 'Saída', dSaida]
          .filter(Boolean)
          .join(' • ');
        const chegLine = [cidDest ? `Chegada em ${escapePreviewHtml(cidDest)}` : 'Chegada', dCheg]
          .filter(Boolean)
          .join(' • ');
        const ciaVooLine = [
          t.cia_aerea ? escapePreviewHtml(t.cia_aerea) : '',
          descVoo ? `Voo ${escapePreviewHtml(descVoo)}` : ''
        ]
          .filter(Boolean)
          .join(' • ');
        const checks = ([t.classe_reserva, t.tarifa_nome] as (string | undefined)[]).filter((s) =>
          String(s || '').trim()
        );
        const c1 = `<div class="rot3-t">${trechoDisplay}</div><div class="rot3-s">${saidaLine}</div>${ciaVooLine ? `<div class="rot3-s">${ciaVooLine}</div>` : ''}`;
        const c2 = `${rotaLine ? `<div class="rot3-t">${rotaLine}</div>` : ''}${chegLine ? `<div class="rot3-s">${chegLine}</div>` : ''}`;
        const c3 = rot3ChecksHtml(checks.map((s) => escapePreviewHtml(String(s).trim())));
        inner += `<div class="rot3-row"><div class="rot3-c1">${c1}</div><div class="rot3-c2">${c2}</div><div class="rot3-c3">${c3}</div></div>`;
      }
    }
    rot3FlightsHtml = `<div class="rot3-tabela">${inner}</div>`;
  }

  // ── Moderno: Hotéis Sugeridos — tabela flat (Hotel & Destino | Período | Acomodação & Regime)
  let rot3HoteisHtml = '';
  if (hoteisItems.length > 0) {
    // Tabela flat com header e uma linha por hotel (sem agrupamento por cidade)
    const colHdrHotel = `<div class="rot3-hotel-header-row"><div>Hotel &amp; Destino</div><div>Período de Hospedagem</div><div>Acomodação &amp; Regime</div></div>`;
    let hoteisRows = '';
    for (const h of hoteisItems) {
      const ci = formatPreviewDate(h.data_inicio || '');
      const co = formatPreviewDate(h.data_fim || '');
      const nNoites = Number(h.noites || 0);
      const nts = nNoites > 0 ? `${nNoites} noite${nNoites !== 1 ? 's' : ''}` : '';
      const cidade = nomeCidadeNoPdf(h.cidade || '');
      const cidadeNts = [cidade, nts].filter(Boolean).join(' • ');
      const acomArr = ([h.apto, h.regime] as (string | undefined)[])
        .map((s) => String(s || '').trim())
        .filter(Boolean);
      const c1 = `<div class="rot3-t">${escapePreviewHtml(h.hotel || '—')}</div>${cidadeNts ? `<div class="rot3-a">${escapePreviewHtml(cidadeNts)}</div>` : ''}${h.categoria ? `<div class="rot3-s">${escapePreviewHtml(h.categoria)}</div>` : ''}`;
      const c2 = `${ci ? `<div class="rot3-s"><b>Check-in:</b> ${escapePreviewHtml(ci)}</div>` : ''}${co ? `<div class="rot3-s"><b>Check-out:</b> ${escapePreviewHtml(co)}</div>` : ''}`;
      const c3 = rot3ChecksHtml(acomArr.map((s) => escapePreviewHtml(s)));
      hoteisRows += `<div class="rot3-row"><div class="rot3-c1">${c1}</div><div class="rot3-c2">${c2}</div><div class="rot3-c3">${c3}</div></div>`;
    }
    rot3HoteisHtml = `<div class="rot3-tabela">${colHdrHotel}${hoteisRows}</div>`;
  }

  // ── Moderno: Investimento e Pagamento — reutilizam as variáveis compartilhadas
  // (rot3InvestHtmlShared e rot3PagamentosHtmlShared calculados acima)
  // Para o Moderno: re-gerar sem a classe --padrao no footer do investimento
  let rot3InvestHtml = '';
  if (rot3InvestHtmlShared) {
    rot3InvestHtml = rot3InvestHtmlShared.replace(
      'rot3-inv-footer rot3-inv-footer--padrao',
      'rot3-inv-footer'
    );
  }

  // ── Moderno: Passeios Opcionais
  let rot3OpcionaisHtml = '';
  // Padrão: mesmas linhas do Moderno, uma <tr> por passeio (cabeçalho repete na quebra de página).
  let opcionaisPadraoRowsHtml = '';
  {
    const opcionaisVisiveis = removerPasseiosIncorporados(opcionais, passeios);
    const normCid = (s: string) =>
      nomeCidadeNoPdf(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    const diaMes = (iso: string) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
      return m ? `${m[3]}/${m[2]}` : '';
    };
    // "Dia N • dd/mm": pela data informada ou pelo 1º dia do itinerário na cidade.
    const rotuloDia = (cidade: string, data?: string) => {
      const idx = data
        ? diasItems.findIndex((d) => (d.data || '').slice(0, 10) === data)
        : diasItems.findIndex((d) => normCid(d.cidade || '') === normCid(cidade));
      const dataRef = data || (idx >= 0 ? diasItems[idx].data || '' : '');
      const dm = diaMes(dataRef);
      return [idx >= 0 ? `Dia ${idx + 1}` : '', dm].filter(Boolean).join(' • ');
    };
    // Data de referência: a informada no passeio ou o 1º dia do itinerário na cidade.
    const dataReferencia = (cidade: string, data?: string) =>
      data ||
      (diasItems.find((d) => normCid(d.cidade || '') === normCid(cidade))?.data || '').slice(0, 10);
    const linhas = opcionaisVisiveis
      .flatMap((grupo) => grupo.passeios.map((p) => ({ cidade: grupo.cidade, ...p })))
      .filter((l) => String(l.nome || '').trim())
      .map((l, ordem) => ({ ...l, ordem, ref: dataReferencia(l.cidade, l.data) }))
      // Em ordem de dia; sem data vão para o fim, mantendo a ordem cadastrada.
      .sort((a, b) => (a.ref || '9999').localeCompare(b.ref || '9999') || a.ordem - b.ordem);
    if (linhas.length > 0) {
      const colHdrOpc = `<div class="rot3-hotel-header-row"><div>Destino</div><div>Atividade / Experiência Sugerida</div><div>Valor Estimado</div></div>`;
      const rowsOpc = linhas.map((l) => {
        const cidade = nomeCidadeNoPdf(l.cidade) || l.cidade;
        const dia = rotuloDia(l.cidade, l.data);
        const valor = typeof l.valor === 'number' && l.valor > 0 ? `R$ ${formatBRL(l.valor)}` : '';
        const unidade = String(l.valor_unidade || '').trim() || (valor ? 'Por pessoa' : '');
        const c1 = `<div class="rot3-t rot3-t--escuro">${escapePreviewHtml(cidade)}</div>${dia ? `<div class="rot3-s">${escapePreviewHtml(dia)}</div>` : ''}`;
        const c2 = `<div class="rot3-t rot3-t--escuro">${escapePreviewHtml(l.nome)}</div>${l.descricao ? `<div class="rot3-s">${escapePreviewHtml(l.descricao).replace(/\n/g, '<br>')}</div>` : ''}`;
        const c3 = `<div class="rot3-t rot3-t--escuro">${valor || 'Sob consulta'}</div>${unidade ? `<div class="rot3-s">${escapePreviewHtml(unidade)}</div>` : ''}`;
        return `<div class="rot3-row"><div class="rot3-c1">${c1}</div><div class="rot3-c2">${c2}</div><div class="rot3-c3">${c3}</div></div>`;
      });
      rot3OpcionaisHtml = `<div class="rot3-tabela rot3-tabela--opc">${colHdrOpc}${rowsOpc.join('')}</div>`;
      opcionaisPadraoRowsHtml = [colHdrOpc, ...rowsOpc]
        .map(
          (linha) =>
            `<tr><td class="roteiro-opc-td"><div class="rot3-tabela--opc">${linha}</div></td></tr>`
        )
        .join('');
    }
  }

  // ── Moderno: Formas de Pagamento (mesma estrutura de 3 colunas)
  let rot3PagModernoHtml = '';
  if (pagamentosItems.length > 0) {
    const qtdPax = Number(investimentosItems[0]?.qtd_apto || 0) || 0;
    const valorHdr =
      qtdPax > 0 ? `Valor Total (${qtdPax} ${qtdPax === 1 ? 'Pax' : 'Paxs'})` : 'Valor Total';
    const hdr = `<div class="rot3-hotel-header-row"><div>Modalidade</div><div>Condição Comercial</div><div>${valorHdr}</div></div>`;
    const linhasPag = pagamentosItems
      .map((pg) => {
        const modalidade = String(pg.forma_pagamento || '').trim() || '—';
        const servico = String(pg.servico || '').trim();
        const condTitulo = String(pg.condicao || '').trim() || servico;
        const condDesc = String(pg.condicao_detalhe || '').trim();
        const total = Number(pg.valor_total_com_taxas || 0);
        const valor = total > 0 ? `R$ ${formatBRL(total)}` : '—';
        const valorSub =
          String(pg.valor_detalhe || '').trim() ||
          (total > 0 && qtdPax > 1 ? `R$ ${formatBRL(total / qtdPax)} / pax` : '');
        const c1 = `<div class="rot3-t rot3-t--escuro">${escapePreviewHtml(modalidade)}</div>${String(pg.forma_detalhe || '').trim() ? `<div class="rot3-s">${escapePreviewHtml(String(pg.forma_detalhe).trim())}</div>` : ''}`;
        const c2 = `${condTitulo ? `<div class="rot3-t rot3-t--escuro">${escapePreviewHtml(condTitulo)}</div>` : ''}${condDesc ? `<div class="rot3-s">${escapePreviewHtml(condDesc).replace(/\n/g, '<br>')}</div>` : ''}`;
        const c3 = `<div class="rot3-t rot3-t--escuro">${valor}</div>${valorSub ? `<div class="rot3-s">${escapePreviewHtml(valorSub)}</div>` : ''}`;
        return `<div class="rot3-row"><div class="rot3-c1">${c1}</div><div class="rot3-c2">${c2}</div><div class="rot3-c3">${c3}</div></div>`;
      })
      .join('');
    const obs = `<div class="rot3-obs"><b>Observações Gerais:</b> Valores sujeitos à disponibilidade e alteração sem aviso prévio até a efetivação da reserva. Os passeios opcionais não estão incluídos no valor total do pacote e podem ser adicionados a qualquer momento conforme preferência dos viajantes.</div>`;
    rot3PagModernoHtml = `<div class="rot3-tabela rot3-tabela--pag">${hdr}${linhasPag}</div>${obs}`;
  }

  const rot3InfoTexto =
    informacoesImportantes.trim() ||
    [
      'Preços em real (R$) convertido ao câmbio do dia sujeito a alteração e disponibilidade da tarifa.',
      'Valor da criança válido somente quando acompanhada de dois adultos pagantes no mesmo apartamento.',
      'Este orçamento é apenas uma tomada de preço.',
      'Os serviços citados não estão reservados; a compra somente poderá ser confirmada após a confirmação dos fornecedores.',
      'Este orçamento foi feito com base na menor tarifa para os serviços solicitados, podendo sofrer alteração devido à disponibilidade de lugares no ato da compra.'
    ].join('\n');
  const rot3ModernoBodyHtml = `
      <div class="rot3-doc">
        <div class="rot3-kicker-bar"><span></span><span></span><span></span></div>
        <div class="rot3-kicker">Roteiro Personalizado</div>
        <h1 class="rot3-title">${escapePreviewHtml((nome || 'Roteiro').toUpperCase())}</h1>
        ${clienteNome ? `<div class="rot3-para"><b>Para:</b> ${escapePreviewHtml(clienteNome)}</div>` : ''}
        ${rot3MetaItens.length ? `<div class="rot3-meta">${rot3MetaItens.join(ROT3_META_SEP)}</div>` : ''}
        ${rot3CidadesResumo.length ? `<div class="rot3-bloco"><div class="rot3-bloco-label">Resumo do Roteiro</div><div class="rot3-rota">${rot3CidadesResumo.map((cid) => escapePreviewHtml(cid)).join('<span class="rot3-rota-sep">→</span>')}</div></div>` : ''}
        ${rot3DiasHtml ? `<section class="rot3-itin"><h2 class="rot3-itin-titulo">Itinerário Detalhado</h2><div class="rot3-dias-lista">${rot3DiasHtml}</div></section>` : ''}
      </div>
      ${buildRot3Secao('PASSAGEM AÉREA', rot3FlightsHtml)}
      ${carrosHtml.trim() ? buildRot3Secao('ALUGUEL DE CARRO', renderRot3Carros(carrosItems, formatPreviewDate) || carrosHtml) : ''}
      ${buildRot3Secao('HOTÉIS SUGERIDOS', rot3HoteisHtml)}
      ${trensHtml.trim() ? buildRot3Secao('TREM', renderRot3Trens(trensItems, formatPreviewDate) || renderPreviewTrens(trensItems, formatPreviewDate, { moderno: true })) : ''}
      ${passeiosHtml.trim() ? buildRot3Secao('PASSEIOS E SERVIÇOS', renderRot3Passeios(passeiosGerais, formatPreviewDate) || passeiosHtml) : ''}
      ${ingressosHtml.trim() ? buildRot3Secao('INGRESSOS', renderRot3Passeios(ingressosItems, formatPreviewDate) || ingressosHtml) : ''}
      ${rot3OpcionaisHtml ? buildRot3Secao('Passeios Opcionais', rot3OpcionaisHtml) : ''}
      ${segurosHtml.trim() ? buildRot3Secao('SEGURO VIAGEM', renderRot3Seguros(segurosItems, formatPreviewDate) || segurosHtml) : ''}
      ${buildRot3Secao('INVESTIMENTO', rot3InvestHtml)}
      ${incluiTexto.trim() ? buildRot3Secao('O QUE ESTÁ INCLUÍDO', buildRot3InfoBox(incluiTexto.split('\n'), 'inclui')) : ''}
      ${naoIncluiTexto.trim() ? buildRot3Secao('O QUE NÃO ESTÁ INCLUÍDO', buildRot3InfoBox(naoIncluiTexto.split('\n'), 'naoinclui')) : ''}
      ${
        mostrarInformacoesPdf
          ? `<div class="rot3-secao"><div class="rot3-infos"><div class="rot3-infos-titulo">Informações Importantes</div><ul>${rot3InfoTexto
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
              .map((s) => `<li>${escapePreviewHtml(s)}</li>`)
              .join('')}</ul></div></div>`
          : ''
      }
      ${mostrarPagamentoPdf && rot3PagModernoHtml ? buildRot3Secao('Formas de Pagamento', rot3PagModernoHtml) : ''}
      ${incluirCabecalhoRodapePdf && mostrarRodapePdf ? footerHtml : ''}
      <div class="rot3-doc-footer">Roteiro Personalizado${nome ? ` • ${escapePreviewHtml(nome)}` : ''}</div>`;

  const mostrarModerno = modeloInicial === 'moderno';
  const mostrarItinerario = false; // opção removida do seletor

  return `<!doctype html>
      <html lang="pt-BR">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>${escapePreviewHtml(nome || 'Roteiro')}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; }
            .shell { max-width: 960px; margin: 0 auto; padding: 24px; }
            .toolbar { position: sticky; top: 0; display: flex; justify-content: flex-end; gap: 12px; padding: 16px 0; background: #f8fafc; }
            .print-action { display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 8px; padding: 10px 16px; background: #0f766e; color: white; cursor: pointer; text-decoration: none; font-weight: 700; }
            .print-action:focus-visible { outline: 3px solid rgba(15, 118, 110, 0.28); outline-offset: 2px; }
            .preview-header-card, .preview-title-card, .preview-footer-card, .section { background: white; border: 1px solid #d1d5db; border-radius: 12px; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08); }
            .preview-header-card { padding: 12px 14px; margin: 0 0 12px 0; }
            .preview-header-table { width: 100%; border-collapse: separate; border-spacing: 0; }
            .preview-header-left, .preview-header-right { vertical-align: top; }
            .preview-header-left { width: 52%; }
            .preview-header-right { width: 48%; font-size: 11px; color: #334155; }
            .preview-header-right-inner { width: 100%; border-collapse: separate; border-spacing: 0; }
            .preview-logo { max-width: 120px; max-height: 56px; width: auto; height: auto; object-fit: contain; }
            .preview-header-copy { font-size: 11px; color: #0f172a; margin: 8px 0 0 0; }
            .preview-right-lines { vertical-align: top; }
            .preview-qr-label { font-size: 9px; color: #475569; margin: 0 0 5px 0; }
            .preview-qr-cell { vertical-align: top; text-align: right; width: 76px; }
            .preview-qr { width: 66px; height: 66px; }
            .preview-header-divider { height: 1px; background: #dbe3f0; margin: 10px 0 0 0; }
            .preview-title-card { padding: 14px 16px; margin: 0 0 14px 0; }
            .preview-title-kicker { font-size: 18px; font-weight: 700; color: #1a2cc8; }
            .preview-title-name { font-size: 15px; font-weight: 700; color: #0f172a; margin: 6px 0 0 0; }
            .preview-title-meta { font-size: 12px; color: #334155; margin: 6px 0 0 0; }
            .section { margin-top: 24px; background: white; border-radius: 18px; padding: 22px; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08); }
            .section h2 { margin: 0 0 16px; font-size: 18px; }
            .grid { display: grid; gap: 12px; }
            .card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; }
            .card.compact h3 { margin-bottom: 6px; }
            .card h3 { margin: 0 0 8px; font-size: 15px; }
            .card p { margin: 0; line-height: 1.55; white-space: normal; }
            .roteiro-print-section { margin: 0 0 8px; }
            .roteiro-print-table { width: 100%; border-collapse: separate; border-spacing: 0; }
            .roteiro-print-table thead { display: table-header-group; }
            .roteiro-print-table tbody td.roteiro-opc-td { padding: 0; }
            .roteiro-opc-td .rot3-row { border-bottom: 0; }
            .roteiro-opc-td .rot3-hotel-header-row { border-bottom: 0; }
            .roteiro-print-section h2 { margin: 0; padding: 8px 12px; border: 0; background: transparent; color: #1B2C80; font: bold 11px Arial, Helvetica, sans-serif; text-align: left; }
            .roteiro-print-title-icon { width: 1em; height: 1em; margin-right: 0.35em; vertical-align: -0.15em; }
            .roteiro-print-subtitle { display: block; margin-top: 6px; font-size: 13px; font-weight: normal; }
            ${roteiroCardStyles}
            .roteiro-optional-item + .roteiro-optional-item { margin-top: 8px; }
            ${roteiroFlightStyles}
            .preview-table-wrap { overflow: visible; border: 0; border-radius: 0; }
            .preview-table { width: 100%; border-collapse: collapse; font-size: 12px; }
            .preview-table thead th { text-align: left; padding: 8px; border-bottom: 1px solid #cbd5e1; background: #eef2ff; color: #1e3a8a; }
            .preview-table tbody td { padding: 8px; border-bottom: 1px solid #e2e8f0; color: #475569; vertical-align: top; }
            .preview-table tbody tr:last-child td { border-bottom: 0; }
            .preview-footer-card { padding: 12px 14px; margin: 24px 0 12px 0; font-size: 10px; color: #64748b; }
            .preview-complement-img { margin: 12px 0 0 0; text-align: center; }
            .preview-complement-img img { max-height: 170px; max-width: 100%; }
            .meta { color: #475569; font-size: 13px; margin-bottom: 8px !important; }
            .empty { color: #64748b; font-style: italic; }
            ul { margin: 0; padding-left: 18px; }
            li { margin: 0 0 6px; }
            .rot3-pag-tabela { border: 1px solid #9aaac2; border-radius: 18px; overflow: hidden; margin-bottom: 8px; font-family: Georgia, "Times New Roman", serif; }
            .rot3-pag-header-row { display: flex; gap: 10px; background: #f8f9fb; border-bottom: 1px solid #9aaac2; font-size: 8.5pt; font-weight: 700; color: #1B2C80; padding: 7px 14px; }
            .rot3-pag-h1 { flex: 2; min-width: 0; }
            .rot3-pag-h2 { flex: 3; min-width: 0; }
            .rot3-pag-h3 { flex: 1.5; min-width: 0; text-align: right; }
            .rot3-pag-row { display: flex; gap: 10px; padding: 10px 14px; border-bottom: 1px solid #EEF2F7; break-inside: avoid; page-break-inside: avoid; }
            .rot3-pag-row:last-of-type { border-bottom: none; }
            .rot3-pag-c1 { flex: 2; min-width: 0; }
            .rot3-pag-c2 { flex: 3; min-width: 0; }
            .rot3-pag-c3 { flex: 1.5; min-width: 0; text-align: right; display: flex; flex-direction: column; gap: 3px; }
            .rot3-pag-modal { font-size: 9.5pt; font-weight: 700; color: #1B2C80; }
            .rot3-pag-cond-titulo { font-size: 8.5pt; font-weight: 700; color: #1a1a1a; margin-bottom: 2px; }
            .rot3-pag-cond-desc { font-size: 8pt; color: #374151; line-height: 1.45; }
            .rot3-pag-valor { font-size: 9.5pt; font-weight: 700; color: #1B2C80; }
            .rot3-pag-pax { font-size: 8pt; color: #6B7280; }
            .rot3-pag-obs { background: #F8F9FB; border-top: 1px solid #9aaac2; padding: 10px 14px; font-size: 8pt; color: #374151; line-height: 1.5; border-radius: 0 0 18px 18px; }
            .rot3-pag-obs-label { font-weight: 700; color: #1B2C80; }
            @media print {
              @page { size: A4; margin: 13mm; }
              body { background: white; }
              .toolbar { display: none; }
              .shell { max-width: none; padding: 0; }
              .preview-header-card, .preview-title-card, .preview-footer-card { box-shadow: none; }
              .section, .roteiro-print-section { break-inside: auto; page-break-inside: auto; break-before: auto; page-break-before: auto; padding: 0; }
              .section h2, .roteiro-print-section h2 { break-after: avoid; page-break-after: avoid; }
              .preview-header-card,
              .preview-title-card,
              .preview-footer-card,
              .preview-complement-img {
                break-inside: avoid;
                page-break-inside: avoid;
              }
              .roteiro-card:not(.roteiro-card--long),
              .roteiro-optional-item:not(.roteiro-optional-item--long) {
                break-inside: avoid;
                page-break-inside: avoid;
              }
              .roteiro-card--long, .roteiro-optional-item--long { break-inside: auto; page-break-inside: auto; overflow: visible; }
            }
            .modelo[hidden] { display: none !important; }
            .rot2-modelo { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #475569; }
            .rot2-modelo select { border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; font-size: 13px; background: #fff; color: #0f172a; }
            .rot2-doc { max-width: 720px; margin: 0 auto; }
            .rot2-kicker { font-size: 9pt; font-weight: bold; letter-spacing: 2.5px; text-transform: uppercase; color: #6B7280; }
            .rot2-title { font-size: 26pt; font-weight: bold; color: #1B2C80; margin: 4px 0 10px; line-height: 1.1; }
            .rot2-para { font-size: 11pt; color: #1F2937; margin: 0 0 2px; }
            .rot2-meta { font-size: 10pt; color: #4B5563; margin: 0 0 22px; }
            .rot2-bloco { margin: 0 0 24px; }
            .rot2-bloco-label { font-size: 8.5pt; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; color: #6B7280; margin-bottom: 6px; }
            .rot2-rota { font-size: 14pt; font-weight: bold; color: #1B2C80; line-height: 1.4; }
            .rot2-itin h2 { margin: 0 0 6px; font-size: 13pt; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; color: #1B2C80; }
            .rot2-dia { padding: 12px 0; border-top: 1px solid #EEF2F7; break-inside: avoid; }
            .rot2-dia:first-of-type { border-top: none; }
            .rot2-dia-head { font-weight: bold; color: #1B2C80; font-size: 10.5pt; margin-bottom: 4px; }
            .rot2-dia p { margin: 0; color: #374151; font-size: 9.5pt; line-height: 1.6; }
            .rot2-doc-footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #C5CED9; font-size: 8pt; color: #9CA3AF; text-align: center; }
            @media print {
              .rot2-dia { break-inside: avoid; page-break-inside: avoid; }
              .rot2-doc { max-width: none; }
            }

            /* ─── Modelo Moderno do Roteiro (rot3-*) ─────────────────────────────── */
            .rot3-doc { font-family: Arial, Helvetica, sans-serif; font-size: 10pt; color: #1F2937; max-width: 720px; margin: 0 auto; padding-top: 14px; }
            .rot3-kicker { font-size: 8.5pt; font-weight: bold; letter-spacing: 2.5px; text-transform: uppercase; color: #1B2C80; text-align: center; margin-bottom: 4px; }
            .rot3-title { font-size: 26pt; font-weight: bold; color: #1B2C80; margin: 2px 0 6px; line-height: 1.1; text-align: center; }
            .rot3-para { font-size: 10pt; color: #1F2937; margin: 0 0 2px; text-align: center; }
            .rot3-para strong { color: #1B2C80; }
            .rot3-meta { font-size: 9pt; color: #4B5563; margin: 0 0 20px; text-align: center; }
            .rot3-meta-val { color: #1B2C80; font-weight: 600; }
            .rot3-bloco { border: 1.5px solid #C5CED9; border-radius: 10px; padding: 10px 14px; margin: 14px 0 20px; background: #EEF2F7; }
            .rot3-bloco-label { font-size: 7.5pt; font-weight: bold; letter-spacing: 1.5px; text-transform: uppercase; color: #1B2C80; margin-bottom: 6px; }
            .rot3-rota { font-size: 13pt; font-weight: bold; color: #1B2C80; line-height: 1.5; }
            .rot3-itin { margin: 0 0 20px; }
            .rot3-itin-titulo { font-size: 10pt; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; color: #1B2C80; border-bottom: 1.5px solid #C5CED9; padding-bottom: 6px; margin: 0 0 14px; text-align: center; }
            .rot3-dias-lista { }
            .rot3-kicker-bar { width: 80px; height: 4px; display: flex; overflow: hidden; margin: 0 auto 14px; border-radius: 2px; } .rot3-kicker-bar span:first-child { flex: 1; background: #1B2C80; } .rot3-kicker-bar span:last-child { flex: 1; background: #4472C4; }
            .rot3-dia { display: flex; gap: 0; margin-bottom: 10px; break-inside: avoid; page-break-inside: avoid; }
            .rot3-dia-pill-col { width: 90px; flex-shrink: 0; padding-top: 2px; }
            .rot3-dia-mid { display: flex; flex-direction: column; align-items: center; width: 20px; flex-shrink: 0; padding-top: 6px; }
            .rot3-dia-pill { border: 1.5px solid #C5CED9; border-radius: 8px; padding: 4px 8px; font-size: 7.5pt; font-weight: bold; color: #1B2C80; text-align: center; white-space: nowrap; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .rot3-dia-dot { width: 10px; height: 10px; border-radius: 50%; background: #1B2C80; flex-shrink: 0; }
            .rot3-dia-line { width: 2px; background: #C5CED9; flex: 1; min-height: 20px; margin-top: 4px; }
            .rot3-dia-body { flex: 1; border: 1.5px solid #C5CED9; border-radius: 10px; padding: 10px 14px; background: #fff; min-width: 0; }
            .rot3-dia-rota { font-size: 10.5pt; font-weight: bold; color: #1B2C80; margin-bottom: 4px; }
            .rot3-dia-desc { margin: 0; font-size: 9pt; color: #374151; line-height: 1.6; }
            .rot3-doc-footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #C5CED9; font-size: 8pt; color: #9CA3AF; display: flex; justify-content: space-between; }
            /* ─── rot3 Section / Flights / Hotels / Invest ─── */
            .rot3-secao { margin: 24px 0 0; }
            .rot3-secao-titulo { font-size: 10pt; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; color: #1B2C80; border-bottom: 1.5px solid #C5CED9; padding-bottom: 6px; margin: 0 0 14px; text-align: center; }
            .rot3-tabela { border: 1.5px solid #C5CED9; border-radius: 8px; overflow: hidden; margin-bottom: 8px; }
            .rot3-grupo-header { background: #EEF2F7; color: #1B2C80; font-size: 8.5pt; font-weight: bold; letter-spacing: 1px; padding: 5px 12px; border-bottom: 1px solid #C5CED9; }
            .rot3-voo-row { display: flex; gap: 10px; padding: 8px 12px; border-bottom: 1px solid #EEF2F7; break-inside: avoid; page-break-inside: avoid; }
            .rot3-voo-row:last-child { border-bottom: none; }
            .rot3-voo-c1 { flex: 2; min-width: 0; }
            .rot3-voo-c2 { flex: 3; min-width: 0; }
            .rot3-voo-c3 { flex: 1.5; display: flex; flex-direction: column; gap: 2px; justify-content: flex-start; min-width: 0; }
            .rot3-voo-trecho { font-size: 10pt; font-weight: bold; color: #1B2C80; }
            .rot3-voo-cia { font-size: 8.5pt; color: #6B7280; margin-top: 2px; }
            .rot3-voo-info { font-size: 8.5pt; color: #374151; margin-top: 2px; }
            .rot3-voo-rota { font-size: 9pt; font-weight: bold; color: #1B2C80; margin-top: 2px; }
            .rot3-voo-plus { font-size: 7pt; vertical-align: super; color: #E05C1A; font-weight: bold; margin-left: 2px; }
            .rot3-chk-item { font-size: 8.5pt; color: #1B2C80; display: flex; align-items: center; margin-bottom: 2px; }
            .rot3-flight-vcard { padding: 8px 12px; border-bottom: 1px solid #EEF2F7; break-inside: avoid; page-break-inside: avoid; }
            .rot3-flight-vcard:last-child { border-bottom: none; }
            .rot3-hotel-vcard { padding: 8px 12px; border-bottom: 1px solid #EEF2F7; break-inside: avoid; page-break-inside: avoid; }
            .rot3-hotel-vcard:last-child { border-bottom: none; }
            .rot3-chks-row { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: 4px; }
            .rot3-voo-label { font-weight: bold; color: #1B2C80; }
            .rot3-chip { display: inline-block; background: #EEF2F7; color: #1B2C80; border-radius: 999px; font-size: 7.5pt; font-weight: bold; padding: 2px 7px; margin: 1px 0; border: 1px solid #C5CED9; }
            .rot3-hotel-header-row { display: flex; gap: 10px; background: #EEF2F7; color: #1B2C80; font-size: 8pt; font-weight: bold; letter-spacing: 0.5px; padding: 5px 12px; border-bottom: 1px solid #C5CED9; }
            .rot3-hotel-row { display: flex; gap: 10px; padding: 8px 12px; border-bottom: 1px solid #EEF2F7; break-inside: avoid; page-break-inside: avoid; }
            .rot3-hotel-row:last-child { border-bottom: none; }
            .rot3-hotel-c1 { flex: 2.5; min-width: 0; }
            .rot3-hotel-c2 { flex: 2; min-width: 0; }
            .rot3-hotel-c3 { flex: 1.5; display: flex; flex-direction: column; gap: 2px; justify-content: flex-start; min-width: 0; }
            .rot3-hotel-header-row div:nth-child(1) { flex: 2.5; }
            .rot3-hotel-header-row div:nth-child(2) { flex: 2; }
            .rot3-hotel-header-row div:nth-child(3) { flex: 1.5; }
            .rot3-hotel-nome { font-size: 10pt; font-weight: bold; color: #1B2C80; }
            .rot3-hotel-cidade { font-size: 8.5pt; color: #4472C4; font-weight: 600; margin-top: 2px; }
            .rot3-hotel-cat { font-size: 8pt; color: #6B7280; margin-top: 2px; }
            .rot3-hotel-info { font-size: 8.5pt; color: #374151; margin-top: 2px; }
            .rot3-opc-desc { font-size: 7.5pt; color: #6B7280; margin-top: 2px; line-height: 1.4; }
            .rot3-inv-box { display: flex; border: 1px solid #9aaac2; border-radius: 18px 18px 0 0; overflow: hidden; background: white; font-family: Georgia, "Times New Roman", serif; color: #1f2430; }
            .rot3-inv-col { flex: 1; padding: 14px 16px; text-align: center; }
            .rot3-inv-divider { width: 1px; background: #9aaac2; flex-shrink: 0; }
            .rot3-inv-label { font-size: 8pt; font-weight: bold; letter-spacing: 1.5px; text-transform: uppercase; color: #6B7280; margin-bottom: 6px; }
            .rot3-inv-valor { font-size: 16pt; font-weight: bold; color: #1B2C80; line-height: 1.2; }
            .rot3-inv-sub { font-size: 8pt; color: #9CA3AF; margin-top: 4px; }
            .rot3-inv-footer { background: #1B2C80; color: #fff; font-size: 8pt; padding: 7px 14px; text-align: center; border-radius: 0 0 18px 18px; border: 1px solid #9aaac2; border-top: none; }
            .rot3-inv-footer--padrao { background: #D0DAEA !important; color: #1B2C80 !important; }
            .rot3-pag-header-row--padrao { background: #D0DAEA !important; }
            .rot3-info-box { border: 1.5px solid #C5CED9; border-radius: 8px; padding: 12px 16px; background: #fff; break-inside: avoid; page-break-inside: avoid; }
            .rot3-info-list { margin: 0; padding-left: 16px; }
            .rot3-info-list li { font-size: 9pt; color: #374151; margin-bottom: 4px; line-height: 1.5; }
            .rot3-info-list--icon { padding-left: 0; list-style: none; }
            .rot3-info-list--icon li { display: flex; align-items: flex-start; }
            @media print {
              .rot3-doc { max-width: none; }
              .rot3-dia { break-inside: avoid; page-break-inside: avoid; }
              .rot3-bloco { background: #EEF2F7; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-grupo-header { background: #EEF2F7; color: #1B2C80; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-hotel-header-row { background: #EEF2F7; color: #1B2C80; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-pag-header-row { background: #f8f9fb; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-pag-obs { background: #F8F9FB; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-inv-footer { background: #1B2C80; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-inv-footer--padrao { background: #D0DAEA !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .rot3-pag-header-row--padrao { background: #D0DAEA !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
            ${roteiroPdfThemeCss}
            ${MODERNO_CANON_CSS}
          </style>
        </head>
        <body>
          <div class="shell">
            <div class="toolbar">
              <label class="rot2-modelo">Modelo
                <select data-modelo-select>
                  <option value="completo"${mostrarItinerario ? '' : ' selected'}>Padrão</option>
                  <option value="moderno"${mostrarModerno ? ' selected' : ''}>Moderno</option>
                </select>
              </label>
              <a class="print-action" href="#" data-print>Imprimir / Salvar em PDF</a>
            </div>
            <div class="modelo" data-modelo="completo"${mostrarItinerario || mostrarModerno ? ' hidden' : ''}>
            ${incluirCabecalhoRodapePdf ? headerCardHtml : ''}
            ${titleCardHtml}
            ${summaryBandHtml}
            ${buildRoteiroCardSection('Itinerário Detalhado', diasHtml, 'preview-itinerary-section')}
            ${buildRoteiroCardSection('Passagem Aérea', transportesHtml, 'preview-airfare-section')}
            ${buildRoteiroCardSection('Aluguel de Carro', carrosHtml, 'preview-carros-section')}
            ${buildRoteiroCardSection('Hotéis Sugeridos', hoteisHtml, 'preview-hotels-section')}
            ${buildRoteiroCardSection('Trem', trensHtml, 'preview-trens-section')}
            ${buildRoteiroCardSection('Passeios e Serviços', passeiosHtml, 'preview-passeios-section')}
      ${buildRoteiroCardSection('Ingressos', ingressosHtml, 'preview-ingressos-section')}
            ${buildRoteiroCardSection(
              'Passeios Opcionais',
              opcionaisPadraoRowsHtml,
              'preview-optionals-section',
              'Sugestões não incluídas no valor do roteiro'
            )}
            ${buildRoteiroCardSection('Seguro Viagem', segurosHtml, 'preview-seguros-section')}
            ${rot3InvestHtmlShared ? `<section class="roteiro-print-section preview-investimento-section"><h2 class="rot-sh" style="text-align:center;font-size:14px;justify-content:center;">Investimento</h2>${rot3InvestHtmlShared}</section>` : buildRoteiroCardSection('Investimento', investimentosHtml, 'preview-investimento-section', investimentoTotalTexto)}
            ${mostrarPagamentoPdf && rot3PagamentosHtmlShared ? `<section class="roteiro-print-section preview-pagamento-section"><h2 class="rot-sh" style="text-align:center;font-size:14px;justify-content:center;">Pagamento</h2>${rot3PagamentosHtmlShared}</section>` : mostrarPagamentoPdf ? buildPreviewSection('Pagamento', pagamentosHtml) : ''}
            ${buildPreviewListSection('O que está incluído', incluiTexto.split('\n'), true)}
            ${buildPreviewListSection('O que não está incluído', naoIncluiTexto.split('\n'), 'x')}
            ${mostrarInformacoesPdf ? buildPreviewListSection('Informações Importantes', informacoesImportantes.split('\n')) : ''}
            ${incluirCabecalhoRodapePdf && mostrarRodapePdf ? footerHtml : ''}
            </div>
            <div class="modelo" data-modelo="itinerario"${mostrarItinerario && !mostrarModerno ? '' : ' hidden'}>
              ${itinerarioBodyHtml}
            </div>
            <div class="modelo" data-modelo="moderno"${mostrarModerno ? '' : ' hidden'}>
              ${rot3ModernoBodyHtml}
            </div>
            ${printHelperScriptTag()}
          </div>
        </body>
      </html>`;
}
