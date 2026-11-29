// Esvazia todas as tabelas do D1 de teste, mantendo o esquema e o registro das
// migrations (d1_migrations).
//
// Por quê: até o vitest-pool-workers 0.12, cada `it()` começava com o banco do jeito
// que o beforeAll deixou (armazenamento isolado por teste). A partir do 0.13 o
// isolamento é por ARQUIVO, então testes "autocontidos" que inserem os mesmos ids em
// cada `it()` passaram a colidir (UNIQUE constraint failed). Chamar isto no início do
// setup de cada teste devolve o comportamento antigo.
export async function limparD1(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT name FROM sqlite_master
        WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
          AND name NOT LIKE '_cf_%'
          AND name <> 'd1_migrations'`
    )
    .all<{ name: string }>();
  if (!results.length) return;
  // Num batch (transação), adiar as FKs permite apagar pais e filhos em qualquer ordem.
  await db.batch([
    db.prepare('PRAGMA defer_foreign_keys = ON'),
    ...results.map(({ name }) => db.prepare(`DELETE FROM "${name.replace(/"/g, '""')}"`))
  ]);
}
