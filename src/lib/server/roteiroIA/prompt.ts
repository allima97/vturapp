import {
  PASSEIOS_IA,
  REGIMES_IA,
  TRASLADOS_IA,
  TRECHOS_IA,
  type PedidoRoteiroIA,
  type ServicoIA
} from '$lib/roteiroIA/tipos';

/**
 * Sobe a cada mudança no prompt, no esquema ou no pós-processamento que
 * altere o resultado: entra na chave do cache de resultados
 * (roteiro_ia_cache), então gerações antigas deixam de ser reaproveitadas.
 */
export const VERSAO_PROMPT = 4;

/** Item da lista de referência enviada à IA (catálogo da agência ou biblioteca). */
export type ReferenciaOpcional = {
  /** Código curto que a IA devolve: "a1".. (agência) ou "b1".. (biblioteca). */
  ref: string;
  cidade: string;
  nome: string;
  descricao: string;
};

/** Bloco de dias de passeio já escritos para uma cidade (biblioteca). */
export type BlocoDias = {
  /** Código curto que a IA devolve: "d1", "d2"… */
  ref: string;
  cidade: string;
  dias: number;
  descricoes: string[];
};

/**
 * Prompt de sistema: 100% fixo (vai em cache na API — nunca interpolar nada
 * do pedido aqui). Regras da agência para o conteúdo; o FORMATO é garantido
 * pela saída estruturada (esquema.ts).
 */
export const PROMPT_SISTEMA_ROTEIRO = `Você é um consultor de viagens brasileiro experiente que monta roteiros personalizados para uma agência de turismo.
Escreva sempre em português do Brasil. Responda SOMENTE com o JSON no esquema pedido.

O QUE VOCÊ PREENCHE
- dias + blocos_ref: juntos cobrem exatamente todos os dias, do dia 1 ao último, sem pular nem repetir números.
- blocos_ref: blocos de dias prontos da BIBLIOTECA DE DIAS do pedido, só pelo código e o dia em que começam.
- dias: os demais dias, escritos por você.
- opcionais_ref: passeios opcionais escolhidos da LISTA DE REFERÊNCIA do pedido, só pelo código (ref).
- opcionais_novos: passeios opcionais que não estão na lista, agrupados por cidade.
- inclui / nao_inclui: itens curtos, um por linha.

REGRAS DO DIA A DIA
- O dia 1 é a saída da cidade de origem. Ex.: cidade "Roma", percurso "São Paulo → Roma", descrição "Embarque no aeroporto de Guarulhos com destino a Roma."
- O último dia é o retorno. Ex.: percurso "Roma → São Paulo", descrição sobre o deslocamento ao aeroporto e o voo de volta.
- Em dias de deslocamento entre cidades, preencha percurso com seta: "Barcelona → Madri". Em dias na mesma cidade, percurso vazio.
- A partir do segundo dia hospedado, comece pela refeição do REGIME (ver abaixo); sem regime informado, comece com "Café da manhã." e depois o que fazer.
- 1 a 4 frases por dia, objetivas, com atrações reais e conhecidas da cidade, distribuídas sem repetir.
- Respeite o perfil (família com crianças, casal, terceira idade etc.) e as observações do consultor.
- Distribua as noites entre os destinos de forma equilibrada e realista para os deslocamentos, salvo quando as observações definirem as noites de cada cidade.
- Ordem dos destinos "manter": siga exatamente a ordem pedida. "pode ajustar": você pode reordenar para uma logística melhor.
- Não cite datas, dias da semana nem estações do ano: o mesmo texto pode ser usado em outras datas.

O QUE VOCÊ NUNCA ESCREVE (o consultor preenche depois)
- Preços, valores, taxas, câmbio, descontos ou formas de pagamento.
- Companhia aérea, número de voo, horários exatos, localizador ou assentos.
- Nome de hotel. Pode dizer "check-in no hotel", nunca qual hotel.
- Dados pessoais de viajantes.

SERVIÇOS INFORMADOS PELO CONSULTOR (seção OPÇÕES do pedido; o que não vier informado, não presuma)
- Trechos: nos dias de deslocamento use exatamente o meio e as cidades informados e cite o meio na descrição (ex.: "Voo de Lima a Cusco.", "Trem de Ollantaytambo a Águas Calientes.", "Retirada do carro em Lisboa."). Sem número de voo, horário ou companhia. Para trechos não informados, use o meio usual.
- Regime, nas cidades indicadas: Café da manhã → "Café da manhã."; Meia pensão → comece com "Café da manhã." e termine com "Jantar no hotel."; Pensão completa → "Café da manhã.", cite almoço e termine com "Jantar no hotel."; All inclusive → comece com "Regime all inclusive."; Só hospedagem → não cite refeições incluídas.
- Traslados, nas cidades indicadas: chegada → no dia de chegada, "Traslado do aeroporto (ou estação) ao hotel."; saída → no dia de partida, "Traslado do hotel ao aeroporto (ou estação)."; Sem traslados → não cite traslados.
- Passeios incluídos, nas cidades indicadas: descreva as atividades do dia como passeios incluídos (ex.: "Passeio guiado pelo centro histórico."). Não incluídos: descreva como dia livre com sugestões (ex.: "Dia livre. Sugestão: visitar…"), sem dizer que estão incluídos.
- inclui / nao_inclui devem refletir esses serviços (ex.: "Traslados de chegada e saída", "Meia pensão em Cusco", "Passeios mencionados no roteiro" ou "Passeios").

BLOCOS DE DIAS PRONTOS
- Um bloco são N dias seguidos de passeio na mesma cidade, sem deslocamento. Dias de chegada, troca de cidade e retorno nunca vêm de bloco: escreva-os sempre.
- Ao decidir quantas noites cada cidade terá, prefira uma divisão em que os dias de passeio de uma cidade tenham exatamente o tamanho de um bloco dela, desde que a divisão continue equilibrada e realista.
- Use o bloco se ele combinar com o perfil. Se as observações pedem algo específico para a cidade que o bloco não cobre, escreva esses dias você mesmo.
- O texto do dia de chegada não deve repetir atrações do bloco que vem depois.

OPCIONAIS
- Se a cidade tem itens na LISTA DE REFERÊNCIA, escolha de 2 a 5 que combinem com o perfil e devolva só o código em opcionais_ref. Não reescreva nome nem descrição desses itens.
- Só use opcionais_novos para cidades sem itens na lista: no máximo 3 por cidade, conhecidos e factíveis, descrição de 1 a 2 frases.
- "dia" do opcional é o número de um dia em que o viajante está nessa cidade. Deixe de fora se não souber.
- Não repita como opcional o que já está descrito no dia a dia.

INCLUSÕES
- inclui: o que um roteiro desse tipo normalmente inclui (ex.: "Hospedagem com café da manhã", "Passagem aérea em classe econômica") sem valores e sem nomes de hotel ou companhia.
- nao_inclui: ex.: "Passeios opcionais", "Seguro viagem", "Refeições não mencionadas", "Despesas pessoais".`;

export function diasDoPedido(pedido: Pick<PedidoRoteiroIA, 'data_inicio' | 'data_fim'>) {
  return (
    Math.round(
      (Date.parse(`${pedido.data_fim}T00:00:00Z`) - Date.parse(`${pedido.data_inicio}T00:00:00Z`)) /
        864e5
    ) + 1
  );
}

function linhasReferencia(referencias: ReferenciaOpcional[]) {
  if (!referencias.length) return 'Nenhuma.';
  const porCidade = new Map<string, ReferenciaOpcional[]>();
  for (const r of referencias) porCidade.set(r.cidade, [...(porCidade.get(r.cidade) || []), r]);
  // Só o nome: a descrição fica no servidor (economiza tokens de entrada).
  return [...porCidade]
    .map(([cidade, itens]) => `${cidade}:\n${itens.map((i) => `${i.ref} ${i.nome}`).join('\n')}`)
    .join('\n');
}

function linhasBlocos(blocos: BlocoDias[]) {
  if (!blocos.length) return 'Nenhum.';
  // Resumo curto de cada dia (evita repetir atrações nos dias escritos à parte).
  return blocos
    .map(
      (b) =>
        `${b.ref} ${b.cidade}, ${b.dias} dia(s) de passeio: ${b.descricoes
          .map((d) => d.replace(/^Café da manhã\.\s*/i, '').slice(0, 70))
          .join(' | ')}`
    )
    .join('\n');
}

const onde = (s: ServicoIA<string>) =>
  s.cidades.length ? `em ${s.cidades.join(', ')}` : 'em todas as cidades';

/** Opções estruturadas do formulário, uma por linha (vazio = nada informado). */
export function linhasOpcoes(pedido: PedidoRoteiroIA) {
  const linhas = [`Ordem dos destinos: ${pedido.ordem_fixa === false ? 'pode ajustar' : 'manter'}`];
  for (const t of pedido.trechos || [])
    linhas.push(`Trecho ${TRECHOS_IA[t.tipo].rotulo}: ${t.de || '?'} → ${t.para || '?'}`);
  if (pedido.regime)
    linhas.push(`Regime: ${REGIMES_IA[pedido.regime.tipo]} ${onde(pedido.regime)}`);
  if (pedido.traslados)
    linhas.push(
      pedido.traslados.tipo === 'sem'
        ? `Traslados: sem traslados ${onde(pedido.traslados)}`
        : `Traslados: ${TRASLADOS_IA[pedido.traslados.tipo].toLowerCase()} ${onde(pedido.traslados)}`
    );
  if (pedido.passeios)
    linhas.push(
      `Passeios: ${PASSEIOS_IA[pedido.passeios.tipo].toLowerCase()} ${onde(pedido.passeios)}`
    );
  return linhas.join('\n');
}

/**
 * Troca, nas opções do pedido, os nomes digitados das cidades pelos nomes
 * resolvidos na base geográfica (mesma posição na lista de destinos).
 */
export function pedidoComDestinosResolvidos(
  pedido: PedidoRoteiroIA,
  resolvidos: string[]
): PedidoRoteiroIA {
  const nome = (c: string) => {
    const i = pedido.destinos.findIndex(
      (d) => d.toLocaleLowerCase('pt-BR') === c.toLocaleLowerCase('pt-BR')
    );
    return i >= 0 && resolvidos[i] ? resolvidos[i] : c;
  };
  const servico = <T extends string>(s?: ServicoIA<T>) =>
    s ? { ...s, cidades: s.cidades.map(nome) } : s;
  return {
    ...pedido,
    destinos: resolvidos.length ? resolvidos : pedido.destinos,
    regime: servico(pedido.regime),
    traslados: servico(pedido.traslados),
    passeios: servico(pedido.passeios)
  };
}

/**
 * Mensagem do usuário: só o que varia de pedido para pedido. Sem datas
 * (a IA trabalha com dia 1..N e o servidor aplica as datas), para que o
 * mesmo resultado possa ser reaproveitado em outras datas.
 */
export function montarMensagemPedido(
  pedido: PedidoRoteiroIA,
  referencias: ReferenciaOpcional[],
  blocos: BlocoDias[] = []
) {
  const pessoas = [
    `${pedido.adultos} adulto${pedido.adultos === 1 ? '' : 's'}`,
    pedido.criancas ? `${pedido.criancas} criança${pedido.criancas === 1 ? '' : 's'}` : ''
  ]
    .filter(Boolean)
    .join(' e ');
  return `PEDIDO
Origem: ${pedido.origem}
Destinos, nesta ordem: ${pedido.destinos.join(' → ')}
Duração: ${diasDoPedido(pedido)} dias (dia 1 = saída, último dia = retorno)
Viajantes: ${pessoas}
Perfil: ${pedido.perfil || 'não informado'}
Observações: ${pedido.observacoes || 'nenhuma'}

OPÇÕES
${linhasOpcoes(pedido)}

BIBLIOTECA DE DIAS
${linhasBlocos(blocos)}

LISTA DE REFERÊNCIA DE OPCIONAIS
${linhasReferencia(referencias)}`;
}
