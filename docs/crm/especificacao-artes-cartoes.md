# Especificação de artes para cartões do CRM

> Fonte única exibida no app: `src/lib/cards/especificacaoArte.ts` (Admin → CRM → aba **Especificações**).
> Imagem-guia: `static/assets/cards/especificacao/guia-layout-cartao-vturapp.png`.
> O layout descrito aqui é o master fixo de `src/routes/api/v1/cards/_render.ts` (1080×1080).
> Ao mudar posições de texto no renderer, atualize o `.ts`, este arquivo e a imagem-guia juntos.

## Resumo

O vturapp escreve os textos do cartão sempre nas mesmas posições. A arte de fundo precisa deixar
essas áreas lisas e claras e pôr toda a decoração nas bordas e cantos livres.

## Fluxo

1. Baixe a imagem-guia e anexe ao Gemini (ou outro gerador de imagens).
2. Cole o prompt pronto, trocando só o que está entre [colchetes].
3. Confira o resultado com o checklist.
4. Em Admin → CRM → Temas de Arte → Novo Tema, envie a imagem (PNG/JPG/WebP até 5 MB; o sistema avisa se não for 1080×1080), preencha nome, categoria e escopo e salve.
5. Gere um cartão de teste com uma mensagem longa (6 linhas) para ver o pior caso.

## Formato do arquivo

| Item          | Valor                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------- |
| Tamanho       | 1080 × 1080 px                                                                           |
| Proporção     | 1:1. Outra proporção é esticada e deforma a arte                                         |
| Formato       | PNG, JPG ou WebP                                                                         |
| Peso          | até 2 MB recomendado; envio aceita até 5 MB; acima disso o cartão não incorpora a imagem |
| Texto na arte | nenhum (sem letras, números, logotipos ou marcas d'água)                                 |
| Bordas        | arte até a borda; o cartão não corta nada                                                |

## Mapa do layout fixo

| Zona            | Horizontal (px) | Vertical (px) | O que vai ali                                                    |
| --------------- | --------------- | ------------- | ---------------------------------------------------------------- |
| Título          | 120 → 960       | 150 → 310     | "Feliz Aniversário!", centralizado, até 2 linhas, serifada 65 px |
| Nome do cliente | 165 → 805       | 330 → 400     | "Maria,", à esquerda, 48 px                                      |
| Mensagem        | 165 → 1010      | 430 → 845     | texto corrido à esquerda, 42 px, 6–8 linhas                      |
| Assinatura      | 390 → 890       | 850 → 960     | frase do rodapé, nome e cargo do consultor                       |
| Logo VTUR       | 848 → 968       | 848 → 968     | quadrado de 120 px, colocado pelo sistema                        |

Livre para decoração: faixa de cima (0–140 px), faixa de baixo (970–1080 px), faixa da esquerda
(0–110 px), canto superior direito (970–1080 × 0–330 px), canto inferior esquerdo (0–380 × 850–1080 px).

A lateral direita não é livre na altura da mensagem (430–845 px): as linhas longas chegam a 1060 px.

Textos em azul-marinho (#1B4F9A por padrão); fontes Cormorant Garamond (título e nome) e Alegreya Sans (mensagem e assinatura).

## Regras de composição

- **Moldura:** decoração nas bordas e em dois cantos; miolo limpo.
- **Miolo:** fundo liso ou textura muito suave, sem objetos atravessando.
- **Contraste:** fundo claro no miolo (#FFFFFF, #F7F3EA, #EEF4F7).
- **Elementos grandes:** só no canto inferior esquerdo (até 380 × 230 px) ou superior direito (até 110 × 330 px).
- **Ramos e folhas:** podem invadir no máximo 20 px a borda das zonas.
- **Logo:** quadrado 848–968 px livre e claro.
- **Proibido:** texto na imagem, vinhetas escuras no miolo, elementos cortados na zona de texto.

## Prompt pronto (PT)

```text
Crie a arte de fundo de um cartão digital de [aniversário] para uma agência de viagens, no estilo [aquarela delicada, tons verde-sálvia, azul-claro e dourado].

Formato: imagem quadrada 1080 x 1080 px, sem nenhum texto, letra, número ou logotipo.

A imagem anexa é um guia de layout. As caixas coloridas são onde o sistema vai escrever o texto: essas áreas devem ficar com fundo liso e claro (creme ou branco), sem nenhum objeto, flor, linha ou confete por cima. As áreas verdes são as únicas onde pode haver decoração.

Composição:
- Trate a arte como uma moldura: ramos, folhas e detalhes contornando as bordas (faixa de 140 px no topo, 110 px na esquerda, 110 px embaixo).
- Elemento temático principal ([balões e uma mala de viagem]) apenas no canto inferior esquerdo, dentro de 380 x 230 px.
- Detalhe secundário opcional ([um pequeno avião]) apenas no canto superior direito, dentro de 110 x 330 px.
- O centro do cartão, de 120 a 1060 px na horizontal e de 150 a 960 px na vertical, fica limpo e claro.
- Deixe livre e claro o quadrado de 848 a 968 px (canto inferior direito), onde entra o logo.
- Nada escuro atrás das áreas de texto; o texto será azul-marinho.
```

## Prompt pronto (EN)

```text
Create the background artwork for a [birthday] greeting card for a travel agency, in a [soft watercolor style, sage green, light blue and gold].

Format: square image, 1080 x 1080 px, with no text, letters, numbers or logos anywhere.

The attached image is a layout guide. The colored boxes are where the system will write text: keep those areas plain and light (cream or white), with no objects, flowers, lines or confetti over them. Only the green areas may contain decoration.

Composition:
- Treat the artwork as a frame: branches, leaves and small details around the edges (140 px band at the top, 110 px on the left, 110 px at the bottom).
- Main themed element ([balloons and a suitcase]) only in the bottom-left corner, within 380 x 230 px.
- Optional secondary detail ([a small airplane]) only in the top-right corner, within 110 x 330 px.
- The center of the card, from 120 to 1060 px horizontally and 150 to 960 px vertically, stays clean and light.
- Keep the square from 848 to 968 px (bottom-right corner) clear and light; the logo goes there.
- Nothing dark behind the text areas; the text will be navy blue.
```

## Variações por ocasião

| Ocasião       | Estilo                                     | Principal (inferior esquerdo) | Detalhe (superior direito) |
| ------------- | ------------------------------------------ | ----------------------------- | -------------------------- |
| Aniversário   | aquarela, verde-sálvia, azul e dourado     | balões e mala de viagem       | pequeno avião              |
| Natal         | aquarela, verde-escuro, vermelho e dourado | ramos de pinheiro e presentes | estrela ou sino            |
| Ano Novo      | dourado e azul-noite suave, brilhos        | taças e confetes              | fogos pequenos             |
| Páscoa        | pastel, lilás, amarelo e verde             | ovos e flores                 | ramo florido               |
| Dia das Mães  | floral rosa e pêssego                      | buquê de flores               | borboleta                  |
| Dia da Mulher | lilás e rosa suaves                        | flores e folhagens            | ramo pequeno               |

## Checklist

- [ ] 1080 × 1080 px, PNG/JPG/WebP até 2 MB
- [ ] Nenhum texto, letra, número ou logo
- [ ] Miolo (120–1060 × 150–960 px) claro e liso
- [ ] Elemento principal só no inferior esquerdo; detalhe só no superior direito
- [ ] Quadrado do logo (848–968 px) livre
- [ ] Sobreposta à imagem-guia, nada entra nas caixas coloridas
