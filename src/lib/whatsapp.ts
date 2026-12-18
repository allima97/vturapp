/**
 * Número no formato internacional que o WhatsApp exige (só dígitos, com o código do país).
 * Sem o país, o app do celular "adivinha" e chega a outro número (o WhatsApp Web completava
 * sozinho, por isso no desktop funcionava). Regras:
 * - "+…" ou "00…": já é internacional, mantém;
 * - Brasil: DDD + número (10 ou 11 dígitos, mesmo com DDD 55) ganha o 55 na frente;
 *   12 ou 13 dígitos começando com 55 já está completo;
 * - zero de discagem nacional ("011…") é removido.
 */
export function normalizarTelefoneWhatsApp(
  numero?: string | null,
  codigoPais?: string | null
): string | null {
  const bruto = String(numero || '').trim();
  if (!bruto) return null;
  let digits = bruto.replace(/\D/g, '');
  if (!digits) return null;
  if (bruto.startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2) || null;
  digits = digits.replace(/^0+/, '');
  if (!digits) return null;
  const pais = String(codigoPais || '55').replace(/\D/g, '') || '55';
  if (pais === '55') {
    if (digits.length === 10 || digits.length === 11) return `55${digits}`;
    return digits;
  }
  return digits.startsWith(pais) ? digits : `${pais}${digits}`;
}

export function construirLinkWhatsApp(numero?: string | null, codigoPais?: string | null) {
  const fullNumber = normalizarTelefoneWhatsApp(numero, codigoPais);
  if (!fullNumber) return null;
  return `https://wa.me/${fullNumber}`;
}

export function getPrimeiroNome(nomeCompleto?: string | null) {
  if (!nomeCompleto) return '';
  return nomeCompleto.trim().split(/\s+/)[0] || '';
}

export function getSaudacaoPorHora(date = new Date()) {
  const hora = date.getHours();
  if (hora >= 5 && hora < 12) return 'Bom dia';
  if (hora >= 12 && hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function construirLinkWhatsAppComTexto(
  numero?: string | null,
  texto?: string | null,
  codigoPais?: string | null
) {
  const base = construirLinkWhatsApp(numero, codigoPais);
  if (!base) return null;
  if (!texto) return base;
  return `${base}?text=${encodeURIComponent(texto)}`;
}

export function montarMensagemAniversario(nomeCompleto?: string | null, assinatura = 'André Lima') {
  const primeiroNome = getPrimeiroNome(nomeCompleto) || 'Cliente';
  return `${primeiroNome}, feliz aniversário!

Que seu novo ano seja cheio de viagens,
conquistas e momentos inesquecíveis.

Aproveite cada instante!

Com carinho,
${assinatura}`;
}

export function construirUrlCartaoAniversario(
  nomeCompleto?: string | null,
  assinatura = 'André Lima',
  origin?: string | null
) {
  const primeiroNome = getPrimeiroNome(nomeCompleto) || 'Cliente';
  const baseOrigin =
    (origin || '').trim() || (typeof window !== 'undefined' ? window.location.origin : '');
  if (!baseOrigin) return '';
  const params = new URLSearchParams({
    nome: primeiroNome,
    theme_name: 'birthday-elegant',
    width: '1080',
    height: '1080',
    titulo: 'Feliz Aniversário!',
    corpo:
      'Que seu novo ano seja cheio de viagens, conquistas e momentos inesquecíveis.\nAproveite cada instante!',
    assinatura,
    v: String(Date.now())
  });
  return `${baseOrigin}/api/v1/cards/render.svg?${params.toString()}`;
}

export function montarMensagemFollowUp(nomeCompleto?: string | null, assinatura = 'André Lima') {
  const saudacao = getSaudacaoPorHora();
  const primeiroNome = getPrimeiroNome(nomeCompleto) || 'cliente';
  return `${saudacao} Sr./Sra. ${primeiroNome}, tudo bem?

Estou passando para saber como foi sua viagem.
Espero que tenha corrido tudo bem!

Quando tiver um tempinho, ficarei muito grato
se puder me enviar um feedback sobre sua experiência.

Muito obrigado!

${assinatura}`;
}
