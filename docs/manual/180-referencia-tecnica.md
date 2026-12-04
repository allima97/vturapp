---
module_key: referencia_tecnica
role_scope: admin
route_pattern: /admin
title: Referência técnica
summary: Arquitetura, ambientes, banco de dados, publicação, migrações, segurança e onde ficam os documentos técnicos do projeto.
tone: config
sort_order: 180
---

# Referência técnica

## Para que serve

Resumo técnico para quem mantém o vturapp. Os detalhes ficam nos documentos do repositório (pasta `docs/`).

## Arquitetura

| Camada                     | Tecnologia                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------- |
| Interface                  | SvelteKit 2 + Svelte 5, Tailwind CSS 4 e componentes próprios (`$lib/components/ui`)  |
| API                        | Hono, montada em `/api/v1` e `/api/v2` (`src/lib/server/api/app.ts`)                  |
| Execução                   | Cloudflare Workers (adapter-cloudflare)                                               |
| Banco                      | Cloudflare D1 (`DB`, base principal) e D1 geográfica isolada (`GEO_DB`, GeoNames)     |
| Arquivos                   | Cloudflare R2 (`R2`)                                                                  |
| Cache e sessões auxiliares | Cloudflare KV (`KV_BINDING`)                                                          |
| Autenticação               | Better Auth (e-mail e senha, convites, 2FA por TOTP, passkeys) e Cloudflare Turnstile |
| E-mail                     | Resend (configurado em Admin → E-mail)                                                |
| IA dos roteiros            | API do Claude ou do Groq, escolhidos em Admin → IA dos roteiros                       |
| Tarefas agendadas          | Triggers a cada 5 minutos e diário às 06:07 UTC (`src/lib/server/cron`)               |

## Ambientes

| Ambiente | Worker                            | Banco                |
| -------- | --------------------------------- | -------------------- |
| Local    | `npm run dev` ou `npm run dev:cf` | D1 local             |
| Staging  | `vturapp-staging`                 | `vturapp-db-staging` |
| Produção | `vturapp`                         | `vturapp-db`         |

## Publicação

1. `npm run verify` — checagem de tipos (`svelte-check`) e todos os testes (`vitest`).
2. `npm run cf:deploy` — roda o verify, gera o build de produção e publica no Worker de produção. Para staging: `npm run cf:deploy:staging`.
3. Migrações de banco: `npm run d1:migrate:staging` e `npm run d1:migrate:prod`. Os arquivos ficam em `drizzle/` e são aplicados em ordem numérica, uma única vez.

## Regras de manutenção

- Mudanças de banco sempre por migração nova em `drizzle/`; nunca editar uma migração já aplicada.
- As tabelas herdadas do sistema anterior usam o prefixo `legado_` no D1; o código as consulta pelo nome sem prefixo.
- Valores em dinheiro e datas seguem a ADR-005 (`docs/adr`).
- Antes de publicar, rode `npm run lint` (Prettier e ESLint).
- A geração de roteiros com IA guarda resultados e blocos de dias para reaproveitamento; ao mudar o prompt, suba `VERSAO_PROMPT` em `src/lib/server/roteiroIA/prompt.ts`.

## Segurança e dados pessoais

- Permissões por módulo e escopo por empresa, equipe e vendedor são verificados no servidor em cada requisição.
- Ações administrativas e alterações relevantes ficam registradas nos **Logs**.
- Documentos de clientes ficam no R2 em bucket privado, acessados por links assinados.
- Pedidos de titulares e anonimização são tratados em Admin → LGPD (Lei 13.709/2018).
- Backup e restauração: `docs/runbooks/F6-03-backup-restore.md`.

## Documentos do repositório

| Pasta                 | Conteúdo                                                                               |
| --------------------- | -------------------------------------------------------------------------------------- |
| `docs/adr`            | Decisões de arquitetura (stack, autenticação, interface, dinheiro e datas, read model) |
| `docs/f0` a `docs/f8` | Inventários, entidades, regras de papéis e o histórico das fases da reescrita          |
| `docs/runbooks`       | Procedimentos operacionais                                                             |
| `docs/manual`         | Fonte deste manual (veja a seção **Como manter esta documentação**)                    |

## Veja também

- Administração da plataforma
- Como manter esta documentação
