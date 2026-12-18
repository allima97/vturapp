/**
 * Tooltip e aria-label em botões de ação com ícone + texto.
 *
 * Aplique em um contêiner (`use:iconesComTooltip`): todo botão ou link-botão dentro dele
 * que tenha ícone (svg) e texto ganha `title`/`aria-label` com o texto. O padrão do
 * sistema no desktop é ícone + texto visíveis — o texto nunca é escondido.
 * Acompanha linhas e botões que entram depois (MutationObserver).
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

type OpcoesRotulo = { curto?: boolean };

/**
 * Botão só com ícone ganha o nome escrito ao lado (vindo do aria-label/title que ele já tem),
 * para ficar no padrão "ícone + texto". `curto` usa só a 1ª palavra ("Excluir roteiro" →
 * "Excluir"), para caber na coluna Ações das tabelas; o tooltip continua com o nome completo.
 */
export function rotularBotoesSoIcone(raiz: HTMLElement, opcoes: OpcoesRotulo = {}) {
  for (const el of raiz.querySelectorAll<HTMLElement>(SELETOR)) {
    // Marca ações destrutivas (Excluir, Remover…) para pintá-las de vermelho.
    const rotulo =
      textoDoBotao(el) || el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (ACAO_DESTRUTIVA.test(rotulo.trim())) el.dataset.acao = 'perigo';
    if (textoDoBotao(el) || el.querySelector('[data-rotulo-auto]')) continue;
    const nome = (el.getAttribute('title') || el.getAttribute('aria-label') || '').trim();
    if (!nome) continue;
    const span = document.createElement('span');
    span.dataset.rotuloAuto = '1';
    span.className = 'ml-1.5';
    span.textContent = opcoes.curto ? nome.split(/\s+/)[0] : nome;
    el.appendChild(span);
  }
}

export function botoesComRotulo(node: HTMLElement, opcoes: OpcoesRotulo = {}) {
  let atual = opcoes;
  rotularBotoesSoIcone(node, atual);
  const observer = new MutationObserver(() => rotularBotoesSoIcone(node, atual));
  observer.observe(node, { childList: true, subtree: true });
  return {
    update(novas: OpcoesRotulo = {}) {
      atual = novas;
    },
    destroy: () => observer.disconnect()
  };
}
