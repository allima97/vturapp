---
module_key: roteiros
role_scope: all
route_pattern: /orcamentos/roteiros
title: Roteiros personalizados e geração com IA
summary: Montar o roteiro aba por aba, gerar o dia a dia com IA a partir das estadias, emitir o PDF Padrão ou Moderno e gerar o orçamento.
tone: teal
sort_order: 60
---

# Roteiros personalizados e geração com IA

## Para que serve

O roteiro é a proposta detalhada da viagem: dia a dia, hotéis, aéreo, carro, trem, passeios, ingressos, opcionais, seguro, investimento e forma de pagamento. Ele gera um PDF para o cliente e pode virar orçamento.

## Quem usa

Vendedores e consultores que montam viagens sob medida.

## Passo a passo

### Criar um roteiro

1. Em **Roteiros**, clique em **Novo Roteiro**.
2. Em **Dados do roteiro**, informe o **Nome do roteiro** (ex.: Europa Clássica 10 dias), a duração, as cidades visitadas e o cliente (busque o cadastro ou digite o nome).
3. Preencha as abas que se aplicam à viagem (tabela abaixo) e clique em **Salvar roteiro**.

| Aba                     | O que vai nela                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| Itinerário              | O dia a dia: data, cidade, percurso (ex.: Roma → Florença) e descrição                                 |
| Passagem Aérea          | Trechos com companhia, voo, data, horários e classe                                                    |
| Aluguel de Carro        | Locadora, retirada e devolução (cidade, loja, data, hora) e dados do veículo                           |
| Hotéis                  | Cidade, hotel, check-in, check-out, noites, quantidade e tipo de apartamento, categoria e regime       |
| Trem                    | Trechos de trem                                                                                        |
| Passeios / Ingressos    | Atividades com data, cidade, fornecedor, valores por adulto, sênior, criança e infant, incluído ou não |
| Opcionais               | Passeios opcionais sugeridos por cidade                                                                |
| Seguro Viagem           | Seguro contratado                                                                                      |
| Investimento            | Valores por serviço e o total com taxas                                                                |
| Pagamento               | Formas e condições de pagamento (pode ser escondida do PDF)                                            |
| Inclusões / Informações | O que o roteiro inclui e não inclui, e as informações importantes                                      |

**Apto (tipo)** em Hotéis tem as opções: Individual, Duplo, Triplo, Quádruplo, Quíntuplo, Sêxtuplo, 01 Quarto c/ 01 Banheiro, 02 Quartos c/ 01 Banheiro e 02 Quartos c/ 02 Banheiros.

### Acelerar o preenchimento

- **Buscar dias no banco** — reaproveita descrições de dias já escritas para a cidade.
- **Importar dia a dia do circuito** — traz o dia a dia de um circuito cadastrado.
- **Importar por texto** — em Hotéis e Passeios, cole o texto do fornecedor e confira os campos lidos.
- **Duplicar roteiro** — cria uma cópia para adaptar a outro cliente.

### Gerar o dia a dia com IA

1. No roteiro, na aba **Itinerário**, clique em **Gerar com IA**. O botão só aparece para usuários liberados.
2. Informe **Cidade de origem**, adultos e crianças.
3. Escolha o **Objetivo da viagem**:
   - **Geral** — equilíbrio entre passeios, cultura e tempo livre;
   - **Fly & Drive** — aéreo + hotel + carro; o dia a dia sai como sugestão, com distância em km, tempo e rota de cada trajeto;
   - **Parques temáticos** — um parque por dia, com descanso entre parques quando os dias permitem e atrações imperdíveis de cada parque (informe os parques desejados, na ordem de preferência);
   - **Cultural** — principais pontos turísticos, museus e monumentos;
   - **Praia** — cidade base com bate-voltas às praias e passeios da região;
   - **Natureza** — parques nacionais, trilhas, mirantes, cachoeiras e trens panorâmicos.
4. Informe as **estadias** (aba **Tenho as datas e hotéis**): uma linha por cidade com check-in, check-out e, se quiser, o hotel. Use **Importar da aba Hotéis** ou **Colar texto** (ex.: "em Lisboa, período de 10 fev a 17 fev 2027…").
5. Confira a **Prévia do dia a dia**: ela mostra exatamente quais cidades a IA vai usar em cada dia, sem custo. Corrija o que estiver em vermelho; avisos em amarelo não impedem a geração.
6. Em **Itens do roteiro**, marque o que já está salvo nas outras abas (voos, carro, ingressos, passeios, seguro) para a IA citar no dia certo.
7. Em **Incluir na descrição**, informe alimentação, traslados e passeios (**Incluídos**, **Não incluídos** ou **Sugerir**) e, se quiser, as cidades em que valem.
8. Escreva o **Perfil da viagem** e as **Preferências para a IA** (ritmo, interesses, restrições) e clique em **Gerar roteiro**.
9. Revise o resultado na tela e clique em **Salvar roteiro**. Nada é salvo antes disso.

Sem datas por cidade, use a aba **Descrever a viagem** (ex.: "7 noites em Lisboa, 3 em Fátima e 4 no Porto"). O sistema monta as estadias para você conferir. Para maior precisão, prefira informar as datas de cada cidade.

### Emitir o PDF e gerar o orçamento

1. Escolha o **Modelo PDF**: **Padrão** ou **Moderno**.
2. Clique em **Visualizar PDF** para conferir.
3. Clique em **Gerar Orçamento**, confirme o cliente e o orçamento é criado a partir do roteiro.

## Campos e regras da geração com IA

| Regra                         | Como funciona                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Datas e cidades               | Saem das estadias. A IA não muda as noites nem pula dias. Um dia que ela deixar em branco é completado com um texto básico e avisado |
| Hotéis                        | A IA nunca escreve o nome do hotel, preços, companhia aérea, número de voo ou horários                                               |
| Passeios "Sugerir"            | O texto vem como "Sugerimos uma visita ao…" ou "Sugerimos um passeio pelo…"                                                          |
| Salvar estadias na aba Hotéis | Opcional. Cria ou atualiza só cidade, nome e datas; nunca apaga sem você escolher **Remover**                                        |
| O que já está preenchido      | **Substituir** troca o dia a dia, os opcionais e as inclusões; **Juntar** soma ao que existe                                         |
| Gerar uma versão nova         | Cria do zero, sem reaproveitar gerações anteriores, e substitui o que está preenchido                                                |
| Reaproveitamento              | Sem **versão nova**, um pedido igual a outro já gerado volta na hora, sem custo                                                      |
| Limite                        | Cada usuário tem um limite de gerações por dia (padrão 30) e, opcionalmente, por mês                                                 |

## Dicas e cuidados

- Quanto mais completos as estadias e os itens, melhor o roteiro.
- Revise sempre o texto gerado antes de enviar ao cliente: a IA sugere, o consultor decide.
- Em **Fly & Drive**, as distâncias e os tempos são aproximados.

## Problemas comuns

- **"A geração de roteiro por IA ainda não está liberada para o seu usuário"** — peça ao administrador para liberar em Admin → Permissões.
- **"Limite de gerações por dia atingido"** — aguarde o dia seguinte ou peça ao administrador para ajustar o limite.
- **"Corrija as estadias para gerar"** — há cidades com datas sobrepostas, check-out antes do check-in ou linha sem cidade.

## Veja também

- Orçamentos
- Cadastros (Circuitos e Passeios Opcionais)
- Administração (IA dos roteiros)
