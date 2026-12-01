// Documentos de identificação de clientes e acompanhantes (passaporte, RG, CNH, CIN)
// e as regras de aviso de vencimento. Usado pela tela e pelo servidor.
import {
  addMonthsISODate,
  diffDaysISODate,
  extractISODate,
  formatISODateBR,
  todayISODateLocal
} from '$lib/date';

export const TIPOS_DOCUMENTO = ['passaporte', 'rg', 'cnh', 'cin'] as const;
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number];

export const TIPO_DOCUMENTO_LABEL: Record<TipoDocumento, string> = {
  passaporte: 'Passaporte',
  rg: 'RG',
  cnh: 'CNH',
  cin: 'CIN'
};

/** Quantos meses antes do vencimento o aviso aparece. */
export const AVISO_MESES: Record<TipoDocumento, number> = {
  passaporte: 3,
  rg: 1,
  cnh: 1,
  cin: 1
};

/** O RG não traz validade impressa: vale como vencimento 10 anos após a emissão. */
export const RG_VALIDADE_ANOS = 10;

export const DOCUMENTO_MAX_BYTES = 10 * 1024 * 1024;
export const DOCUMENTO_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export function isTipoDocumento(value: unknown): value is TipoDocumento {
  return TIPOS_DOCUMENTO.includes(value as TipoDocumento);
}

export type DocumentoDatas = {
  tipo: TipoDocumento | string;
  data_emissao?: string | null;
  data_validade?: string | null;
};

/** Data em que o documento vence (para RG, 10 anos após a emissão). */
export function validadeEfetiva(doc: DocumentoDatas): string | null {
  if (doc.tipo === 'rg') {
    const emissao = extractISODate(doc.data_emissao);
    return emissao ? addMonthsISODate(emissao, RG_VALIDADE_ANOS * 12) || null : null;
  }
  return extractISODate(doc.data_validade) || null;
}

export type StatusDocumento = 'vencido' | 'a_vencer' | 'valido' | 'sem_data';

export type SituacaoDocumento = {
  status: StatusDocumento;
  /** Data de vencimento considerada. */
  validade: string | null;
  /** A partir de quando o aviso aparece. */
  avisoDesde: string | null;
  /** Dias até o vencimento (negativo quando já venceu). */
  dias: number | null;
};

export function situacaoDocumento(
  doc: DocumentoDatas,
  hoje: string = todayISODateLocal()
): SituacaoDocumento {
  const validade = validadeEfetiva(doc);
  if (!validade) return { status: 'sem_data', validade: null, avisoDesde: null, dias: null };
  const meses = isTipoDocumento(doc.tipo) ? AVISO_MESES[doc.tipo] : 1;
  const avisoDesde = addMonthsISODate(validade, -meses);
  const dias = diffDaysISODate(hoje, validade) ?? 0;
  if (dias < 0) return { status: 'vencido', validade, avisoDesde, dias };
  if (hoje >= avisoDesde) return { status: 'a_vencer', validade, avisoDesde, dias };
  return { status: 'valido', validade, avisoDesde, dias };
}

function emDias(dias: number) {
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  return `em ${dias} dias`;
}

/** Frase curta para o aviso, ex.: "Passaporte vence em 10/03/2027 (em 45 dias)". */
export function descreverSituacao(doc: DocumentoDatas, situacao = situacaoDocumento(doc)) {
  const nome = isTipoDocumento(doc.tipo) ? TIPO_DOCUMENTO_LABEL[doc.tipo] : 'Documento';
  if (!situacao.validade || situacao.dias === null) return '';
  const data = formatISODateBR(situacao.validade);
  const verbo = doc.tipo === 'rg' ? 'completa 10 anos de emissão' : 'vence';
  if (situacao.status === 'vencido') {
    const desde = Math.abs(situacao.dias);
    return doc.tipo === 'rg'
      ? `${nome} completou 10 anos de emissão em ${data} (há ${desde} dia${desde === 1 ? '' : 's'})`
      : `${nome} venceu em ${data} (há ${desde} dia${desde === 1 ? '' : 's'})`;
  }
  return `${nome} ${verbo} em ${data} (${emDias(situacao.dias)})`;
}
