---
module_key: financeiro
role_scope: gestor
route_pattern: /financeiro
title: Financeiro e comissões
summary: Dashboard financeiro, caixa, regras e cálculo de comissões, pagamento e fechamento, rateio entre vendedores, formas de pagamento, conciliação e notas fiscais.
tone: config
sort_order: 90
---

# Financeiro e comissões

## Para que serve

Controla o dinheiro da agência e a remuneração da equipe: entradas e saídas, comissões por recibo, rateios, formas de pagamento e conciliação com o extrato da operadora.

## Quem usa

Perfis Financeiro, Gestor, Master e Admin. O vendedor vê as próprias comissões.

## Dashboard financeiro e Caixa

- O **Dashboard Financeiro** mostra entradas, saídas, saldo, a fila financeira, recibos conciliados e pendências fiscais do período.
- Em **Caixa**, clique em **Nova Movimentação**, escolha **Entrada (Receita)** ou **Saída (Despesa)**, a categoria (Venda, Comissão, Fornecedor, Despesa Operacional, Outro), descrição, valor, data e forma de pagamento. Filtre por mês atual, últimos 7 dias ou período personalizado.

## Regras de comissão

Em **Financeiro → Regras**, clique em **Nova Regra**. Há dois tipos:

| Tipo                         | Como calcula                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geral (percentuais fixos)    | Abaixo de 100% da meta: **Meta não atingida (%)**. De 100% a 119%: **Meta atingida (%)**. A partir de 120%: **Super meta (%)**                                                                    |
| Escalonável (faixas PRE/POS) | Faixas **PRE** (abaixo de 100% da meta) e **POS** (a partir de 100%). Em cada faixa, **De (%)** e **Até (%)** da meta; a cada **Inc. Meta (%)** atingido, o percentual sobe **Inc. Comissão (%)** |

Monte as faixas sem sobreposição. Uma regra pode ser vinculada a um produto ou a um produto + tipo de pacote em **Parâmetros → Regras por Produto** e **Regras por Produto + Pacote**; percentuais fixos definidos ali têm prioridade sobre a regra.

O percentual de meta usado é o atingimento do vendedor no mês (metas em **Parâmetros → Metas**).

## Calcular, pagar e fechar comissões

1. Em **Comissionamento → Cálculo**, escolha empresa, período, mês de referência e, se quiser, um vendedor. Clique em **Confirmar Cálculo**. Cada recibo fica como Calculada, Ignorada ou Erro, com a regra usada.
2. Em **Comissionamento**, veja as **Comissões por Recibo**, os totais pendentes e pagos. Use **Confirmar Pagamento** em um recibo ou **Pagamento em Lote** para vários, com data e observações.
3. Em **Fechamento**, escolha mês, ano, empresa e vendedor para conferir e exportar o fechamento do período.

## Ajustes de vendas (rateio)

Quando dois vendedores atuaram na mesma venda, configure o rateio do recibo:

1. Em **Ajustes de Vendas**, filtre o período e localize o recibo.
2. Clique em **Configurar Rateio**, escolha o **Vendedor destino**, o **% para o vendedor destino** e o motivo.

## Formas de pagamento

Cadastre cada forma aceita (PIX, cartão, boleto…) com **Desconto padrão (%)**, **Paga comissão** e **Permite desconto**. Pagamentos com formas que não pagam comissão não entram na base de comissão.

## Conciliação financeira

Confere os recibos lançados com o arquivo da operadora.

1. Em **Conciliação**, escolha empresa e mês e importe o arquivo.
2. Revise as diferenças detectadas, os pendentes de conciliação e de ranking e a baixa de RAC.
3. Marque **dia sem movimento** quando não houver lançamentos no dia. Execuções podem ser revertidas.

Os termos que identificam valores não comissionáveis na importação (ex.: SEGURO, DU, RAV/RAC) são cadastrados em **Admin → Parâmetros de Importação**.

## Notas fiscais

Base do módulo fiscal (NFS-e de serviços turísticos e NF-e quando aplicável). Não há emissão real até configurar o provedor, o certificado e as regras do município.

## Dicas e cuidados

- Calcule antes de pagar: o pagamento usa o valor calculado e fica registrado.
- Revise as regras no início do mês; mudanças valem para os próximos cálculos.

## Problemas comuns

- **Comissão zerada** — a regra está inativa, o pagamento é de uma forma que não paga comissão ou o valor do recibo é não comissionado.
- **Comissão menor que o esperado** — confira o atingimento da meta do vendedor no mês: abaixo de 100% vale o percentual de meta não atingida.
- **Recibo como Ignorada ou Erro** — abra o detalhe da linha no resultado do cálculo para ver o motivo.

## Veja também

- Vendas
- Relatórios, metas e ranking
- Parâmetros da empresa
