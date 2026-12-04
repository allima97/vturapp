---
module_key: parametros
role_scope: gestor
route_pattern: /parametros
title: Parâmetros da empresa
summary: Dados da empresa, equipe e convites, metas, escalas, câmbios, tipos de produto e pacote, regras por produto, PDFs, vouchers, CRM, avisos, notificações e integrações.
tone: config
sort_order: 120
---

# Parâmetros da empresa

## Para que serve

Configura como o vturapp funciona para a sua agência. As mudanças valem para todos os usuários da empresa.

## Quem usa

Gestores, master e administradores. Cada tela respeita o perfil: quem não tem acesso vê **Acesso restrito**.

## Telas

| Tela                        | O que configura                                                                                                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Empresa                     | Razão social, nome fantasia, CNPJ, inscrições, contato, endereço e identidade visual                                                                                                                         |
| Equipe                      | Usuários da empresa, quem está na sua equipe e os convites pendentes (e-mail, quem convidou, validade)                                                                                                       |
| Metas                       | Metas mensais de vendas e de produtos diferenciados, individuais ou em lote                                                                                                                                  |
| Escalas                     | Escala mensal da equipe: Trabalho, Plantão, Folga, Férias, Licença, Feriado; seleção múltipla para atribuir dias em lote                                                                                     |
| Câmbios                     | Cotação de cada moeda em reais (valor de 1 unidade), por data, usada em orçamentos e relatórios                                                                                                              |
| Tipos de Pacote             | Lista global de tipos de pacote usados nos recibos                                                                                                                                                           |
| Tipos de Produto            | Lista global de tipos de produto (Aéreo, Cruzeiro, Hotel, Ingresso, Pacote, Passeio, Seguro, Show, Transfer, Rodoviário, Outro)                                                                              |
| Regras por Produto          | Regra de comissão ou percentuais fixos para um produto                                                                                                                                                       |
| Regras por Produto + Pacote | Regra de comissão ou percentuais fixos para a combinação produto + tipo de pacote                                                                                                                            |
| Orçamentos (PDF)            | Dados do consultor, filial, contato, endereço, rodapé e imagens dos PDFs de orçamentos e roteiros                                                                                                            |
| Vouchers                    | Logos e imagens dos vouchers por fornecedor (Special Tours, Europamundo, Sato Tours, sua empresa, genérico)                                                                                                  |
| CRM                         | Cartões de relacionamento: escolha o tema (Aniversário, Natal, Páscoa, Ano Novo, Dia das Mães, Dia dos Pais, Dia da Mulher, Dia do Viajante, Geral), a cor e o texto; baixe o PNG ou compartilhe no WhatsApp |
| Avisos                      | Modelos de mensagem por ocasião, com escopo (sistema, master, gestor ou usuário)                                                                                                                             |
| Notificações                | Quais alertas são enviados (nova venda, pagamento, aniversário, orçamento aprovado, tarefa atrasada, meta atingida, lembrete de viagem D-1 etc.) e por qual canal                                            |
| Integrações                 | Chaves e endereços de APIs e serviços externos                                                                                                                                                               |

## Passo a passo

### Incluir um vendedor na equipe

1. O usuário é criado por um administrador em **Admin → Usuários → Novo usuario**, que envia o convite com **Enviar convite**.
2. A pessoa recebe o código por e-mail e ativa a conta em **Ativar conta**, na tela de login.
3. Em **Parâmetros → Equipe**, o gestor acompanha os **Convites pendentes** (convites têm validade) e marca quem faz parte da sua equipe na coluna **Na equipe**.

### Montar a escala do mês

1. Em **Escalas**, escolha o mês.
2. Ative **Seleção múltipla**, marque os dias e o colaborador e aplique o tipo (Trabalho, Folga etc.).
3. Ajuste células individuais clicando nelas. Cada colaborador vê a sua em **Perfil → Minha Escala**.

### Enviar um cartão de CRM

1. Em **CRM**, escolha o template e o tema.
2. Informe o nome do cliente e ajuste o texto em **Editar texto**.
3. Clique em **Baixar PNG** ou **Compartilhar no WhatsApp**.

## Dicas e cuidados

- Registre o câmbio do dia antes de montar orçamentos em moeda estrangeira.
- Revise o rodapé e os dados do consultor em **Orçamentos (PDF)** sempre que a equipe mudar.

## Veja também

- Financeiro e comissões (regras)
- Relatórios, metas e ranking
- Administração
