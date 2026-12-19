import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/lib/styles/comprovante.css', 'utf8');

// Na impressão a página é escondida e só o comprovante volta a aparecer. A regra que mostra
// precisa pesar mais que a que esconde; se não, a folha sai em branco.
it('a regra de impressão mostra o comprovante por cima da que esconde a página', () => {
  const impressao = css.slice(css.indexOf('@media print'));
  expect(impressao).toContain('body:has(.comprovante) * {');
  expect(impressao).toMatch(
    /body:has\(\.comprovante\) \.comprovante,\s*body:has\(\.comprovante\) \.comprovante \* \{\s*visibility: visible;/
  );
});
