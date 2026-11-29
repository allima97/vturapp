/// <reference types="@cloudflare/vitest-pool-workers/types" />
// Tipos do `env` dos testes *.workers.test.ts (vitest-pool-workers 0.13+).
// No pool novo, `env` de 'cloudflare:test' é `Cloudflare.Env` (antes era `ProvidedEnv`,
// estendida em 9 arquivos de teste). Os bindings vêm do wrangler.test.toml e do
// vitest.config.ts (TEST_MIGRATIONS).
import type { D1Migration } from '@cloudflare/vitest-pool-workers';
import type { ApiEnv } from '$lib/server/api/types';

type WorkerBindings = ApiEnv['Bindings'];

declare global {
  namespace Cloudflare {
    interface Env extends WorkerBindings {
      GEO_TEST: D1Database;
      TEST_MIGRATIONS: D1Migration[];
    }
  }
}

export {};
