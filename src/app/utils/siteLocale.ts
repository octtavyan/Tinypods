import { RO_DICT } from '../content/copy.ro';
import dictionary from '../content/site-locales.json';
export const SITE_LOCALES = ['en','ro','sk','cs','pl'] as const;
export type SiteLocale = typeof SITE_LOCALES[number];
export function parseLocale(v: unknown): SiteLocale | undefined {
  return v === 'cz' ? 'cs' : SITE_LOCALES.includes(v as SiteLocale) ? v as SiteLocale : undefined;
}
export function localize(locale: SiteLocale, english: string, romanian?: string): string {
  if (locale === 'ro') return romanian ?? RO_DICT[english] ?? english;
  if (locale === 'en') return english;
  return (dictionary as Record<string, Partial<Record<SiteLocale,string>>>)[english]?.[locale] ?? english;
}
export function getSiteLocale(): SiteLocale {
  try { return parseLocale(new URLSearchParams(location.search).get('lang')) ?? parseLocale(localStorage.getItem('language')) ?? 'en'; }
  catch { return 'en'; }
}

