import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // CSP com nonce em modo Report-Only: o SvelteKit põe nonce nos próprios scripts
    // inline e o navegador só RELATA violações para /csp-report, sem bloquear nada.
    // A CSP que vale continua a de src/lib/server/csp.ts (com 'unsafe-inline').
    // Quando o log ficar alguns dias sem violações, mover estas diretivas para
    // `directives` e tirar 'unsafe-inline' de script-src em csp.ts.
    csp: {
      mode: 'auto',
      reportOnly: {
        'default-src': ['self'],
        'base-uri': ['self'],
        'object-src': ['none'],
        'form-action': ['self'],
        'script-src': [
          'self',
          'wasm-unsafe-eval',
          'https://challenges.cloudflare.com',
          'https://static.cloudflareinsights.com'
        ],
        'style-src': ['self', 'unsafe-inline', 'https:'],
        'img-src': ['self', 'data:', 'blob:', 'https:'],
        'font-src': ['self', 'data:', 'https:'],
        'connect-src': [
          'self',
          'data:',
          'https://challenges.cloudflare.com',
          'https://cloudflareinsights.com'
        ],
        'frame-src': ['https://challenges.cloudflare.com'],
        'worker-src': ['self', 'blob:'],
        'report-uri': ['/csp-report']
      }
    },
    adapter: adapter({
      // Configurações do Cloudflare adapter
      routes: {
        include: ['/*'],
        exclude: ['<all>']
      }
    }),
    alias: {
      $components: 'src/lib/components',
      $stores: 'src/lib/stores',
      $db: 'src/lib/db',
      $api: 'src/lib/api',
      $theme: 'src/lib/theme',
      $utils: 'src/lib/utils'
    }
  }
};

export default config;
