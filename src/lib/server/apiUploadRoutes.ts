// Rotas autenticadas da API que recebem arquivo (multipart/form-data) em vez de JSON.
// O hooks.server.ts recusa com 415 qualquer outro POST/PATCH/PUT que não seja JSON;
// rota nova de upload precisa entrar aqui.

const PREFIXOS = [
  '/api/v1/voucher-assets',
  '/api/v1/pagamentos/upload',
  '/api/v1/admin/crm/tema-arte'
];

// Rotas com ID no meio do caminho (não dá para casar só pelo prefixo).
const PADROES = [
  // documentos do cliente/acompanhante: POST /:id/documentos e PATCH /:id/documentos/:documentoId
  /^\/api\/v1\/clientes\/[^/]+\/documentos(?:\/[^/]+)?\/?$/
];

function casaPrefixo(pathname: string, prefixo: string) {
  return pathname === prefixo || pathname.startsWith(`${prefixo}/`);
}

export function isAuthenticatedUploadApi(pathname: string) {
  return (
    PREFIXOS.some((prefixo) => casaPrefixo(pathname, prefixo)) ||
    PADROES.some((padrao) => padrao.test(pathname))
  );
}
