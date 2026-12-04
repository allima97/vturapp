---
module_key: manter_documentacao
role_scope: admin
route_pattern: /documentacao
title: Como manter esta documentação
summary: Padrão de escrita, onde fica a fonte do manual, como publicar uma revisão e quando atualizar.
tone: config
sort_order: 190
---

# Como manter esta documentação

## Para que serve

Garante que o manual continue certo e no mesmo padrão quando o sistema mudar.

## Onde fica

- **Na tela**: Admin → Documentação, instância `manual`. Cada seção tem módulo, perfil, rota, título, resumo e ordem.
- **No código**: `docs/manual/*.md` (um arquivo por seção). O cabeçalho de cada arquivo traz os mesmos campos da tela.

## Padrão de escrita

1. Use os mesmos nomes de menus, botões e campos da tela, em **negrito**.
2. Escreva para quem vai fazer a tarefa: frases curtas, voz ativa, uma ideia por parágrafo.
3. Tarefas em passos numerados, começando por um verbo ("Clique", "Informe", "Escolha").
4. Regras de negócio em tabelas (status, cálculos, limites).
5. Toda seção segue a ordem: **Para que serve**, **Quem usa**, **Passo a passo**, **Campos e regras**, **Dicas e cuidados**, **Problemas comuns**, **Veja também**. Omita a parte que não se aplica.
6. Não coloque dados de clientes, senhas, chaves de API ou valores reais nos exemplos.

## Quando atualizar

- Toda entrega que muda uma tela, um fluxo ou uma regra atualiza a seção correspondente no mesmo commit.
- Ao lançar um módulo novo, crie uma seção nova.
- Revise o manual inteiro a cada trimestre.

## Como publicar uma revisão

- **Ajuste rápido**: edite a seção em Admin → Documentação e salve. Depois, leve a mesma mudança para o arquivo em `docs/manual/`.
- **Seção nova**: crie o arquivo em `docs/manual/`, rode `node scripts/docs/gerar-migracao-manual.mjs`, faça o commit da migração gerada e aplique com `npm run d1:migrate:prod`.

A migração só insere seções que ainda não existem (mesma instância, perfil e módulo). Uma seção já cadastrada nunca é sobrescrita por ela, para não perder o que foi editado na tela.

## Veja também

- Referência técnica
