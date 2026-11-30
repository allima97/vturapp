import {
  formatCurrency as formatCurrencyValue,
  formatDate as formatDateValue
} from '$lib/utils/formatters';

export function formatDate(dateString: string | null | undefined): string {
  return formatDateValue(dateString);
}

export function formatCurrency(value: number | string | null | undefined): string {
  return formatCurrencyValue(Number(value || 0));
}
