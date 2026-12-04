---
module_key: orcamentos
role_scope: all
route_pattern: /orcamentos
title: Orçamentos
summary: Criar a proposta, gerar o PDF, enviar ao cliente, registrar interações e converter em venda.
tone: teal
sort_order: 50
---

# Orçamentos

## Para que serve

O orçamento é a proposta comercial enviada ao cliente. O módulo acompanha o funil de vendas, do envio até a conversão em venda.

## Quem usa

Vendedores e gestores.

## Passo a passo

### Criar um orçamento

1. Em **Orçamentos**, clique em **Novo Orçamento**.
2. Busque o cliente por nome, e-mail ou CPF. Se ele não tiver cadastro, informe nome, telefone/WhatsApp e e-mail, ou use **Cadastrar novo cliente**.
3. Defina **Válido até** e a **Moeda** (Real, Dólar ou Euro).
4. Use **Adicionar Item** para cada produto (aéreo, hotel, pacote, seguro etc.) com o valor.
5. Escreva as observações (condições de pagamento, validade, regras) e salve. O **Valor Total do Orçamento** soma os itens.

Um orçamento também pode nascer de um roteiro: no roteiro, clique em **Gerar Orçamento** (veja **Roteiros**).

### Gerar e enviar o PDF

1. Abra o orçamento e vá em **Opções do PDF**.
2. Escolha o **Modelo do PDF**, se mostra **preços por produto** e o **cabeçalho com logo e consultor**.
3. Se quiser, informe um **Desconto no PDF**: ele aparece só no PDF e não altera o valor salvo.
4. Clique em **Visualizar PDF** para conferir e em **Enviar ao Cliente**.

Os dados do consultor, o endereço e o rodapé do PDF vêm de **Parâmetros → Orçamentos (PDF)**.

### Acompanhar e registrar interações

1. No orçamento, clique em **Registrar interação** e escolha o tipo: Ligação, Email, WhatsApp, Reunião ou Outro.
2. O painel **Próximo passo** indica o que fazer: registrar o primeiro contato, retomar o follow-up, criar a venda ou acompanhar a venda.

### Converter em venda

Quando o cliente aprovar, use o botão de criar a venda no orçamento. A tela **Nova Venda** abre já com os dados do orçamento. Depois de salva a venda, o orçamento passa a **Convertido em Venda** e fica como histórico.

## Campos e regras

| Status              | Significado                              |
| ------------------- | ---------------------------------------- |
| Novo                | Criado, ainda sem contato                |
| Pendente            | Em elaboração ou aguardando informação   |
| Enviado             | Enviado ao cliente, aguardando resposta  |
| Aprovado            | Cliente aprovou; pronto para virar venda |
| Convertido em Venda | Já virou venda                           |
| Rejeitado           | Cliente recusou                          |
| Expirado            | Passou da data **Válido até**            |

A lista mostra **Última interação** e destaca os orçamentos **Sem interação** e os que estão para vencer. Filtre por status e período (Hoje, Esta semana, Este mês, Mês passado).

## Dicas e cuidados

- Registre cada contato: o follow-up fica visível para a equipe e o painel mostra a prioridade.
- Confira a moeda antes de enviar: as cotações ficam em **Parâmetros → Câmbios**.

## Problemas comuns

- **O orçamento aparece como Expirado** — atualize a data **Válido até** em **Editar** e reenvie.
- **Não consigo criar a venda** — o orçamento já foi convertido ou o seu perfil não tem permissão em Vendas.

## Veja também

- Roteiros personalizados
- Vendas
