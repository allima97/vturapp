---
module_key: clientes
role_scope: all
route_pattern: /clientes
title: Clientes
summary: Cadastro de clientes, acompanhantes e documentos de viagem, histórico comercial e contato rápido.
tone: teal
sort_order: 40
---

# Clientes

## Para que serve

Guarda a carteira de clientes com contato, endereço, classificação, acompanhantes, documentos e todo o histórico de vendas, orçamentos e viagens.

## Quem usa

Vendedores (os próprios clientes), gestores e administrativos (a carteira da empresa).

## Passo a passo

### Cadastrar um cliente

1. Em **Clientes**, clique em **Novo Cliente**.
2. Em **Dados cadastrais**, escolha o **Tipo de pessoa** (Pessoa Física ou Jurídica) e preencha nome, CPF/CNPJ, data de nascimento, gênero e nacionalidade.
3. Em **Contato e relacionamento**, informe telefone, e-mail, **Tipo de cliente**, **Classificação** e **Tags** (por exemplo: vip, aniversario, indicacao).
4. Preencha o endereço (o **CEP** completa rua, cidade e estado) e as **Notas operacionais**.
5. Salve.

### Cadastrar acompanhantes

1. Abra o cliente e clique em **Editar**.
2. Na aba **Acompanhantes**, inclua as pessoas que costumam viajar com ele.

### Guardar documentos de viagem

1. Em **Editar**, vá à aba **Documentos**.
2. Para o cliente ou para cada acompanhante, informe o tipo (passaporte, RG, CNH ou CIN), número, emissão, validade e anexe a cópia digitalizada.
3. A ficha do cliente mostra os documentos para consulta. Para incluir ou alterar, use **Editar**.
4. Documentos vencidos ou perto de vencer aparecem em destaque na ficha: o passaporte a partir de 3 meses antes da validade e o RG 1 mês antes de completar 10 anos.

### Consultar a ficha do cliente

A ficha reúne **Resumo do cliente** (total em vendas, última compra, viagens vinculadas, ticket médio, orçamentos), **Histórico de vendas**, **Histórico de orçamentos**, **Viagens**, **Contatos enviados** e **Notas e contexto**.

Os botões **WhatsApp**, **Ligar** e **E-mail** abrem o contato direto. **Enviar Aviso** usa os templates de mensagem. **Nova Venda** já abre a venda com o cliente.

## Campos e regras

| Campo         | Regra                                                                    |
| ------------- | ------------------------------------------------------------------------ |
| Status        | Ativo, Inativo ou Prospect (ainda não comprou)                           |
| Classificação | Usada nos filtros e nos relatórios de clientes (VIP, Regular, Ocasional) |
| CPF/CNPJ      | Ajuda a evitar cadastro duplicado; a busca aceita nome, e-mail ou CPF    |

## Dicas e cuidados

- Antes de cadastrar, busque pelo nome, e-mail ou CPF para não duplicar.
- Documentos são dados pessoais sensíveis: anexe só o necessário para a viagem.
- Pedidos do titular sobre os dados (acesso, correção, exclusão) são tratados em Admin → LGPD.

## Problemas comuns

- **"Cliente não encontrado ou sem permissão de acesso"** — o cliente é de outra empresa ou de outro vendedor fora do seu escopo.

## Veja também

- Orçamentos
- Vendas
- Parâmetros (Avisos e CRM)
