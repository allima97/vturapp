---
module_key: perfis_permissoes
role_scope: all
route_pattern: /admin/permissoes
title: Perfis e permissões
summary: Os seis papéis do sistema, o que cada um enxerga, os níveis de permissão por módulo e a herança entre módulos.
tone: info
sort_order: 150
---

# Perfis e permissões

## Para que serve

Explica por que cada pessoa vê telas e dados diferentes, e como o administrador controla isso.

## Papéis

O papel vem do **Tipo de usuário** do cadastro.

| Papel      | Alcance dos dados                                         |
| ---------- | --------------------------------------------------------- |
| Admin      | Toda a plataforma, todas as empresas                      |
| Master     | As empresas do seu portfólio                              |
| Financeiro | Os módulos financeiros das empresas vinculadas a ele      |
| Gestor     | A sua empresa e a equipe que gerencia                     |
| Vendedor   | A própria carteira: as suas vendas, clientes e orçamentos |
| Outro      | Só o que for liberado módulo a módulo                     |

Um usuário marcado como **Uso individual** é tratado como vendedor da própria agência, salvo se o tipo dele for de admin, master, financeiro ou gestor.

## Níveis de permissão por módulo

| Nível   | Permite                      |
| ------- | ---------------------------- |
| Nenhum  | Não acessa o módulo          |
| Ver     | Consultar                    |
| Criar   | Consultar e incluir          |
| Editar  | Consultar, incluir e alterar |
| Excluir | Tudo acima e excluir         |
| Admin   | Controle total do módulo     |

Cada nível inclui os anteriores.

## Herança entre módulos

Permissão em um módulo "pai" vale também para os "filhos":

| Módulo                                                                                                 | Também liberado por |
| ------------------------------------------------------------------------------------------------------ | ------------------- |
| Agenda, Tarefas, Mural de Recados, Minhas Preferências, Documentos Viagens, Controle de SAC, Campanhas | Operação            |
| Vouchers                                                                                               | Operação ou Viagens |
| CRM, Avisos                                                                                            | Parâmetros          |
| Formas de Pagamento                                                                                    | Financeiro          |

## Como o acesso é decidido

1. O módulo precisa estar ligado em **Admin → Módulos do Sistema** (vale para todos).
2. O usuário precisa ter permissão no módulo (direta ou herdada).
3. Os dados mostrados respeitam o alcance do papel (empresa, equipe ou carteira).

## Problemas comuns

- **Vejo o menu, mas a tela diz "sem permissão"** — você tem acesso ao módulo, mas o registro é de outra empresa ou de outro vendedor.
- **Um colega vê mais que eu** — confira o papel e a matriz de cada um em **Admin → Permissões**.

## Veja também

- Administração da plataforma
- Área Master
