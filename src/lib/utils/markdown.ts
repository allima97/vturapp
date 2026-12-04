/**
 * Markdown → HTML para a tela de Documentação (manual do sistema).
 *
 * Suporta o que o manual usa: títulos (# a ####), parágrafos, **negrito**,
 * *itálico*, `código`, links, listas (com um nível de subitem), tabelas,
 * citações (>) e linha (---). Todo o texto é escapado antes de virar HTML:
 * só as tags geradas aqui chegam à tela, nunca HTML vindo do conteúdo.
 */

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/** Âncora de um título: "Gerar o dia a dia com IA" → "gerar-o-dia-a-dia-com-ia". */
export function slugTitulo(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[*`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Títulos ## e ### do texto, para o índice do painel de ajuda. */
export function titulosDoMarkdown(markdown: string) {
  return [...String(markdown || '').matchAll(/^(#{2,3})\s+(.+)$/gm)].map((m) => ({
    nivel: m[1].length,
    texto: m[2].trim(),
    id: slugTitulo(m[2].trim())
  }));
}

export function escapeHtml(texto: string) {
  return texto.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Só links internos (/rota, #âncora) ou http(s)/mailto. */
function urlSegura(url: string) {
  const u = url.trim();
  return /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(u) ? u : '';
}

function inline(texto: string): string {
  // Código primeiro: o conteúdo dele não recebe outras marcações.
  const partes = texto.split(/(`[^`]+`)/g);
  return partes
    .map((parte) => {
      if (/^`[^`]+`$/.test(parte))
        return `<code class="rounded bg-slate-100 px-1 py-0.5 text-[0.85em] text-slate-800">${escapeHtml(parte.slice(1, -1))}</code>`;
      let s = escapeHtml(parte);
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, rotulo: string, url: string) => {
        const seguro = urlSegura(url.replace(/&amp;/g, '&'));
        if (!seguro) return rotulo;
        const externo = /^https?:/i.test(seguro);
        return `<a href="${escapeHtml(seguro)}" class="text-blue-700 underline"${externo ? ' target="_blank" rel="noopener noreferrer"' : ''}>${rotulo}</a>`;
      });
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>');
      s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
      return s;
    })
    .join('');
}

const H_CLASSES: Record<number, string> = {
  1: 'mt-2 mb-3 text-xl font-bold text-slate-900',
  2: 'mt-6 mb-2 border-b border-slate-200 pb-1 text-lg font-semibold text-slate-900',
  3: 'mt-4 mb-2 text-base font-semibold text-slate-900',
  4: 'mt-3 mb-1 text-sm font-semibold text-slate-800'
};

const celulas = (linha: string) =>
  linha
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

const ehSeparadorTabela = (linha: string) =>
  /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(linha);
const itemLista = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

/** prefixoId: evita ids repetidos quando duas seções aparecem na mesma página. */
export function markdownParaHtml(markdown: string, prefixoId = ''): string {
  const linhas = String(markdown || '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < linhas.length) {
    const linha = linhas[i];

    if (!linha.trim()) {
      i++;
      continue;
    }

    const titulo = linha.match(/^(#{1,4})\s+(.*)$/);
    if (titulo) {
      const n = titulo[1].length;
      const id = slugTitulo(titulo[2].trim());
      html.push(
        `<h${n} id="${prefixoId}${id}" class="scroll-mt-4 ${H_CLASSES[n]}">${inline(titulo[2])}</h${n}>`
      );
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(linha)) {
      html.push('<hr class="my-4 border-slate-200" />');
      i++;
      continue;
    }

    // Tabela: linha com | seguida da linha separadora.
    if (linha.includes('|') && i + 1 < linhas.length && ehSeparadorTabela(linhas[i + 1])) {
      const cabecalho = celulas(linha);
      i += 2;
      const corpo: string[][] = [];
      while (i < linhas.length && linhas[i].includes('|') && linhas[i].trim()) {
        corpo.push(celulas(linhas[i]));
        i++;
      }
      html.push(
        '<div class="my-3 overflow-x-auto"><table class="w-full border-collapse text-sm">' +
          `<thead><tr>${cabecalho.map((c) => `<th class="border border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-700">${inline(c)}</th>`).join('')}</tr></thead>` +
          `<tbody>${corpo
            .map(
              (l) =>
                `<tr>${cabecalho.map((_, k) => `<td class="border border-slate-200 px-3 py-2 align-top text-slate-700">${inline(l[k] ?? '')}</td>`).join('')}</tr>`
            )
            .join('')}</tbody></table></div>`
      );
      continue;
    }

    if (/^>\s?/.test(linha)) {
      const bloco: string[] = [];
      while (i < linhas.length && /^>\s?/.test(linhas[i])) {
        bloco.push(linhas[i].replace(/^>\s?/, ''));
        i++;
      }
      html.push(
        `<blockquote class="my-3 border-l-4 border-blue-200 bg-blue-50 px-4 py-2 text-slate-700">${inline(bloco.join(' '))}</blockquote>`
      );
      continue;
    }

    const lista = linha.match(itemLista);
    if (lista && !lista[1]) {
      const ordenada = /\d/.test(lista[2]);
      const itens: { texto: string; sub: { texto: string; ordenada: boolean }[] }[] = [];
      while (i < linhas.length) {
        const m = linhas[i].match(itemLista);
        if (m && !m[1]) {
          itens.push({ texto: m[3], sub: [] });
          i++;
        } else if (m && m[1] && itens.length) {
          itens[itens.length - 1].sub.push({ texto: m[3], ordenada: /\d/.test(m[2]) });
          i++;
        } else if (linhas[i].trim() && /^\s{2,}\S/.test(linhas[i]) && itens.length) {
          // Continuação do item anterior.
          itens[itens.length - 1].texto += ` ${linhas[i].trim()}`;
          i++;
        } else break;
      }
      const tag = ordenada ? 'ol' : 'ul';
      const classe = ordenada ? 'list-decimal' : 'list-disc';
      html.push(
        `<${tag} class="my-2 ${classe} space-y-1 pl-6 text-slate-700">${itens
          .map((it) => {
            const sub = it.sub.length
              ? `<${it.sub[0].ordenada ? 'ol' : 'ul'} class="mt-1 ${it.sub[0].ordenada ? 'list-decimal' : 'list-disc'} space-y-1 pl-6">${it.sub.map((s) => `<li>${inline(s.texto)}</li>`).join('')}</${it.sub[0].ordenada ? 'ol' : 'ul'}>`
              : '';
            return `<li>${inline(it.texto)}${sub}</li>`;
          })
          .join('')}</${tag}>`
      );
      continue;
    }

    // Parágrafo: junta linhas até uma linha vazia ou outro bloco.
    const paragrafo: string[] = [];
    while (
      i < linhas.length &&
      linhas[i].trim() &&
      !/^(#{1,4})\s/.test(linhas[i]) &&
      !/^>\s?/.test(linhas[i]) &&
      !(linhas[i].match(itemLista) && !linhas[i].match(itemLista)![1]) &&
      !(linhas[i].includes('|') && i + 1 < linhas.length && ehSeparadorTabela(linhas[i + 1]))
    ) {
      paragrafo.push(linhas[i].trim());
      i++;
    }
    html.push(`<p class="my-2 leading-relaxed text-slate-700">${inline(paragrafo.join(' '))}</p>`);
  }

  return html.join('\n');
}
