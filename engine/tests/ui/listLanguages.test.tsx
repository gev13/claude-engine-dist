// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { PgDialect } from 'drizzle-orm/pg-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isLocaleCode, languageTitle, listLanguages, localeParam, rowAddress } from '@/lib/admin/listLanguages';
import { parseLocales } from '@/lib/locales';
import { localeTieBreak, readLocaleFilter } from '@/server/api/listLocale';
import { pages } from '@/server/db/schema';

/* ═══════════════════════════════════════════════════════════════════════════
   3.46 — each row's language in the admin lists
   ───────────────────────────────────────────────────────────────────────────
   On a site with more than one language a translation is a row of its own,
   so the lists say which language each row is (a code badge, the name on
   hover), show the address a visitor uses (`/ru/about`) and filter by
   language. On a site with one language every list draws what it did.
   ═══════════════════════════════════════════════════════════════════════════ */

const store = vi.hoisted(() => ({ list: {} as Record<string, unknown>, keys: [] as (string | null)[] }));

vi.mock('swr', () => ({
  default: (key: string | null) => {
    store.keys.push(key);
    return { data: store.list, isLoading: false, mutate: vi.fn() };
  },
}));
vi.mock('@/lib/admin/client', () => ({ api: vi.fn(), fetcher: vi.fn(), ApiError: class ApiError extends Error {} }));
vi.mock('next/navigation', () => ({ usePathname: () => '/admin', useRouter: () => ({ push() {}, refresh() {} }) }));

const { PagesList } = await import('../../src/app/(system)/admin/(panel)/pages/PagesList');
const { PostsList } = await import('../../src/app/(system)/admin/(panel)/posts/PostsList');
const { ProjectsList } = await import('../../src/app/(system)/admin/(panel)/projects/ProjectsList');
const { JobsList } = await import('../../src/app/(system)/admin/(panel)/jobs/JobsList');
const { CategoriesManager } = await import('../../src/app/(system)/admin/(panel)/categories/CategoriesManager');
const { ProjectTermsScreen } = await import('../../src/app/(system)/admin/(panel)/projects/terms/ProjectTermsScreen');
const { ToastProvider } = await import('../../src/components/admin/useToast');

const three = listLanguages(parseLocales('en,ru,hy'));
const one = listLanguages(parseLocales('en'));

const page = (id: string, locale: string, path = '/') => ({
  id,
  slug: path === '/' ? 'home' : path.slice(1),
  path,
  locale,
  title: 'Northwind',
  navLabel: null,
  status: 'published',
  template: 'default',
  priorityTier: null,
  isSystem: false,
  blockCount: 10,
  updatedAt: '2026-12-19T09:00:00.000Z',
});

const homes = [page('a', 'en'), page('b', 'ru'), page('c', 'hy'), page('d', 'ru', '/about')];

function show(ui: React.ReactElement, items: unknown[]) {
  store.list = { items, total: items.length, page: 1, perPage: 20 };
  store.keys = [];
  return render(<ToastProvider>{ui}</ToastProvider>);
}

const lastKey = () => [...store.keys].reverse().find((k) => k && !k.includes('/terms')) ?? '';

afterEach(() => cleanup());

describe('the pure helpers', () => {
  it('give nothing on one language, so nothing is drawn', () => {
    expect(one).toBeNull();
    expect(three?.locales.map((l) => [l.code, l.label, l.name])).toEqual([
      ['en', 'EN', 'English'],
      ['ru', 'RU', 'Russian'],
      ['hy', 'HY', 'Armenian'],
    ]);
    expect(three?.defaultLocale).toBe('en');
  });
  it('write the address a visitor uses, by the router’s own rule', () => {
    expect(rowAddress('/', 'ru', three)).toBe('/ru');
    expect(rowAddress('/about', 'ru', three)).toBe('/ru/about');
    expect(rowAddress('/about', 'en', three)).toBe('/about');
    // One language: the stored path, whatever the row says.
    expect(rowAddress('/about', 'ru', one)).toBe('/about');
    expect(rowAddress('/about', undefined, three)).toBe('/about');
  });
  it('name a language in English, with its own name beside it', () => {
    expect(languageTitle('en')).toBe('English');
    expect(languageTitle('ru')).toBe('Russian (Русский)');
  });
  it('send a filter only for a language the site has', () => {
    expect(localeParam('all', three)).toBeNull();
    expect(localeParam('ru', three)).toBe('ru');
    expect(localeParam('de', three)).toBeNull();
    expect(localeParam('ru', one)).toBeNull();
    expect(isLocaleCode('pt-br')).toBe(true);
    expect(isLocaleCode("ru' or 1=1")).toBe(false);
  });
});

describe('the server side', () => {
  const dialect = new PgDialect();
  const url = (q: string) => new URL(`http://x/api/admin/pages${q}`);
  it('filters by a well-formed code, keeps every row for none or `all`, refuses the rest', () => {
    expect(readLocaleFilter(url(''), pages.locale)).toEqual({ ok: true, filter: null });
    expect(readLocaleFilter(url('?locale=all'), pages.locale)).toEqual({ ok: true, filter: null });
    const ru = readLocaleFilter(url('?locale=ru'), pages.locale);
    expect(ru.ok && ru.filter && dialect.sqlToQuery(ru.filter)).toMatchObject({ sql: '"pages"."locale" = $1', params: ['ru'] });
    expect(readLocaleFilter(url('?locale=%27x'), pages.locale)).toEqual({ ok: false });
  });
  it('breaks ties by the site’s language order, and adds nothing on one language', () => {
    expect(localeTieBreak(pages.locale, parseLocales('en'))).toEqual([]);
    const [order] = localeTieBreak(pages.locale, parseLocales('en,ru,hy'));
    expect(dialect.sqlToQuery(order!)).toMatchObject({
      sql: 'case "pages"."locale" when $1 then 0 when $2 then 1 when $3 then 2 else 3 end',
      params: ['en', 'ru', 'hy'],
    });
  });
});

describe('one language: the lists as they were', () => {
  it('pages: no Language column, no badge, no filter, the stored path', () => {
    const view = show(<PagesList languages={one} />, homes);
    expect(view.queryByText('Language')).toBeNull();
    expect(view.queryByLabelText('Filter by language')).toBeNull();
    expect(view.queryByText('RU')).toBeNull();
    expect(view.container.querySelectorAll('thead th')).toHaveLength(6);
    expect(view.getByText('/about')).toBeTruthy();
    expect(lastKey()).toBe('/api/admin/pages?page=1&perPage=20');
    // Without the prop at all, the same.
    const bare = show(<PagesList />, homes);
    expect(bare.container.querySelectorAll('thead th')).toHaveLength(6);
  });
  it('every other list: no column, no filter, the old address', () => {
    const post = { id: 'p', slug: 'x', locale: 'ru', title: 'Northwind', excerpt: '', kind: 'article', status: 'published', readingMinutes: 3, publishedAt: null, updatedAt: '2026-12-19T09:00:00.000Z', categoryName: null, publicPath: '/blog/x', authorFirst: null, authorLast: null };
    let view = show(<PostsList languages={one} />, [post]);
    expect(view.queryByLabelText('Filter by language')).toBeNull();
    expect(view.getByText('/blog/x · 3 min')).toBeTruthy();
    cleanup();
    const job = { id: 'j', slug: 'designer', locale: 'ru', title: 'Designer', department: '', location: '', contractType: '', status: 'published', isOpen: true, deletedAt: null, postedAt: null, deadline: null, publishedAt: null, updatedAt: '2026-12-19T09:00:00.000Z', applicationCount: 0 };
    view = show(<JobsList languages={one} />, [job]);
    expect(view.queryByText('Language')).toBeNull();
    expect(view.getByText('/careers/designer')).toBeTruthy();
    cleanup();
    view = show(<ProjectsList canDesign={false} languages={one} />, []);
    expect(view.queryByLabelText('Filter by language')).toBeNull();
  });
});

describe('three languages', () => {
  it('pages: a badge per row with the name on hover, the real address, translations together as sent', () => {
    const view = show(<PagesList languages={three} />, homes);
    const heads = [...view.container.querySelectorAll('thead th')].map((th) => th.textContent);
    expect(heads).toEqual(['Title', 'Path', 'Template', 'Language', 'Status', 'Updated', 'Actions']);
    const rows = [...view.container.querySelectorAll('tbody tr')];
    expect(rows.map((tr) => tr.querySelectorAll('td')[1]!.textContent)).toEqual(['/', '/ru', '/hy', '/ru/about']);
    const badges = rows.map((tr) => tr.querySelectorAll('td')[3]!.querySelector('span')!);
    expect(badges.map((b) => b.textContent)).toEqual(['EN', 'RU', 'HY', 'RU']);
    expect(badges[1]!.getAttribute('title')).toBe('Russian (Русский)');
    // The same badge as DEFAULT and PUBLISHED.
    expect(badges[0]!.className).toBe(rows[0]!.querySelectorAll('td')[2]!.querySelector('span')!.className);
  });
  it('pages: the filter lists the site’s languages and combines with search and status', () => {
    const view = show(<PagesList languages={three} />, homes);
    const filter = view.getByLabelText('Filter by language') as HTMLSelectElement;
    expect([...filter.options].map((o) => [o.value, o.textContent])).toEqual([
      ['all', 'All languages'],
      ['en', 'English'],
      ['ru', 'Russian'],
      ['hy', 'Armenian'],
    ]);
    fireEvent.change(view.getByLabelText('Filter by status'), { target: { value: 'published' } });
    fireEvent.change(filter, { target: { value: 'ru' } });
    expect(lastKey()).toBe('/api/admin/pages?page=1&perPage=20&status=published&locale=ru');
    fireEvent.change(filter, { target: { value: 'all' } });
    expect(lastKey()).toBe('/api/admin/pages?page=1&perPage=20&status=published');
  });
  it('posts, projects and jobs: the same column before Status, and the same filter', () => {
    const post = { id: 'p', slug: 'x', locale: 'ru', title: 'Northwind', excerpt: '', kind: 'article', status: 'published', readingMinutes: 3, publishedAt: null, updatedAt: '2026-12-19T09:00:00.000Z', categoryName: null, publicPath: '/blog/x', authorFirst: null, authorLast: null };
    let view = show(<PostsList languages={three} />, [post]);
    expect(view.getByText('/ru/blog/x · 3 min')).toBeTruthy();
    expect(view.getByTitle('Russian (Русский)').textContent).toBe('RU');
    fireEvent.change(view.getByLabelText('Filter by language'), { target: { value: 'hy' } });
    expect(lastKey()).toContain('locale=hy');
    cleanup();

    const project = { id: 'r', slug: 'atlas', locale: 'hy', title: 'Atlas', client: '', year: '', status: 'draft', featured: false, sortOrder: 0, publishedAt: null, updatedAt: '2026-12-19T09:00:00.000Z', coverUrl: null };
    view = show(<ProjectsList canDesign={false} languages={three} />, [project]);
    const heads = [...view.container.querySelectorAll('thead th')].map((th) => th.textContent);
    expect(heads.indexOf('Language')).toBe(heads.indexOf('Status') - 1);
    expect(view.getByTitle('Armenian (Հայերեն)').textContent).toBe('HY');
    fireEvent.change(view.getByLabelText('Filter by language'), { target: { value: 'ru' } });
    expect(lastKey()).toContain('locale=ru');
    cleanup();

    const job = { id: 'j', slug: 'designer', locale: 'ru', title: 'Designer', department: '', location: '', contractType: '', status: 'published', isOpen: true, deletedAt: null, postedAt: null, deadline: null, publishedAt: null, updatedAt: '2026-12-19T09:00:00.000Z', applicationCount: 0 };
    view = show(<JobsList languages={three} />, [job]);
    expect(view.getByText('/ru/careers/designer')).toBeTruthy();
    expect(view.getByTitle('Russian (Русский)')).toBeTruthy();
    expect(view.getByLabelText('Filter by language')).toBeTruthy();
  });
  it('categories and project terms: the badge, and a term’s real address', () => {
    const category = { id: 'c', slug: 'news', locale: 'ru', name: 'Новости', description: '', imageUrl: null, seo: {}, parentId: null, sortOrder: 0, isSystem: false, updatedAt: '2026-12-19T09:00:00.000Z', postCount: 0 };
    let view = show(<CategoriesManager languages={three} />, [category]);
    expect(view.getByTitle('Russian (Русский)').textContent).toBe('RU');
    cleanup();
    view = show(<CategoriesManager languages={one} />, [category]);
    expect(view.queryByText('RU')).toBeNull();
    cleanup();

    const term = { id: 't', taxonomy: 'category', slug: 'brand', locale: 'hy', name: 'Brand', description: '', sortOrder: 0, count: 1 };
    const bases = { category: '/projects/category', tag: '/projects/tag' };
    view = show(<ProjectTermsScreen canWrite={false} canDesign={false} bases={bases} languages={three} />, [term]);
    expect(view.getByText('/hy/projects/category/brand')).toBeTruthy();
    expect(view.getByTitle('Armenian (Հայերեն)')).toBeTruthy();
    cleanup();
    view = show(<ProjectTermsScreen canWrite={false} canDesign={false} bases={bases} languages={one} />, [term]);
    expect(view.getByText('/projects/category/brand')).toBeTruthy();
    expect(view.queryByText('Language')).toBeNull();
  });
});
