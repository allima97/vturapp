/**
 * Ajuda contextual: qual seção do manual (docs/manual, Admin → Documentação)
 * e qual tópico dela explicam cada tela do sistema.
 *
 * `modulo` é o module_key da seção; `topico` é o título (## ou ###) que o
 * painel de ajuda abre em destaque. A regra mais específica (prefixo mais
 * longo) vence. Tela nova → acrescente uma linha aqui; o teste rotas.test.ts
 * avisa quando uma rota do sistema fica sem ajuda.
 */
export type AjudaDaTela = { modulo: string; topico?: string };

export const AJUDA_ROTAS: Record<string, AjudaDaTela> = {
  '/': { modulo: 'visao_geral', topico: 'O caminho de uma venda' },

  // Perfil e conta
  '/perfil': { modulo: 'acesso_conta', topico: 'Manter o perfil em dia' },
  '/perfil/mfa': { modulo: 'acesso_conta', topico: 'Ativar a autenticação em duas etapas (2FA)' },
  '/perfil/onboarding': { modulo: 'acesso_conta', topico: 'Completar o perfil (primeiro acesso)' },
  '/perfil/personalizar': { modulo: 'acesso_conta', topico: 'Personalizar o menu' },
  '/perfil/escala': { modulo: 'acesso_conta', topico: 'Ver a minha escala' },

  // Informativos e rotina
  '/dashboard': { modulo: 'rotina', topico: 'Dashboard' },
  '/dashboard/financeiro': { modulo: 'financeiro', topico: 'Dashboard financeiro e Caixa' },
  '/dashboard/admin': { modulo: 'administracao', topico: 'Telas' },
  '/dashboard/logs': { modulo: 'administracao', topico: 'Telas' },
  '/dashboard/master': { modulo: 'master', topico: 'Telas' },
  '/operacao/tarefas': { modulo: 'rotina', topico: 'Tarefas (board)' },
  '/operacao/agenda': { modulo: 'rotina', topico: 'Agenda' },
  '/operacao/acompanhamento': { modulo: 'rotina', topico: 'Follow-up (acompanhamento)' },
  '/operacao/recados': { modulo: 'rotina', topico: 'Mural de Recados' },
  '/aniversariantes': { modulo: 'rotina', topico: 'Aniversariantes' },
  '/consultoria-online': { modulo: 'rotina', topico: 'Consultoria Online' },
  '/operacao/minhas-preferencias': { modulo: 'rotina', topico: 'Minhas Preferências' },
  '/operacao/ultimas-compras': { modulo: 'rotina', topico: 'Últimas Compras' },

  // Comercial
  '/clientes': { modulo: 'clientes', topico: 'Consultar a ficha do cliente' },
  '/clientes/novo': { modulo: 'clientes', topico: 'Cadastrar um cliente' },
  '/orcamentos': { modulo: 'orcamentos', topico: 'Acompanhar e registrar interações' },
  '/orcamentos/novo': { modulo: 'orcamentos', topico: 'Criar um orçamento' },
  '/orcamentos/roteiros': { modulo: 'roteiros', topico: 'Criar um roteiro' },
  '/vendas': { modulo: 'vendas', topico: 'Consultar e editar' },
  '/vendas/nova': { modulo: 'vendas', topico: 'Lançar uma venda' },

  // Operação
  '/operacao/viagens': { modulo: 'operacao_viagens', topico: 'Acompanhar os embarques' },
  '/operacao/viagens/nova': { modulo: 'operacao_viagens', topico: 'Criar uma viagem manualmente' },
  '/operacao/vouchers': { modulo: 'operacao_viagens', topico: 'Vouchers' },
  '/operacao/passagens': { modulo: 'operacao_viagens', topico: 'Passagem (comprovante de viagem)' },
  '/operacao/documentos-viagens': { modulo: 'operacao_viagens', topico: 'Documentos de Viagens' },
  '/operacao/controle-sac': { modulo: 'operacao_viagens', topico: 'Controle SAC' },
  '/operacao/campanhas': { modulo: 'operacao_viagens', topico: 'Campanhas' },
  '/operacao/comissionamento': {
    modulo: 'financeiro',
    topico: 'Calcular, pagar e fechar comissões'
  },
  '/operacao/conciliacao': { modulo: 'financeiro', topico: 'Conciliação financeira' },

  // Financeiro
  '/financeiro': { modulo: 'financeiro', topico: 'Dashboard financeiro e Caixa' },
  '/financeiro/caixa': { modulo: 'financeiro', topico: 'Dashboard financeiro e Caixa' },
  '/financeiro/comissoes': { modulo: 'financeiro', topico: 'Calcular, pagar e fechar comissões' },
  '/financeiro/regras': { modulo: 'financeiro', topico: 'Regras de comissão' },
  '/financeiro/comissoes/regras': { modulo: 'financeiro', topico: 'Regras de comissão' },
  '/financeiro/ajustes-vendas': { modulo: 'financeiro', topico: 'Ajustes de vendas (rateio)' },
  '/financeiro/formas-pagamento': { modulo: 'financeiro', topico: 'Formas de pagamento' },
  '/financeiro/conciliacao': { modulo: 'financeiro', topico: 'Conciliação financeira' },
  '/financeiro/notas-fiscais': { modulo: 'financeiro', topico: 'Notas fiscais' },
  '/comissoes': { modulo: 'financeiro', topico: 'Calcular, pagar e fechar comissões' },

  // Relatórios e metas
  '/relatorios': { modulo: 'relatorios', topico: 'Relatórios disponíveis' },
  '/metas': { modulo: 'relatorios', topico: 'Metas' },
  '/parametros/metas': { modulo: 'relatorios', topico: 'Metas' },

  // Cadastros
  '/cadastros': { modulo: 'cadastros' },
  '/cadastros/produtos': { modulo: 'cadastros', topico: 'Produtos' },
  '/cadastros/circuitos': { modulo: 'cadastros', topico: 'Circuitos' },
  '/cadastros/cidades': { modulo: 'cadastros', topico: 'Cidades e destinos' },
  '/cadastros/destinos': { modulo: 'cadastros', topico: 'Cidades e destinos' },
  '/cadastros/estados': { modulo: 'cadastros', topico: 'Cidades e destinos' },
  '/cadastros/paises': { modulo: 'cadastros', topico: 'Cidades e destinos' },
  '/cadastros/opcionais': { modulo: 'cadastros', topico: 'Passeios Opcionais' },
  '/cadastros/lote': { modulo: 'cadastros', topico: 'Importação em lote (produtos)' },
  '/cadastros/fornecedores': { modulo: 'cadastros', topico: 'Fornecedores' },

  // Parâmetros
  '/parametros': { modulo: 'parametros', topico: 'Telas' },
  '/parametros/equipe': { modulo: 'parametros', topico: 'Incluir um vendedor na equipe' },
  '/parametros/escalas': { modulo: 'parametros', topico: 'Montar a escala do mês' },
  '/parametros/crm': { modulo: 'parametros', topico: 'Enviar um cartão de CRM' },
  '/parametros/regras-produto': { modulo: 'financeiro', topico: 'Regras de comissão' },
  '/parametros/regras-produto-pacote': { modulo: 'financeiro', topico: 'Regras de comissão' },

  // Administração e master
  '/admin': { modulo: 'administracao', topico: 'Telas' },
  '/admin/usuarios': { modulo: 'administracao', topico: 'Criar um usuário e enviar o convite' },
  '/admin/permissoes': { modulo: 'administracao', topico: 'Ajustar permissões de um usuário' },
  '/admin/tipos-usuario': { modulo: 'perfis_permissoes', topico: 'Papéis' },
  '/admin/ia': { modulo: 'administracao', topico: 'Escolher o modelo de IA dos roteiros' },
  '/admin/lgpd': { modulo: 'administracao', topico: 'Atender uma solicitação LGPD' },
  '/master': { modulo: 'master', topico: 'Telas' },
  '/master/usuarios': {
    modulo: 'master',
    topico: 'Cadastrar um usuário em uma empresa do portfólio'
  },
  '/documentacao': { modulo: 'manter_documentacao', topico: 'Como publicar uma revisão' },
  '/debug': { modulo: 'perfis_permissoes', topico: 'Como o acesso é decidido' },
  '/diagnostico': { modulo: 'referencia_tecnica' }
};

/** Normaliza o caminho: tira barra final, query e segmentos de ID (UUID ou número). */
function segmentos(pathname: string) {
  return (pathname.split(/[?#]/)[0] || '/').split('/').filter(Boolean);
}

/**
 * Seção e tópico de ajuda para uma URL. Rotas com ID (/vendas/123/editar)
 * caem na regra do prefixo (/vendas). Sem regra: visão geral.
 */
export function ajudaDaRota(pathname: string): AjudaDaTela & { rota: string } {
  const partes = segmentos(pathname);
  for (let n = partes.length; n >= 0; n--) {
    const rota = `/${partes.slice(0, n).join('/')}`;
    const regra = AJUDA_ROTAS[rota];
    if (regra) {
      // Ficha/edição de cliente: o tópico certo depende do final da URL.
      if (rota === '/clientes' && partes.at(-1) === 'editar')
        return { rota, modulo: 'clientes', topico: 'Cadastrar acompanhantes' };
      if (rota === '/vendas' && partes.at(-1) === 'editar')
        return { rota, modulo: 'vendas', topico: 'Consultar e editar' };
      if (rota === '/orcamentos/roteiros' && n < partes.length)
        return { rota, modulo: 'roteiros', topico: 'Gerar o dia a dia com IA' };
      return { rota, ...regra };
    }
  }
  return { rota: '/', modulo: 'visao_geral' };
}
