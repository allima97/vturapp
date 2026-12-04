/**
 * Tours guiados: passo a passo que destaca as áreas de uma tela.
 *
 * `alvo` é um seletor CSS do elemento destacado. Passos cujo alvo não está na
 * tela (aba fechada, perfil sem acesso) são pulados. Os elementos ganham
 * `data-tour="…"` nas telas, para o tour não depender de classes de estilo.
 */
export type PassoTour = { alvo: string; titulo: string; texto: string };
export type Tour = { id: string; nome: string; passos: PassoTour[] };

const GERAL: Tour = {
  id: 'geral',
  nome: 'Conheça o vturapp',
  passos: [
    {
      alvo: '#vtur-menu-lateral',
      titulo: 'Menu',
      texto:
        'Todas as áreas do sistema ficam aqui, em blocos: Informativos, Operação, Financeiro, Parâmetros e Cadastros. Você só vê o que o seu perfil pode acessar.'
    },
    {
      alvo: '#topbar-btn-busca',
      titulo: 'Buscar tela',
      texto: 'Digite o nome de uma tela para ir direto a ela. Atalho: Ctrl K (⌘K no Mac).'
    },
    {
      alvo: '#topbar-btn-ajuda',
      titulo: 'Ajuda',
      texto:
        'Em qualquer tela, clique aqui (ou aperte F1) para ver como ela funciona, passo a passo. Os campos com o ícone ? também explicam o que preencher.'
    },
    {
      alvo: '#user-menu-btn',
      titulo: 'Sua conta',
      texto:
        'Perfil, agenda, autenticação em duas etapas e saída do sistema. Em Perfil → Personalizar Menu você esconde o que não usa.'
    }
  ]
};

const ROTEIRO: Tour = {
  id: 'roteiro',
  nome: 'Como montar um roteiro',
  passos: [
    {
      alvo: '[data-tour="roteiro-dados"]',
      titulo: 'Dados do roteiro',
      texto: 'Comece pelo nome, a duração, as cidades e o cliente.'
    },
    {
      alvo: '[data-tour="roteiro-abas"]',
      titulo: 'Abas da viagem',
      texto:
        'Cada aba é uma parte da proposta: itinerário, aéreo, carro, hotéis, passeios, investimento, pagamento e informações. Preencha só o que a viagem tem.'
    },
    {
      alvo: '#roteiro-btn-gerar-ia',
      titulo: 'Gerar com IA',
      texto:
        'Na aba Itinerário, a IA escreve o dia a dia a partir das estadias (cidade, check-in e check-out) e do objetivo da viagem. Você revisa antes de salvar.'
    },
    {
      alvo: '[data-tour="roteiro-acoes"]',
      titulo: 'PDF, salvar e orçamento',
      texto:
        'Escolha o modelo do PDF (Padrão ou Moderno), visualize, salve e, quando o cliente quiser seguir, use Gerar Orçamento.'
    }
  ]
};

const NOVA_VENDA: Tour = {
  id: 'nova-venda',
  nome: 'Como lançar uma venda',
  passos: [
    {
      alvo: '[data-tour="venda-etapas"]',
      titulo: 'Três etapas',
      texto:
        'A venda é lançada em 3 etapas: dados da venda, recibos (um por produto) e forma de pagamento. Você pode voltar a qualquer etapa antes de salvar.'
    },
    {
      alvo: '[data-tour="venda-form"]',
      titulo: 'Dados da etapa',
      texto:
        'Preencha os campos da etapa atual. A data de embarque define o status da venda e aparece em Viagens e Follow-up.'
    },
    {
      alvo: '#topbar-btn-ajuda',
      titulo: 'Dúvidas?',
      texto: 'A ajuda desta tela explica cada etapa, os status e os problemas mais comuns.'
    }
  ]
};

/** Tour oferecido em cada tela (por prefixo de rota). */
export function tourDaRota(pathname: string): Tour | null {
  const p = pathname.split(/[?#]/)[0];
  if (/^\/orcamentos\/roteiros\/[^/]+/.test(p)) return ROTEIRO;
  if (p === '/vendas/nova') return NOVA_VENDA;
  if (p === '/' || p.startsWith('/dashboard')) return GERAL;
  return null;
}

export const TOURS = { GERAL, ROTEIRO, NOVA_VENDA };

const chave = (id: string) => `vtur.tour.${id}`;

/** O tour já foi feito ou dispensado neste navegador? */
export function tourVisto(id: string) {
  try {
    return localStorage.getItem(chave(id)) === '1';
  } catch {
    return true; // Sem armazenamento: não insiste em oferecer.
  }
}

export function marcarTourVisto(id: string) {
  try {
    localStorage.setItem(chave(id), '1');
  } catch {
    // Navegador sem armazenamento: o convite volta na próxima visita.
  }
}
