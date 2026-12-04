---
module_key: administracao
role_scope: admin
route_pattern: /admin
title: Administração da plataforma
summary: Empresas, planos e billing, usuários e convites, tipos de usuário, permissões, módulos, IA dos roteiros, e-mail, avisos, CRM, LGPD, logs e documentação.
tone: config
sort_order: 130
---

# Administração da plataforma

## Para que serve

A **Central Admin** controla a plataforma inteira: empresas clientes, cobrança, usuários, permissões, módulos, integrações e conformidade.

## Quem usa

Somente administradores do sistema. Ações aqui afetam todas as empresas.

## Telas

| Tela                     | O que faz                                                                                                                                      |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard Admin          | Usuários ativos, empresas no escopo, avisos, vínculos master pendentes                                                                         |
| Empresas                 | Cadastro corporativo, status de billing, plano e masters vinculados a cada empresa                                                             |
| Planos                   | Planos de assinatura (nome, mensalidade, moeda) e o MRR potencial                                                                              |
| Financeiro (Admin)       | Billing por empresa: status (Active, Trial, Past due, Suspended, Canceled), mensalidade, último pagamento e próximo vencimento; MRR das ativas |
| Usuários                 | Cadastro, empresa, tipo, uso individual, ativo, participação no ranking, convites, senha e 2FA                                                 |
| Tipos de usuário         | Perfis (cargos) com a matriz de permissões padrão aplicada aos novos usuários                                                                  |
| Permissões               | Matriz por usuário e disponibilidade global dos módulos; liberação da IA de roteiros                                                           |
| Módulos do Sistema       | Liga ou desliga módulos para todas as empresas                                                                                                 |
| IA dos roteiros          | Provedor e modelo (Claude ou Groq) usados na geração de roteiros                                                                               |
| E-mail                   | Envio (Resend ou SMTP), remetentes por área (Admin, Avisos, Financeiro, Suporte) e teste de envio                                              |
| Avisos                   | Modelos de e-mail administrativos usados nas ações de usuários                                                                                 |
| CRM — Templates          | Categorias, temas de arte e templates de mensagem do CRM                                                                                       |
| Aniversariantes          | Colaboradores que fazem aniversário no mês                                                                                                     |
| Parâmetros de Importação | Termos não comissionáveis (ex.: SEGURO, DU, RAV/RAC) buscados nos recibos                                                                      |
| Correção de recibos      | Ferramenta técnica de correção em lote de recibos                                                                                              |
| LGPD                     | Solicitações de titulares, registro de atividades de tratamento e anonimização                                                                 |
| Logs                     | Auditoria: data, módulo, ação, usuário, IP e detalhes                                                                                          |
| Documentação             | Este manual e outros guias internos                                                                                                            |

## Passo a passo

### Criar um usuário e enviar o convite

1. Em **Usuários**, clique em **Novo usuario**.
2. Informe nome completo, e-mail, **Tipo de usuario** e **Empresa**. Marque **Uso individual** se a pessoa trabalha sozinha, **Usuário ativo** e **Participa do ranking**.
3. Clique em **Enviar convite**. A pessoa ativa a conta pelo código recebido.

Na ficha do usuário, **Ações administrativas** permite **Enviar aviso administrativo**, **Redefinir senha** e **Resetar 2FA** (remove os fatores e obriga nova configuração).

### Ajustar permissões de um usuário

1. Em **Permissões**, abra o usuário.
2. Para cada módulo, escolha o nível: **Nenhum**, **Ver**, **Criar**, **Editar**, **Excluir** ou **Admin**.
3. Em **IA de Roteiros**, marque **Liberado para este usuario** e, se quiser, defina **Limite por dia** e **Limite por mes**. Sem limite específico, vale o padrão (30 gerações por dia).

Para mudar o padrão de vários usuários de uma vez, altere o **Tipo de usuário**: a matriz padrão é aplicada aos novos usuários daquele tipo.

### Escolher o modelo de IA dos roteiros

Em **IA dos roteiros**, escolha o modelo. A tela mostra o modelo em uso e a **Economia automática**: as instruções fixas vão em cache (desconto de 90% a 95% no Claude e de 50% no Groq) e pedidos idênticos são reaproveitados sem chamar a IA.

### Atender uma solicitação LGPD

1. Em **LGPD → Solicitações de Titulares**, abra a solicitação (prazo legal exibido; vencidas em destaque).
2. Escolha o **Novo Status** (Em Análise, Concluída, Recusada) e escreva a **Resposta ao titular**.
3. Para apagar dados pessoais, use **Anonimizar Dados** (cliente ou acompanhante). **Esta operação é irreversível.**
4. Mantenha o **Registro de Atividades de Tratamento** (finalidade, base legal, dados, retenção) atualizado.

## Dicas e cuidados

- Desligar um módulo em **Módulos do Sistema** tira o acesso de todos, mesmo de quem tem permissão.
- Teste o e-mail em **E-mail → Validação** depois de trocar chaves ou remetentes.
- Consulte os **Logs** antes de investigar uma alteração: cada ação registra usuário, data e IP.

## Veja também

- Perfis e permissões
- Área Master
- Referência técnica
