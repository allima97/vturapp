import { configDefaults, defineWorkspace } from 'vitest/config';
import { defineWorkersProject, readD1Migrations } from '@cloudflare/vitest-pool-workers/config';

const d1Migrations = (await readD1Migrations('./drizzle')).filter((migration) =>
  migration.queries.some((query) => query.trim() && !query.trim().startsWith('--'))
);

/**
 * Três grupos de testes:
 * - unit: os testes de sempre, em Node (arquivos *.test.ts).
 * - dom:  testes que montam componentes Svelte num navegador simulado (jsdom).
 *         Só arquivos *.dom.test.ts. Usam a versão "browser" do Svelte (mount/flushSync).
 * - workers: testes de integração no runtime Workers real (workerd via Miniflare),
 *         com D1 e R2 locais. Só arquivos *.workers.test.ts. (F0-05 / F1-03b / F3-01)
 */
export default defineWorkspace([
  {
    extends: './vite.config.ts',
    test: {
      name: 'unit',
      environment: 'node',
      exclude: [...configDefaults.exclude, '**/*.dom.test.ts', '**/*.workers.test.ts']
    }
  },
  {
    extends: './vite.config.ts',
    resolve: { conditions: ['browser'] },
    test: {
      name: 'dom',
      environment: 'jsdom',
      include: ['**/*.dom.test.ts'],
      setupFiles: ['./src/lib/testing/dom/setup.ts']
    }
  },
  defineWorkersProject({
    plugins: [
      {
        name: 'better-auth-telemetry-sem-fs',
        enforce: 'pre',
        resolveId(id) {
          if (id === '@better-auth/telemetry') {
            return new URL('./node_modules/@better-auth/telemetry/dist/index.mjs', import.meta.url)
              .pathname;
          }
        }
      }
    ],
    ssr: {
      noExternal: ['better-auth', '@better-auth/telemetry', '@better-auth/core'],
      resolve: {
        conditions: ['workerd', 'worker', 'browser', 'module', 'import', 'default']
      }
    },
    resolve: {
      alias: {
        '@better-auth/telemetry': new URL(
          './node_modules/@better-auth/telemetry/dist/index.mjs',
          import.meta.url
        ).pathname,
        '$test/request-store': new URL(
          './node_modules/@sveltejs/kit/src/exports/internal/server.js',
          import.meta.url
        ).pathname,
        '$app/environment': new URL('./src/lib/testing/app-environment.ts', import.meta.url)
          .pathname,
        '$env/dynamic/private': new URL('./src/lib/testing/env-dynamic.ts', import.meta.url)
          .pathname,
        '$env/dynamic/public': new URL('./src/lib/testing/env-dynamic.ts', import.meta.url)
          .pathname,
        '$lib/server/v1': new URL('./src/lib/testing/workers-v1.ts', import.meta.url).pathname,
        '$lib/auth': new URL('./src/lib/testing/workers-auth.ts', import.meta.url).pathname,
        $lib: new URL('./src/lib', import.meta.url).pathname
      }
    },
    test: {
      name: 'workers',
      include: ['**/*.workers.test.ts'],
      poolOptions: {
        workers: {
          // VPW_SEM_ISOLAMENTO=1 desliga o "isolated storage" do pool. Contorna o defeito
          // conhecido do vitest-pool-workers < 0.13 ("Expected .sqlite, got ...sqlite-shm")
          // quando o runtime deixa os bancos internos em modo WAL. Sem isolamento, os
          // testes de um mesmo arquivo compartilham o D1 de teste. Padrão: isolado.
          isolatedStorage: process.env.VPW_SEM_ISOLAMENTO !== '1',
          singleWorker: process.env.VPW_SEM_ISOLAMENTO === '1',
          wrangler: { configPath: './wrangler.test.toml' },
          miniflare: {
            bindings: {
              // Migrations Drizzle lidas do disco e aplicadas no D1 de teste
              TEST_MIGRATIONS: d1Migrations
            }
          }
        }
      }
    }
  })
]);
