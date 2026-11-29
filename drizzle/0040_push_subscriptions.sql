-- Assinaturas de notificação push (Web Push) por usuário/navegador.
-- Usadas pelos lembretes de consultoria. A rota /api/v1/push/subscribe já gravava
-- nesta tabela, mas ela nunca tinha sido criada.
CREATE TABLE IF NOT EXISTS "legado_push_subscriptions" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "user_id" TEXT NOT NULL REFERENCES "legado_users" ("id") ON DELETE CASCADE,
  "endpoint" TEXT NOT NULL,
  "p256dh" TEXT NOT NULL,
  "auth" TEXT NOT NULL,
  "user_agent" TEXT,
  "active" INTEGER NOT NULL DEFAULT 1,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "legado_push_subscriptions_endpoint_idx"
  ON "legado_push_subscriptions" ("endpoint");
CREATE INDEX IF NOT EXISTS "legado_push_subscriptions_user_idx"
  ON "legado_push_subscriptions" ("user_id", "active");
