import { languageInfo, localePath, type LocaleConfig } from '@/lib/locales';

/* ═══════════════════════════════════════════════════════════════════════════
   3.46 — each row's language in the admin lists
   ───────────────────────────────────────────────────────────────────────────
   On a site with more than one language every translation is a row of its
   own, so the home page in three languages is three rows that read the same.
   The lists say which is which with a code badge (EN, RU), show the address a
   visitor actually uses (`/ru/about`, by `localePath`, the rule the router
   uses), and offer a language filter.

   A site with one language is given `null` and every list draws exactly what
   it drew before: no badge, no column, no filter, the stored address.

   Pure and import-light: the list screens are client components, so the
   server page reads the configuration and hands this shape down as a prop.
   ═══════════════════════════════════════════════════════════════════════════ */

export type ListLanguage = {
  code: string;
  /** What the badge says: the code in capitals. */
  label: string;
  /** For the tooltip and the filter: the English name, the admin's language. */
  name: string;
};

export type ListLanguages = {
  /** In the site's order; the first is the main language. */
  locales: ListLanguage[];
  defaultLocale: string;
};

export function listLanguage(code: string): ListLanguage {
  const info = languageInfo(code);
  return { code, label: code.toUpperCase(), name: info.english };
}

/** The badge's tooltip: "Russian (Русский)", or just "English" where the two agree. */
export function languageTitle(code: string): string {
  const info = languageInfo(code);
  return info.name && info.name !== info.english ? `${info.english} (${info.name})` : info.english;
}

/** What the admin lists need to know, or `null` on a one-language site. */
export function listLanguages(config: Pick<LocaleConfig, 'locales' | 'defaultLocale' | 'multilingual'>): ListLanguages | null {
  if (!config.multilingual) return null;
  return { locales: config.locales.map(listLanguage), defaultLocale: config.defaultLocale };
}

/**
 * The address a visitor uses for a row's stored path: `/ru/about` for a
 * Russian page stored as `/about`. Unchanged on a one-language site, and for
 * the main language, which is served without a prefix.
 */
export function rowAddress(path: string, locale: string | undefined, languages: ListLanguages | null): string {
  if (!languages || !locale) return path;
  return localePath(locale, path, { locales: languages.locales.map((l) => l.code), defaultLocale: languages.defaultLocale, multilingual: true });
}

/** The value a list sends as `?locale=`, or nothing for "All languages" and on one language. */
export function localeParam(value: string, languages: ListLanguages | null): string | null {
  if (!languages || value === 'all' || !value) return null;
  return languages.locales.some((l) => l.code === value) ? value : null;
}

/** A locale code as the list routes accept it: the same shape `ENGINE_LOCALES` allows. */
export function isLocaleCode(value: string): boolean {
  return /^[a-z]{2,3}(-[a-z]{2,4})?$/.test(value);
}
