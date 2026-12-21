import { eq, sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { isLocaleCode } from '@/lib/admin/listLanguages';
import { localeConfig, type LocaleConfig } from '@/lib/locales';

/* 3.46 — the language filter and the tie-break the admin lists share.
   `?locale=ru` keeps one language's rows; absent, empty or `all` keeps every
   row, as before. Anything else is refused, like an unknown status. */

export function readLocaleFilter(url: URL, column: AnyColumn): { ok: true; filter: SQL | null } | { ok: false } {
  const value = (url.searchParams.get('locale') ?? '').trim().toLowerCase();
  if (!value || value === 'all') return { ok: true, filter: null };
  if (!isLocaleCode(value)) return { ok: false };
  return { ok: true, filter: eq(column, value) };
}

/**
 * Ties on a list's own sort broken by the site's language order, so the
 * translations of one page sit together (EN, RU, HY of `/`). Appended after
 * the list's sort, never in place of it, and nothing at all on a site with
 * one language, whose query stays as it was. A language no longer configured
 * goes last.
 */
export function localeTieBreak(column: AnyColumn, config: Pick<LocaleConfig, 'locales' | 'multilingual'> = localeConfig()): SQL[] {
  if (!config.multilingual) return [];
  const cases = config.locales.map((code, i) => sql`when ${code} then ${sql.raw(String(i))}`);
  return [sql`case ${column} ${sql.join(cases, sql` `)} else ${sql.raw(String(config.locales.length))} end`];
}
