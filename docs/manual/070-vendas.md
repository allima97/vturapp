---
module_key: vendas
role_scope: all
route_pattern: /vendas
title: Vendas
summary: Lançar a venda em três etapas (dados, recibos e pagamento), entender o status, conferir a conciliação e cancelar.
tone: teal
sort_order: 70
---

# Vendas

## Para que serve

A venda registra o que o cliente comprou. Ela alimenta a operação da viagem, o ranking, as metas, os relatórios e o cálculo de comissões.

## Quem usa

Vendedores (as próprias vendas), gestores (a equipe) e o financeiro (conferência).

## Passo a passo

### Lançar uma venda

1. Em **Vendas**, clique em **Nova Venda**. Se vier de um orçamento aprovado, os dados já chegam preenchidos.
2. **Etapa 1 — Dados da venda**: empresa, vendedor, cliente, **Cidade padrão da venda**, **Lançada em**, **Data de embarque** e **Data final**.
3. **Etapa 2 — Recibos**: inclua um recibo para cada produto vendido, com **Número recibo**, cidade (ou **Usar cidade padrão da venda**), **Tipo de produto**, **Produto**, **Reserva**, **Tipo de pacote**, valores, taxas, **DU**, **RAV/RAC** e o link do contrato.
4. **Etapa 3 — Forma de pagamento**: para cada pagamento, informe **Forma**, **Operação**, **Plano**, **Valor bruto**, **Desconto**, **Qtd. parcelas**, **1º vencimento** e se **Paga comissão**.
5. Confira o resumo (valor total, bruto, pago e não comissionado) e salve.

### Consultar e editar

A tela da venda mostra o **Painel executivo** (status, conciliação, diferença financeira), os recibos, os pagamentos e as parcelas. Use **Editar venda** para corrigir dados.

### Cancelar

Use **Cancelar Venda** quando o cliente desistir. A venda fica como **Cancelada**, os recibos dela são removidos (os números ficam livres para uso) e o ranking é recalculado. Sem recibos, a venda deixa de gerar comissão. **Excluir** remove o registro e deve ser usado só para lançamentos feitos por engano.

## Campos e regras

| Status     | Quando acontece                 |
| ---------- | ------------------------------- |
| Pendente   | Ainda sem data de embarque      |
| Confirmada | Embarque no futuro              |
| Em viagem  | Entre o embarque e a data final |
| Concluída  | Depois da data final            |
| Cancelada  | Cancelada manualmente           |

O status é calculado pelas datas; você não precisa mudá-lo à mão.

| Conceito               | Regra                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| Recibo                 | Cada produto da venda; é a base do cálculo de comissão                                         |
| Valor não comissionado | Parte dos recibos que não gera comissão (taxas, seguros e termos definidos pelo administrador) |
| Paga comissão          | Pagamentos com formas que não pagam comissão reduzem a base de comissão                        |
| Conciliação            | A venda está conciliada quando recibos e pagamentos batem; diferenças aparecem no painel       |

## Dicas e cuidados

- Um número de recibo e uma reserva não podem se repetir.
- Lance a venda no dia: o ranking e o placar são atualizados com ela.
- Confira a **Data de embarque**: ela define o status e aparece em Viagens e Follow-up.

## Problemas comuns

- **"Venda não encontrada ou sem permissão de acesso"** — a venda é de outro vendedor fora do seu escopo.
- **Diferença financeira identificada** — a soma dos pagamentos não bate com a dos recibos; revise valores, descontos e taxas.
- **Vendedor não aparece na lista** — o usuário está inativo ou é de outra empresa.

## Veja também

- Orçamentos
- Financeiro e comissões
- Relatórios, metas e ranking
