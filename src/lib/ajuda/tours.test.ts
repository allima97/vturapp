import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { TOURS, tourDaRota } from './tours';

describe('tours guiados', () => {
  it('oferece o tour certo em cada tela', () => {
    expect(tourDaRota('/')?.id).toBe('geral');
    expect(tourDaRota('/dashboard')?.id).toBe('geral');
    expect(tourDaRota('/vendas/nova')?.id).toBe('nova-venda');
    expect(tourDaRota('/orcamentos/roteiros/abc-123')?.id).toBe('roteiro');
    expect(tourDaRota('/orcamentos/roteiros')).toBeNull();
    expect(tourDaRota('/vendas')).toBeNull();
  });

  it('cada alvo de tour existe no código da tela', () => {
    const fontes = [
      'src/lib/components/layout/Topbar.svelte',
      'src/lib/components/layout/Sidebar.svelte',
      'src/routes/(app)/vendas/nova/+page.svelte',
      'src/routes/(app)/orcamentos/roteiros/[id]/+page.svelte',
      'src/routes/(app)/orcamentos/roteiros/[id]/_components/AbaItinerario.svelte'
    ]
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    for (const tour of Object.values(TOURS)) {
      for (const passo of tour.passos) {
        const id = passo.alvo.match(/^#([\w-]+)$/)?.[1];
        const dataTour = passo.alvo.match(/^\[data-tour="([\w-]+)"\]$/)?.[1];
        expect(id || dataTour, passo.alvo).toBeTruthy();
        const marca = id ? `id="${id}"` : `data-tour="${dataTour}"`;
        expect(fontes.includes(marca), `${tour.id}: ${marca}`).toBe(true);
      }
    }
  });
});
