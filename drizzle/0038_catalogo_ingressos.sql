-- Catálogo de ingressos por cidade, alimentado automaticamente: cada ingresso
-- salvo num roteiro (aba Ingressos) ou num orçamento (item do tipo Ingresso)
-- entra aqui, e vira sugestão na próxima vez que alguém da mesma empresa
-- incluir um ingresso na cidade. company_chave = id da empresa ('' sem empresa);
-- identidade = cidade (id geográfico quando houver, senão o nome normalizado).
CREATE TABLE "catalogo_ingressos" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "company_chave" TEXT NOT NULL DEFAULT '',
  "identidade" TEXT NOT NULL,
  "cidade" TEXT NOT NULL,
  "cidade_id" TEXT,
  "nome" TEXT NOT NULL,
  "nome_chave" TEXT NOT NULL,
  "categoria" TEXT NOT NULL DEFAULT '',
  "fornecedor" TEXT NOT NULL DEFAULT '',
  "usos" INTEGER NOT NULL DEFAULT 1,
  "created_by" TEXT REFERENCES "legado_users" ("id") ON DELETE SET NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX "catalogo_ingressos_unico_idx"
  ON "catalogo_ingressos" ("company_chave", "identidade", "nome_chave");
