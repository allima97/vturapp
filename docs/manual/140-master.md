---
module_key: master
role_scope: master
route_pattern: /master
title: Área Master (várias empresas)
summary: Gestão do portfólio de empresas do master, usuários e permissões das empresas acessíveis.
tone: config
sort_order: 140
---

# Área Master (várias empresas)

## Para que serve

O perfil **Master** administra um grupo de agências (o portfólio). A área Master reúne as empresas acessíveis, os usuários delas e as permissões, sem acesso às demais empresas da plataforma.

## Quem usa

Usuários com perfil Master.

## Telas

| Tela              | O que faz                                                                              |
| ----------------- | -------------------------------------------------------------------------------------- |
| Master            | Escopo atual: usuários ativos, empresas no escopo, vínculos pendentes e módulos master |
| Empresas Master   | Cadastro das empresas do portfólio, com billing e plano                                |
| Usuários Master   | Usuários das empresas do portfólio, com perfil, escopo e status                        |
| Permissões Master | Matriz de módulos por usuário e a disponibilidade global dos módulos                   |

## Passo a passo

### Cadastrar um usuário em uma empresa do portfólio

1. Em **Usuários Master**, clique em **Novo usuario**.
2. Informe nome, e-mail, senha inicial, tipo de usuário e a **empresa** (obrigatória no cadastro master).
3. Defina se o usuário está ativo e se participa do ranking e salve.

### Trocar a empresa em análise

Nos dashboards e relatórios, o master escolhe a empresa no filtro **Empresa** ou vê **Todas as empresas** do portfólio.

## Campos e regras

- Usuários novos no escopo master sempre ficam vinculados a uma empresa.
- Um vínculo master pendente precisa ser aprovado para a empresa entrar no portfólio.
- Módulos desligados pelo administrador da plataforma não podem ser liberados pelo master.

## Veja também

- Administração da plataforma
- Perfis e permissões
