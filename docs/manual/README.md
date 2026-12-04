# Manual do vturapp

Fonte da documentação exibida em **Admin → Documentação** (instância `manual`).

- Cada arquivo `NN-*.md` é uma seção. O cabeçalho entre `---` define onde ela aparece:
  `module_key`, `role_scope` (all, vendedor, gestor, master, admin), `route_pattern`
  (tela a que se refere), `title`, `summary`, `tone` e `sort_order`.
- O texto segue o mesmo modelo em todas as seções: **Para que serve**, **Quem usa**,
  **Passo a passo**, **Campos e regras**, **Dicas e cuidados**, **Problemas comuns** e
  **Veja também**.
- Depois de editar, gere a migração com
  `node scripts/docs/gerar-migracao-manual.mjs` e aplique com `npm run d1:migrate:prod`.
  A migração só **insere** seções que ainda não existem: o que um administrador já
  editou na tela nunca é sobrescrito. Para publicar uma revisão de uma seção que já
  existe, edite-a na tela (ou exclua e aplique uma nova migração).

Boas práticas usadas: linguagem do usuário (os mesmos nomes de menus e botões da tela),
tarefas em passos numerados, uma ideia por parágrafo, regras de negócio explícitas,
separação entre guia de uso e referência técnica, e manutenção junto com o código
(docs-as-code).
