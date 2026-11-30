-- Admin → Parâmetros de importação: a tela tinha o campo "Descrição" (e a coluna na
-- lista), mas a tabela não tinha onde guardar e o texto se perdia ao salvar.
ALTER TABLE "legado_parametros_pagamentos_nao_comissionaveis" ADD COLUMN "descricao" TEXT;
