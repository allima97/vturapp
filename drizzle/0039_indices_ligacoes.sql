-- Índices nas colunas de ligação usadas para abrir roteiros, vendas, recibos e
-- conciliação, e nos filtros de escopo de consultorias e roteiros.
-- Só cria índices: não altera dados, colunas nem regras. Pode ser aplicada a qualquer
-- momento (IF NOT EXISTS). Sem eles, o D1 lia a tabela inteira a cada consulta
-- (ex.: abrir um roteiro varria as 6 tabelas-filhas).

-- Roteiro e seus filhos
CREATE INDEX IF NOT EXISTS "legado_roteiro_dia_roteiro_id_idx" ON "legado_roteiro_dia" ("roteiro_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_hotel_roteiro_id_idx" ON "legado_roteiro_hotel" ("roteiro_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_transporte_roteiro_id_idx" ON "legado_roteiro_transporte" ("roteiro_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_passeio_roteiro_id_idx" ON "legado_roteiro_passeio" ("roteiro_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_investimento_roteiro_id_idx" ON "legado_roteiro_investimento" ("roteiro_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_pagamento_roteiro_id_idx" ON "legado_roteiro_pagamento" ("roteiro_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_personalizado_company_id_idx" ON "legado_roteiro_personalizado" ("company_id");
CREATE INDEX IF NOT EXISTS "legado_roteiro_personalizado_created_by_idx" ON "legado_roteiro_personalizado" ("created_by");
CREATE INDEX IF NOT EXISTS "legado_quote_roteiro_id_idx" ON "legado_quote" ("roteiro_id");

-- Vendas, recibos e conciliação
CREATE INDEX IF NOT EXISTS "legado_recibos_venda_id_idx" ON "legado_recibos" ("venda_id");
CREATE INDEX IF NOT EXISTS "legado_conciliacao_recibos_venda_id_idx" ON "legado_conciliacao_recibos" ("venda_id");
CREATE INDEX IF NOT EXISTS "legado_conciliacao_recibo_changes_venda_id_idx" ON "legado_conciliacao_recibo_changes" ("venda_id");
CREATE INDEX IF NOT EXISTS "legado_ranking_recibo_contribuicoes_venda_id_idx" ON "legado_ranking_recibo_contribuicoes" ("venda_id");
CREATE INDEX IF NOT EXISTS "legado_ranking_recibo_contribuicoes_vendedor_id_idx" ON "legado_ranking_recibo_contribuicoes" ("vendedor_id");

-- Clientes e consultorias
CREATE INDEX IF NOT EXISTS "legado_cliente_acompanhantes_cliente_id_idx" ON "legado_cliente_acompanhantes" ("cliente_id");
CREATE INDEX IF NOT EXISTS "legado_consultorias_online_created_by_idx" ON "legado_consultorias_online" ("created_by");
