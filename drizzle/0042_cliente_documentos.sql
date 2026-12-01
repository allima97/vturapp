-- Documentos de identificação de clientes e acompanhantes (passaporte, RG, CNH, CIN):
-- número, emissão, validade e a cópia digitalizada (R2, bucket privado clientes-documentos).
-- acompanhante_id nulo = documento do próprio cliente.
CREATE TABLE IF NOT EXISTS "legado_cliente_documentos" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "cliente_id" TEXT NOT NULL REFERENCES "legado_clientes" ("id") ON DELETE CASCADE,
  "acompanhante_id" TEXT REFERENCES "legado_cliente_acompanhantes" ("id") ON DELETE CASCADE,
  "company_id" TEXT,
  "tipo" TEXT NOT NULL CHECK ("tipo" IN ('passaporte', 'rg', 'cnh', 'cin')),
  "numero" TEXT,
  "data_emissao" TEXT,
  "data_validade" TEXT,
  "arquivo_path" TEXT,
  "arquivo_nome" TEXT,
  "arquivo_mime" TEXT,
  "arquivo_bytes" INTEGER,
  "created_by" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS "legado_cliente_documentos_cliente_idx"
  ON "legado_cliente_documentos" ("cliente_id");
CREATE INDEX IF NOT EXISTS "legado_cliente_documentos_acompanhante_idx"
  ON "legado_cliente_documentos" ("acompanhante_id");
CREATE INDEX IF NOT EXISTS "legado_cliente_documentos_validade_idx"
  ON "legado_cliente_documentos" ("company_id", "data_validade");
