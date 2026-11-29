/*
 * Liga os controles das páginas de impressão (orçamento, roteiro, comprovante de venda)
 * sem JavaScript inline: botões com [data-print] chamam window.print() e selects com
 * [data-modelo-select] alternam os blocos .modelo[data-modelo]. Como é um arquivo do
 * próprio site, é permitido pela regra 'self' da CSP, sem 'unsafe-inline' nem nonce.
 */
(function () {
  function ligar() {
    document.querySelectorAll('[data-print]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        window.print();
      });
    });
    document.querySelectorAll('select[data-modelo-select]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var modelo = sel.value;
        document.querySelectorAll('.modelo').forEach(function (el) {
          el.hidden = el.getAttribute('data-modelo') !== modelo;
        });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
