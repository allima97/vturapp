-- Vínculo opcional entre vouchers/passagens e a venda (e o recibo/serviço) que os originou.
-- O voucher pode existir sem venda; a tela da venda mostra quais serviços ainda não têm voucher.
ALTER TABLE "legado_vouchers" ADD COLUMN "venda_id" TEXT;
ALTER TABLE "legado_vouchers" ADD COLUMN "venda_recibo_id" TEXT;
CREATE INDEX IF NOT EXISTS "legado_idx_vouchers_venda" ON "legado_vouchers" ("venda_id");

ALTER TABLE "passagens" ADD COLUMN "venda_id" TEXT;
ALTER TABLE "passagens" ADD COLUMN "venda_recibo_id" TEXT;
CREATE INDEX IF NOT EXISTS "passagens_venda" ON "passagens" ("venda_id");
