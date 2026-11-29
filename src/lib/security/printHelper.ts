/**
 * Tag <script> do /print-helper.js (static/) para as páginas de impressão.
 * Nos documentos abertos como blob: (orçamento, roteiro) o caminho precisa ser absoluto,
 * porque "/print-helper.js" não resolve contra uma URL blob:. No servidor, relativo basta.
 */
export function printHelperScriptTag(origin?: string) {
  const base =
    origin ?? (typeof window !== 'undefined' && window.location ? window.location.origin : '');
  // "</scr" + "ipt>" evita fechar o <script> de um componente .svelte que importe isto.
  return `<script src="${base}/print-helper.js" defer></scr` + `ipt>`;
}
