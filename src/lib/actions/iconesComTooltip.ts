/**
 * Botões de ação só com ícone no desktop (o texto vai para o tooltip).
 *
 * Aplique em um contêiner (`use:iconesComTooltip`): todo botão ou link-botão dentro dele
 * que tenha ícone (svg) e texto ganha `title`/`aria-label` com o texto e a classe
 * `vtur-icon-only`, que esconde o texto a partir de 641px (ver app.css). No mobile o
 * texto continua visível (regra dos botões em largura total). Botões sem ícone ficam
 * como estão. Acompanha linhas e botões que entram depois (MutationObserver).
 */
const SELETOR = 'button, a.vtur-button';

function textoDoBotao(el: HTMLElement) {
  return (el.textContent || '').replace(/\s+/g, ' ').trim();
}

export function marcarBotoes(raiz: HTMLElement) {
  for (const el of raiz.querySelectorAll<HTMLElement>(SELETOR)) {
    if (!el.querySelector('svg')) continue;
    const texto = textoDoBotao(el);
    if (!texto) continue;
    el.classList.add('vtur-icon-only');
    // Botão que já veio com tooltip próprio (title da tela): mantém o dele, só garante o aria-label.
    if (!el.dataset.tooltipAuto && el.getAttribute('title')) {
      if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.getAttribute('title')!);
      continue;
    }
    // Tooltip gerado do texto: acompanha mudanças (ex.: "Salvar" → "Salvando...").
    el.dataset.tooltipAuto = '1';
    if (el.getAttribute('title') !== texto) el.setAttribute('title', texto);
    if (el.getAttribute('aria-label') !== texto) el.setAttribute('aria-label', texto);
  }
}

export function iconesComTooltip(node: HTMLElement) {
  marcarBotoes(node);
  let agendado = false;
  const observer = new MutationObserver(() => {
    if (agendado) return;
    agendado = true;
    queueMicrotask(() => {
      agendado = false;
      marcarBotoes(node);
    });
  });
  observer.observe(node, { childList: true, subtree: true, characterData: true });
  return {
    destroy() {
      observer.disconnect();
    }
  };
}

/**
 * O inverso, para o painel de opções do mobile: botão só com ícone ganha o nome
 * (aria-label/title) escrito ao lado, para ficar no padrão "ícone + texto" em largura total.
 */
const ACAO_DESTRUTIVA = /^(excluir|remover|apagar|deletar|cancelar venda|inativar)/i;

export function rotularBotoesSoIcone(raiz: HTMLElement) {
  for (const el of raiz.querySelectorAll<HTMLElement>(SELETOR)) {
    // Marca ações destrutivas (Excluir, Remover…) para o painel pintá-las de vermelho.
    const rotulo =
      textoDoBotao(el) || el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (ACAO_DESTRUTIVA.test(rotulo.trim())) el.dataset.acao = 'perigo';
    if (textoDoBotao(el) || el.querySelector('[data-rotulo-auto]')) continue;
    const nome = (el.getAttribute('aria-label') || el.getAttribute('title') || '').trim();
    if (!nome) continue;
    const span = document.createElement('span');
    span.dataset.rotuloAuto = '1';
    span.className = 'ml-2';
    span.textContent = nome;
    el.appendChild(span);
  }
}

export function botoesComRotulo(node: HTMLElement) {
  rotularBotoesSoIcone(node);
  const observer = new MutationObserver(() => rotularBotoesSoIcone(node));
  observer.observe(node, { childList: true, subtree: true });
  return { destroy: () => observer.disconnect() };
}
