// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { marcarBotoes, rotularBotoesSoIcone } from './iconesComTooltip';

describe('marcarBotoes', () => {
  it('põe tooltip e classe só em botões com ícone e texto', () => {
    const raiz = document.createElement('div');
    raiz.innerHTML = `
      <button id="a"><svg></svg> Excluir</button>
      <button id="b">Sem ícone</button>
      <button id="c" title="Já tinha"><svg></svg> Abrir</button>
      <button id="d"><svg></svg></button>`;
    marcarBotoes(raiz);
    const a = raiz.querySelector('#a')!;
    expect(a.getAttribute('title')).toBe('Excluir');
    expect(a.getAttribute('aria-label')).toBe('Excluir');
    expect(a.classList.contains('vtur-icon-only')).toBe(true);
    expect(raiz.querySelector('#b')!.classList.contains('vtur-icon-only')).toBe(false);
    expect(raiz.querySelector('#c')!.getAttribute('title')).toBe('Já tinha');
    expect(raiz.querySelector('#c')!.classList.contains('vtur-icon-only')).toBe(true);
    expect(raiz.querySelector('#d')!.classList.contains('vtur-icon-only')).toBe(false);
  });

  it('atualiza o tooltip quando o texto muda', () => {
    const raiz = document.createElement('div');
    raiz.innerHTML = '<button><svg></svg> Salvar</button>';
    marcarBotoes(raiz);
    raiz.querySelector('button')!.lastChild!.textContent = ' Salvando...';
    marcarBotoes(raiz);
    expect(raiz.querySelector('button')!.getAttribute('title')).toBe('Salvando...');
  });
});

describe('rotularBotoesSoIcone', () => {
  it('escreve o nome ao lado do ícone, uma vez só', () => {
    const raiz = document.createElement('div');
    raiz.innerHTML =
      '<button aria-label="Excluir roteiro"><svg></svg></button><button><svg></svg> Abrir</button>';
    rotularBotoesSoIcone(raiz);
    rotularBotoesSoIcone(raiz);
    const [excluir, abrir] = raiz.querySelectorAll('button');
    expect(excluir.textContent?.trim()).toBe('Excluir roteiro');
    expect(abrir.textContent?.trim()).toBe('Abrir');
  });
});

describe('ações destrutivas no painel', () => {
  it('marca Excluir/Remover para ficarem em vermelho', () => {
    const raiz = document.createElement('div');
    raiz.innerHTML =
      '<button aria-label="Excluir roteiro"><svg></svg></button><button><svg></svg> Editar</button><button>Remover item</button>';
    rotularBotoesSoIcone(raiz);
    const [excluir, editar, remover] = raiz.querySelectorAll('button');
    expect(excluir.dataset.acao).toBe('perigo');
    expect(editar.dataset.acao).toBeUndefined();
    expect(remover.dataset.acao).toBe('perigo');
  });
});
