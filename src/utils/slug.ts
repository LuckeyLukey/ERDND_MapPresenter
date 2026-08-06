export function toSlug(value: string): string {
  return value.normalize('NFKD').replaceAll('ß', 'ss').replace(/[\u0300-\u036f]/gu, '').toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-+|-+$/gu, '');
}
