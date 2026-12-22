-- Cadastro de produto do tipo Hotel: contato do hotel (telefone, WhatsApp, e-mail e site).
ALTER TABLE "legado_produtos" ADD COLUMN "telefone" TEXT;
ALTER TABLE "legado_produtos" ADD COLUMN "whatsapp" TEXT;
ALTER TABLE "legado_produtos" ADD COLUMN "email" TEXT;
ALTER TABLE "legado_produtos" ADD COLUMN "site" TEXT;
