import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RAIZ = process.cwd();
const PASTA = join(RAIZ, 'docs/manual');
const MIGRACAO = join(RAIZ, 'drizzle/0043_manual_sistema.sql');

function cabecalho(arquivo: string) {
  const texto = readFileSync(join(PASTA, arquivo), 'utf8');
  const meta: Record<string, string> = {};
  for (const linha of texto.split(/^---$/m)[1].trim().split('\n')) {
    const i = linha.indexOf(':');
    meta[linha.slice(0, i).trim()] = linha.slice(i + 1).trim();
  }
  return meta;
}

describe('manual do sistema (docs/manual)', () => {
  const arquivos = readdirSync(PASTA).filter((f) => /^\d+-.*\.md$/.test(f));

  it('cada seção tem módulo único, perfil e tom válidos', () => {
    expect(arquivos.length).toBeGreaterThanOrEqual(19);
    const metas = arquivos.map(cabecalho);
    const chaves = metas.map((m) => `${m.role_scope}|${m.module_key}`);
    expect(new Set(chaves).size).toBe(chaves.length);
    for (const m of metas) {
      expect(['all', 'vendedor', 'gestor', 'master', 'admin']).toContain(m.role_scope);
      expect(['default', 'info', 'config', 'teal', 'green']).toContain(m.tone);
      expect(m.title).toBeTruthy();
    }
  });

  it('toda rota citada existe no sistema', () => {
    for (const m of arquivos.map(cabecalho)) {
      if (!m.route_pattern || m.route_pattern === '/') continue;
      expect(
        existsSync(join(RAIZ, 'src/routes/(app)', m.route_pattern)),
        `${m.module_key}: ${m.route_pattern}`
      ).toBe(true);
    }
  });

  it('a migração está em dia com os arquivos e só insere', () => {
    const saida = join(mkdtempSync(join(tmpdir(), 'manual-')), 'manual.sql');
    execFileSync('node', ['scripts/docs/gerar-migracao-manual.mjs', saida], { cwd: RAIZ });
    const gerada = readFileSync(saida, 'utf8');
    // Se falhar: rode `node scripts/docs/gerar-migracao-manual.mjs drizzle/0043_manual_sistema.sql`.
    expect(readFileSync(MIGRACAO, 'utf8')).toBe(gerada);
    expect(gerada.match(/INSERT INTO "legado_system_documentation_sections"/g)).toHaveLength(
      arquivos.length
    );
    expect(
      gerada.match(/ON CONFLICT \("slug", "role_scope", "module_key"\) DO NOTHING;/g)
    ).toHaveLength(arquivos.length);
    expect(gerada).not.toMatch(/DO UPDATE|DELETE|DROP/);
    // O título já aparece na tela: o conteúdo não começa repetindo "# Título".
    expect(gerada).not.toMatch(/, '# /);
  });
});
