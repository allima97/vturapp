// Especificação de artes de fundo para os cartões do CRM (aniversário, Natal etc.).
// Exibida em Admin → CRM → Especificações e espelhada em docs/crm/especificacao-artes-cartoes.md.
// As zonas refletem o layout fixo de src/routes/api/v1/cards/_render.ts (master 1080×1080).
// Se o layout do renderer mudar, atualize este arquivo, o .md e a imagem-guia.

export const ARTE_CARTAO_LARGURA = 1080;
export const ARTE_CARTAO_ALTURA = 1080;
export const ARTE_CARTAO_GUIA_URL = '/assets/cards/especificacao/guia-layout-cartao-vturapp.png';

export type ItemFormato = { item: string; valor: string };

export const FORMATO_ARQUIVO: ItemFormato[] = [
  { item: 'Tamanho', valor: '1080 × 1080 px' },
  { item: 'Proporção', valor: '1:1 (quadrado). Outra proporção é esticada e deforma a arte' },
  { item: 'Formato', valor: 'PNG, JPG ou WebP' },
  {
    item: 'Peso',
    valor:
      'até 2 MB recomendado; o envio aceita até 5 MB e, acima disso, o cartão não incorpora a imagem'
  },
  { item: 'Texto na arte', valor: "nenhum. Sem letras, números, logotipos ou marcas d'água" },
  { item: 'Bordas', valor: 'arte até a borda (sem margem branca); o cartão não corta nada' }
];

export type ZonaReservada = {
  zona: string;
  x: [number, number];
  y: [number, number];
  conteudo: string;
};

export const ZONAS_RESERVADAS: ZonaReservada[] = [
  {
    zona: 'Título',
    x: [120, 960],
    y: [150, 310],
    conteudo: '"Feliz Aniversário!", centralizado, até 2 linhas, fonte serifada 65 px'
  },
  {
    zona: 'Nome do cliente',
    x: [215, 855],
    y: [330, 400],
    conteudo: '"Maria,", alinhado à esquerda, 48 px'
  },
  {
    zona: 'Mensagem',
    x: [215, 1060],
    y: [430, 845],
    conteudo: 'Texto corrido à esquerda, 42 px, até 6–8 linhas'
  },
  {
    zona: 'Assinatura',
    x: [390, 890],
    y: [850, 960],
    conteudo: 'Frase do rodapé, nome e cargo do consultor, centralizados'
  },
  {
    zona: 'Logo VTUR',
    x: [848, 968],
    y: [848, 968],
    conteudo: 'Quadrado de 120 px no canto inferior direito'
  }
];

export function percentualZona(z: ZonaReservada): string {
  const p = (v: number, total: number) => Math.round((v / total) * 100);
  return (
    `${p(z.x[0], ARTE_CARTAO_LARGURA)}–${p(z.x[1], ARTE_CARTAO_LARGURA)}% × ` +
    `${p(z.y[0], ARTE_CARTAO_ALTURA)}–${p(z.y[1], ARTE_CARTAO_ALTURA)}%`
  );
}

export const AREAS_LIVRES: string[] = [
  'Faixa de cima: 0 → 140 px de altura, largura toda',
  'Faixa de baixo: 970 → 1080 px de altura, largura toda',
  'Faixa da esquerda: 0 → 110 px de largura, altura toda',
  'Canto superior direito: 970 → 1080 px × 0 → 330 px',
  'Canto inferior esquerdo: 0 → 380 px × 850 → 1080 px'
];

export const AVISO_LATERAL_DIREITA =
  'A lateral direita não é livre na altura da mensagem (430 → 845 px): as linhas longas chegam a 1060 px. Balões, malas ou personagens grandes do lado direito sempre ficam sob o texto.';

export const TIPOGRAFIA =
  'Textos sempre em azul-marinho (#1B4F9A por padrão), fontes Cormorant Garamond (título e nome) e Alegreya Sans (mensagem e assinatura).';

export type RegraComposicao = { titulo: string; texto: string };

export const REGRAS_COMPOSICAO: RegraComposicao[] = [
  {
    titulo: 'Moldura',
    texto: 'Decoração concentrada nas bordas e em dois cantos; miolo limpo para o texto.'
  },
  {
    titulo: 'Miolo (zonas reservadas)',
    texto:
      'Fundo liso ou com textura muito suave (papel, aquarela clara), sem objetos, linhas, flores ou confetes atravessando.'
  },
  {
    titulo: 'Contraste',
    texto:
      'Fundo claro no miolo (branco, creme, bege ou pastel bem claro, como #FFFFFF, #F7F3EA ou #EEF4F7). O texto azul-marinho precisa de leitura fácil, sem manchas escuras atrás.'
  },
  {
    titulo: 'Elementos temáticos grandes',
    texto:
      'Balões, malas, avião, árvore de Natal, coelho: só no canto inferior esquerdo (até 380 × 230 px) ou no canto superior direito (até 110 × 330 px). Pequenos detalhes podem ficar nas faixas de cima e de baixo.'
  },
  {
    titulo: 'Ramos, folhas e molduras',
    texto:
      'Podem contornar o cartão pelas faixas livres e invadir no máximo 20 px a borda das zonas.'
  },
  {
    titulo: 'Logo',
    texto: 'Deixe o quadrado 848–968 px livre e claro; o logo VTUR é colocado pelo sistema.'
  },
  {
    titulo: 'Proibido',
    texto:
      'Qualquer texto, letra, número ou marca na imagem; sombras escuras ou vinhetas fortes nas bordas do miolo; elementos cortados no meio da zona de texto.'
  }
];

export const PROMPT_PT = `Crie a arte de fundo de um cartão digital de [aniversário] para uma agência de viagens, no estilo [aquarela delicada, tons verde-sálvia, azul-claro e dourado].

Formato: imagem quadrada 1080 x 1080 px, sem nenhum texto, letra, número ou logotipo.

A imagem anexa é um guia de layout. As caixas coloridas são onde o sistema vai escrever o texto: essas áreas devem ficar com fundo liso e claro (creme ou branco), sem nenhum objeto, flor, linha ou confete por cima. As áreas verdes são as únicas onde pode haver decoração.

Composição:
- Trate a arte como uma moldura: ramos, folhas e detalhes contornando as bordas (faixa de 140 px no topo, 110 px na esquerda, 110 px embaixo).
- Elemento temático principal ([balões e uma mala de viagem]) apenas no canto inferior esquerdo, dentro de 380 x 230 px.
- Detalhe secundário opcional ([um pequeno avião]) apenas no canto superior direito, dentro de 110 x 330 px.
- O centro do cartão, de 120 a 1060 px na horizontal e de 150 a 960 px na vertical, fica limpo e claro.
- Deixe livre e claro o quadrado de 848 a 968 px (canto inferior direito), onde entra o logo.
- Nada escuro atrás das áreas de texto; o texto será azul-marinho.`;

export const PROMPT_EN = `Create the background artwork for a [birthday] greeting card for a travel agency, in a [soft watercolor style, sage green, light blue and gold].

Format: square image, 1080 x 1080 px, with no text, letters, numbers or logos anywhere.

The attached image is a layout guide. The colored boxes are where the system will write text: keep those areas plain and light (cream or white), with no objects, flowers, lines or confetti over them. Only the green areas may contain decoration.

Composition:
- Treat the artwork as a frame: branches, leaves and small details around the edges (140 px band at the top, 110 px on the left, 110 px at the bottom).
- Main themed element ([balloons and a suitcase]) only in the bottom-left corner, within 380 x 230 px.
- Optional secondary detail ([a small airplane]) only in the top-right corner, within 110 x 330 px.
- The center of the card, from 120 to 1060 px horizontally and 150 to 960 px vertically, stays clean and light.
- Keep the square from 848 to 968 px (bottom-right corner) clear and light; the logo goes there.
- Nothing dark behind the text areas; the text will be navy blue.`;

export type VariacaoOcasiao = {
  ocasiao: string;
  estilo: string;
  principal: string;
  detalhe: string;
};

export const VARIACOES_OCASIAO: VariacaoOcasiao[] = [
  {
    ocasiao: 'Aniversário',
    estilo: 'aquarela, verde-sálvia, azul e dourado',
    principal: 'balões e mala de viagem',
    detalhe: 'pequeno avião'
  },
  {
    ocasiao: 'Natal',
    estilo: 'aquarela, verde-escuro, vermelho e dourado',
    principal: 'ramos de pinheiro e presentes',
    detalhe: 'estrela ou sino'
  },
  {
    ocasiao: 'Ano Novo',
    estilo: 'dourado e azul-noite suave, brilhos',
    principal: 'taças e confetes',
    detalhe: 'fogos pequenos'
  },
  {
    ocasiao: 'Páscoa',
    estilo: 'pastel, lilás, amarelo e verde',
    principal: 'ovos e flores',
    detalhe: 'ramo florido'
  },
  {
    ocasiao: 'Dia das Mães',
    estilo: 'floral rosa e pêssego',
    principal: 'buquê de flores',
    detalhe: 'borboleta'
  },
  {
    ocasiao: 'Dia da Mulher',
    estilo: 'lilás e rosa suaves',
    principal: 'flores e folhagens',
    detalhe: 'ramo pequeno'
  }
];

export const CHECKLIST_ARTE: string[] = [
  '1080 × 1080 px, quadrada, PNG, JPG ou WebP até 2 MB',
  'Nenhum texto, letra, número ou logo na imagem',
  'Miolo (120–1060 × 150–960 px) claro e liso, sem objetos por cima',
  'Elemento principal só no canto inferior esquerdo; detalhe só no canto superior direito',
  'Quadrado do logo (848–968 px) livre e claro',
  'Sobreposta à imagem-guia, nenhuma decoração entra nas caixas coloridas'
];

export const PASSOS_CADASTRO: string[] = [
  'Baixe a imagem-guia abaixo e anexe ao Gemini (ou outro gerador de imagens).',
  'Cole o prompt pronto, trocando só o que está entre [colchetes] (ocasião, estilo e elementos).',
  'Confira o resultado com o checklist.',
  'Em Temas de Arte → Novo Tema, envie a imagem, preencha nome, categoria e escopo e salve.',
  'Gere um cartão de teste com uma mensagem longa (6 linhas) para ver o pior caso.'
];
