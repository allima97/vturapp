#!/usr/bin/env node
/**
 * Gera a migração D1 que carrega o manual (docs/manual/*.md) em
 * Admin → Documentação (tabela legado_system_documentation_sections).
 *
 * Uso: node scripts/docs/gerar-migracao-manual.mjs [arquivo-de-saida.sql]
 * Sem argumento, cria drizzle/NNNN_manual_sistema.sql com o próximo número.
 *
 * A migração só INSERE: seção que já existe (mesmo slug + perfil + módulo)
 * é mantida como está, para não apagar o que foi editado na tela.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = process.cwd();
const PASTA = join(RAIZ, 'docs/manual');
const SLUG = 'manual';
const PERFIS = new Set(['all', 'vendedor', 'gestor', 'master', 'admin']);
const TONS = new Set(['default', 'info', 'config', 'teal', 'green']);

/** UUID v5 estável a partir do slug + módulo (o mesmo a cada geração). */
function uuidEstavel(texto) {
  const h = createHash('sha1').update(`vturapp-manual:${texto}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

export function lerSecao(conteudo, arquivo) {
  const m = conteudo.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${arquivo}: cabeçalho --- ausente`);
  const meta = {};
  for (const linha of m[1].split('\n')) {
    const i = linha.indexOf(':');
    if (i > 0) meta[linha.slice(0, i).trim()] = linha.slice(i + 1).trim();
  }
  for (const campo of ['module_key', 'role_scope', 'title', 'tone', 'sort_order'])
    if (!meta[campo]) throw new Error(`${arquivo}: campo ${campo} obrigatório`);
  if (!PERFIS.has(meta.role_scope)) throw new Error(`${arquivo}: role_scope inválido`);
  if (!TONS.has(meta.tone)) throw new Error(`${arquivo}: tone inválido`);
  if (!/^[a-z0-9_]+$/.test(meta.module_key)) throw new Error(`${arquivo}: module_key inválido`);
  // O título já aparece no topo da tela: tira o "# Título" do começo do texto.
  const corpo = m[2].replace(/^\s*#\s+.*\n+/, '').trim();
  return {
    id: uuidEstavel(`${SLUG}:${meta.role_scope}:${meta.module_key}`),
    slug: SLUG,
    role_scope: meta.role_scope,
    module_key: meta.module_key,
    route_pattern: meta.route_pattern || null,
    title: meta.title,
    summary: meta.summary || null,
    content_markdown: corpo,
    tone: meta.tone,
    sort_order: Number(meta.sort_order) || 0
  };
}

const sql = (v) =>
  v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;

export function gerarSql(secoes) {
  const linhas = [
    '-- Manual do vturapp (Admin → Documentação, instância "manual").',
    '-- Gerado por scripts/docs/gerar-migracao-manual.mjs a partir de docs/manual/*.md.',
    '-- Só insere seções novas: o que já foi editado na tela não é sobrescrito.',
    ''
  ];
  for (const s of secoes) {
    linhas.push(
      'INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")',
      `VALUES (${[s.id, s.slug, s.role_scope, s.module_key, s.route_pattern, s.title, s.summary, s.content_markdown, s.tone, s.sort_order].map(sql).join(', ')}, 1)`,
      'ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;',
      ''
    );
  }
  return linhas.join('\n');
}

export function carregarManual(pasta = PASTA) {
  return readdirSync(pasta)
    .filter((f) => /^\d+-.*\.md$/.test(f))
    .sort()
    .map((f) => lerSecao(readFileSync(join(pasta, f), 'utf8'), f));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const secoes = carregarManual();
  let saida = process.argv[2];
  if (!saida) {
    const nums = readdirSync(join(RAIZ, 'drizzle'))
      .map((f) => Number(f.match(/^(\d{4})_/)?.[1]))
      .filter(Number.isFinite);
    const prox = String(Math.max(0, ...nums) + 1).padStart(4, '0');
    saida = join(RAIZ, 'drizzle', `${prox}_manual_sistema.sql`);
  }
  writeFileSync(saida, gerarSql(secoes));
  console.log(`${secoes.length} seção(ões) → ${saida}`);
}
