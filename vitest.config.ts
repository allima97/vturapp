import { configDefaults, defineConfig } from 'vitest/config';
import { defaultClientConditions } from 'vite';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-pool-workers';

// Vitest 4: o antigo vitest.workspace.ts (defineWorkspace) virou `test.projects`, e o
// projeto workers usa o plugin cloudflareTest() no lugar de defineWorkersProject().
// O armazenamento agora é isolado por arquivo de teste (isolatedStorage saiu), o que
// também elimina o erro "Expected .sqlite, got ...sqlite-shm" do pool antigo.
// Pula só migrations sem nenhum comando (arquivos só de comentários). Antes o filtro
// descartava também migrations reais que começavam com um comentário explicativo.
const semComentarios = (query: string) =>
  query
    .split('\n')
    .filter((linha) => !linha.trim().startsWith('--'))
    .join('\n')
    .trim();
const d1Migrations = (await readD1Migrations('./drizzle')).filter((migration) =>
  migration.queries.some((query) => semComentarios(query) !== '')
);

/**
 * Três grupos de testes:
 * - unit: os testes de sempre, em Node (arquivos *.test.ts).
 * - dom:  testes que montam componentes Svelte num navegador simulado (jsdom).
 *         Só arquivos *.dom.test.ts. Usam a versão "browser" do Svelte (mount/flushSync).
 * - workers: testes de integração no runtime Workers real (workerd via Miniflare),
 *         com D1 e R2 locais. Só arquivos *.workers.test.ts.
 */
export default defineConfig({
  test: {
    // O better-auth (better-call) deixa uma rejeição interna "solta" quando a senha está
    // errada, mesmo já tendo devolvido o 401 para a rota de login. O runtime de teste do
    // pool 0.13+ passou a reportá-la e isso fazia a suíte falhar. Ignora só esse caso.
    onUnhandledError(error) {
      const e = error as { name?: string; body?: { code?: string }; errorStack?: string; stack?: string };
      const pilha = `${e.errorStack ?? ''}${e.stack ?? ''}`;
      if (
        e.name === 'APIError' &&
        e.body?.code === 'INVALID_EMAIL_OR_PASSWORD' &&
        pilha.includes('better-auth')
      ) {
        return false;
      }
    },
    projects: [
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
        // Vite 6+: definir `conditions` substitui as padrão; mantê-las junto com 'browser'.
        resolve: { conditions: ['browser', ...defaultClientConditions] },
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['**/*.dom.test.ts'],
          setupFiles: ['./src/lib/testing/dom/setup.ts']
        }
      },
      {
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
          },
          cloudflareTest({
            wrangler: { configPath: './wrangler.test.toml' },
            miniflare: {
              bindings: {
                // Migrations Drizzle lidas do disco e aplicadas no D1 de teste
                TEST_MIGRATIONS: d1Migrations
              }
            }
          })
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
          include: ['**/*.workers.test.ts']
        }
      }
    ]
  }
});
