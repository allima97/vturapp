import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { markdownParaHtml } from './markdown';

describe('markdownParaHtml', () => {
  it('títulos, parágrafos, negrito, itálico e código', () => {
    const html = markdownParaHtml(
      '## Passo a passo\nClique em **Salvar** e veja o *resumo*.\nUse `npm test`.'
    );
    expect(html).toContain('<h2');
    expect(html).toContain('Passo a passo</h2>');
    expect(html).toContain('<strong class="font-semibold text-slate-900">Salvar</strong>');
    expect(html).toContain('<em>resumo</em>');
    expect(html).toContain('>npm test</code>');
  });

  it('listas numeradas com subitens e listas simples', () => {
    const html = markdownParaHtml('1. Um\n2. Dois\n   - **A**\n   - B\n3. Três\n\n- x\n- y');
    expect(html).toMatch(
      /<ol[^>]*><li>Um<\/li><li>Dois<ul[^>]*><li><strong[^>]*>A<\/strong><\/li><li>B<\/li><\/ul><\/li><li>Três<\/li><\/ol>/
    );
    expect(html).toMatch(/<ul[^>]*><li>x<\/li><li>y<\/li><\/ul>/);
  });

  it('tabelas', () => {
    const html = markdownParaHtml(
      '| Status | Quando |\n| --- | --- |\n| Pendente | Sem embarque |'
    );
    expect(html).toContain('<table');
    expect(html).toContain('>Status</th>');
    expect(html).toContain('>Sem embarque</td>');
  });

  it('nunca deixa passar HTML do conteúdo nem links perigosos', () => {
    const html = markdownParaHtml(
      '<script>alert(1)</script> [x](javascript:alert(1)) [ok](/vendas) <img src=x onerror=alert(1)>'
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('<a href="/vendas" class="text-blue-700 underline">ok</a>');
  });

  it('link externo abre em nova aba com rel seguro', () => {
    expect(markdownParaHtml('[site](https://vtur.app)')).toContain(
      'target="_blank" rel="noopener noreferrer"'
    );
  });

  it('todas as seções do manual viram HTML sem texto cru de markdown', () => {
    const pasta = join(process.cwd(), 'docs/manual');
    const arquivos = readdirSync(pasta).filter((f) => /^\d+-.*\.md$/.test(f));
    expect(arquivos.length).toBeGreaterThanOrEqual(19);
    for (const f of arquivos) {
      const corpo = readFileSync(join(pasta, f), 'utf8').split(/^---$/m)[2];
      const html = markdownParaHtml(corpo);
      // Sem "**" ou "| --- |" sobrando: tudo foi convertido.
      expect(html, f).not.toContain('**');
      expect(html, f).not.toMatch(/\|\s*---/);
      expect(html, f).not.toMatch(/(^|>)#{1,4} /m);
    }
  });
});
