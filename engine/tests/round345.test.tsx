/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageSwitcher } from '@/components/site/LanguageSwitcher';
import { chromeSchema, resolveChrome } from '@/lib/chrome';
import { chromeCss } from '@/lib/chromeCss';

/* 3.45 — the language menu drawn as a pill that grows down into a panel of
   the other codes, and a look of the header bar's own, so the open menu and
   the footer can keep the row. Nothing changes until an option is set. */

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push() {} }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const library = readFileSync(join(__dirname, '../src/styles/library.css'), 'utf8');
const locales = ['en', 'ru', 'hy'];
const look = (languages: Record<string, unknown>) => resolveChrome(chromeSchema.parse({ languages })).languages;
const draw = (languages: Record<string, unknown>, current = 'en') =>
  renderToStaticMarkup(<LanguageSwitcher locales={locales} current={current} defaultLocale="en" look={look(languages)} />);
const css = (languages: Record<string, unknown>) => chromeCss(chromeSchema.parse({ languages }));
const pill = { background: '#ffffff', padding: '8px 12px', radius: '20px', gap: '12px', shadow: '0 6px 10px rgba(0,0,0,0.06)', codeColor: '#336699', line: '1.25', chevronWidth: 8, chevronHeight: 4, chevronStroke: 1.5, chevronColor: 'rgba(0,0,0,0.3)', chevronBalance: true, itemColor: 'rgba(0,0,0,0.6)', itemLine: '1.12', itemGap: '12px', listGap: '12px', listEnd: '8px' };
const labels = { en: 'EN', ru: 'РУ', hy: 'ՀՅ' };

describe('unset, nothing changes', () => {
  it('resolves no new keys, so the switcher is given what it was', () => {
    const before = look({ look: 'inline', labels, order: ['ru', 'hy', 'en'] });
    expect(before).not.toHaveProperty('headerLook');
    expect(before).not.toHaveProperty('menuStyle');
    expect(before).not.toHaveProperty('pill');
    // The pill's details alone, with no style chosen, are not passed on.
    expect(look({ pill })).not.toHaveProperty('pill');
  });
  it('draws the same menu and row, and writes the same CSS', () => {
    expect(draw({ pill })).toBe(draw({}));
    expect(draw({})).toContain('class="he-lang he-keep"');
    expect(draw({ look: 'inline', labels, pill })).toBe(draw({ look: 'inline', labels }));
    const faces = { ru: 'notoSerif' };
    expect(css({ color: '#123456', faces, pill })).toBe(css({ color: '#123456', faces }));
    expect(css({ faces })).not.toContain('he-lang__code');
    expect(css({})).toBe('');
  });
  it('keeps the header bar on `look` unless its own look is set', () => {
    const header = readFileSync(join(__dirname, '../src/components/site/Header.tsx'), 'utf8');
    expect(header).toContain("look={chrome.languages?.headerLook ? { ...chrome.languages, look: chrome.languages.headerLook } : chrome.languages}");
  });
});

describe('the options', () => {
  it('takes the pill’s values and refuses what is not one', () => {
    expect(chromeSchema.safeParse({ languages: { headerLook: 'menu', menuStyle: 'pill', pill } }).success).toBe(true);
    expect(chromeSchema.safeParse({ languages: { pill: { shadow: 'none' } } }).success).toBe(true);
    expect(chromeSchema.safeParse({ languages: { menuStyle: 'dropdown' } }).success).toBe(false);
    expect(chromeSchema.safeParse({ languages: { headerLook: 'list' } }).success).toBe(false);
    expect(chromeSchema.safeParse({ languages: { pill: { background: 'red;}' } } }).success).toBe(false);
    expect(chromeSchema.safeParse({ languages: { pill: { padding: '8px 12px 1px 2px 3px' } } }).success).toBe(false);
    expect(chromeSchema.safeParse({ languages: { pill: { chevronWidth: 8.5 } } }).success).toBe(false);
    expect(chromeSchema.safeParse({ languages: { pill: { chevronStroke: 9 } } }).success).toBe(false);
  });
});

describe('the pill', () => {
  const html = draw({ look: 'menu', menuStyle: 'pill', labels, order: ['ru', 'hy', 'en'], pill });

  it('shows the current code by its label in its own language, a balancing space and the chevron', () => {
    expect(html).toContain('class="he-lang he-lang--pill he-keep"');
    expect(html).toMatch(/<button[^>]*class="he-lang__button"[^>]*aria-expanded="false"[^>]*aria-label="Language: English"/);
    expect(html).toContain('<span class="he-lang__code" lang="en" aria-hidden="true">EN</span>');
    expect(html).toContain('<span class="he-lang__balance" aria-hidden="true"></span>');
    expect(html).toContain('width="8" height="4" viewBox="0 0 8 4"');
    expect(html).toContain('d="M0 0L4 4L8 0"');
    expect(html).toContain('stroke-width="1.5"');
    // Drawn twice: hidden in the flow to hold the pill's place, and in the panel.
    expect(html.match(/he-lang__code/g)).toHaveLength(2);
    expect(html.indexOf('he-lang__ghost')).toBeLessThan(html.indexOf('he-lang__panel'));
    expect(html).not.toContain('he-lang__list');
  });
  it('leaves the balancing space out unless asked, and draws the chevron as before when unsized', () => {
    const plain = draw({ menuStyle: 'pill' });
    expect(plain).not.toContain('he-lang__balance');
    expect(plain).toContain('width="10" height="6" viewBox="0 0 10 6"');
  });
  it('is the row still where the look is the row', () => {
    expect(draw({ look: 'inline', menuStyle: 'pill', pill })).not.toContain('he-lang--pill');
  });
  it('writes its values as custom properties, and each face for the code too', () => {
    const out = css({ menuStyle: 'pill', pill, faces: { ru: 'notoSerif' } });
    expect(out).toContain(':root .he-lang__code:lang(ru){font-family:');
    expect(out).toContain(
      '.he-lang--pill{--he-lp-bg:#ffffff;--he-lp-pad:8px 12px;--he-lp-padb:8px;--he-lp-radius:20px;--he-lp-shadow:0 6px 10px rgba(0,0,0,0.06);--he-lp-gap:12px;--he-lp-code:#336699;--he-lp-line:1.25;--he-lp-cw:8px;--he-lp-chev:rgba(0,0,0,0.3);--he-lp-item:rgba(0,0,0,0.6);--he-lp-iline:1.12;--he-lp-igap:12px;--he-lp-lgap:12px;--he-lp-end:8px}',
    );
  });
  it('takes the padding under the code from four sizes, the row’s colour for the items, and no shadow', () => {
    const out = css({ menuStyle: 'pill', color: '#445566', pill: { padding: '4px 10px 6px 10px', shadow: 'none' } });
    expect(out).toContain('--he-lp-padb:6px');
    expect(out).toContain('--he-lp-shadow:none');
    expect(out).toContain('--he-lp-item:#445566');
    expect(css({ menuStyle: 'pill' })).toBe('');
  });
  it('is laid over the page, keeps still for reduced motion, and reads every value from the theme', () => {
    expect(library).toMatch(/\.he-lang__panel \{\s*position: absolute;\s*top: 0;\s*left: 0;\s*right: 0;/);
    expect(library).toContain('.he-lang__ghost { visibility: hidden; }');
    expect(library).toContain('@media (prefers-reduced-motion: reduce) { .he-lang--pill .he-lang__list { animation: none; } }');
    for (const name of ['bg', 'pad', 'padb', 'radius', 'shadow', 'gap', 'code', 'line', 'cw', 'chev', 'item', 'iline', 'igap', 'lgap', 'end']) expect(library).toContain(`var(--he-lp-${name},`);
  });
});

describe('opening and closing', () => {
  let host: HTMLDivElement | null = null;
  afterEach(() => host?.remove());

  const mount = async (languages: Record<string, unknown>) => {
    host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<LanguageSwitcher locales={locales} current="ru" defaultLocale="en" look={look(languages)} />));
    return root;
  };

  it('lists the other languages only, in order, and hands focus back on Escape', async () => {
    const root = await mount({ menuStyle: 'pill', labels, order: ['ru', 'hy', 'en'] });
    const button = host!.querySelector<HTMLButtonElement>('.he-lang__button')!;
    await act(async () => button.click());
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(host!.querySelector('.he-lang--pill')!.classList.contains('is-open')).toBe(true);
    const items = [...host!.querySelectorAll<HTMLAnchorElement>('.he-lang__item')];
    expect(items.map((a) => a.textContent)).toEqual(['ՀՅ', 'EN']);
    expect(items.map((a) => a.getAttribute('lang'))).toEqual(['hy', 'en']);
    expect(items[1]!.getAttribute('href')).toBe('/');
    // The list follows the button, so Tab reaches it next.
    expect(button.compareDocumentPosition(items[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    items[0]!.focus();
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(host!.querySelector('.he-lang__list')).toBeNull();
    expect(document.activeElement).toBe(button);
    await act(async () => root.unmount());
  });
  it('closes on a click outside', async () => {
    const root = await mount({ menuStyle: 'pill' });
    await act(async () => host!.querySelector<HTMLButtonElement>('.he-lang__button')!.click());
    expect(host!.querySelector('.he-lang__list')).not.toBeNull();
    await act(async () => document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
    expect(host!.querySelector('.he-lang__list')).toBeNull();
    await act(async () => root.unmount());
  });
});

describe('the header bar’s own look', () => {
  let host: HTMLDivElement | null = null;
  afterEach(() => host?.remove());

  it('puts the pill in the bar while the open menu keeps the row', async () => {
    const { Header } = await import('@/components/site/Header');
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    window.scrollTo = (() => {}) as never;
    host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const chrome = resolveChrome(chromeSchema.parse({ languages: { look: 'inline', headerLook: 'menu', menuStyle: 'pill', inMenu: true, labels } }));
    const cta = { label: 'Contact', href: '/contact' };
    await act(async () =>
      root.render(
        <Header siteName="Site" chrome={chrome} nav={[]} cta={cta} secondaryCta={null} primaryServices={[]} secondaryServices={[]} contact={{ social: [] }} locales={locales} locale="en" defaultLocale="en" />,
      ),
    );
    expect(host.querySelector('.he-hdr__actions > .he-lang--pill')).not.toBeNull();
    expect(host.querySelector('.he-hdr__actions > .he-langs')).toBeNull();
    await act(async () => (host!.querySelector('.he-hdr__toggle') as HTMLButtonElement).click());
    const menu = host.querySelector('.he-menu__langs');
    expect(menu?.classList.contains('he-langs')).toBe(true);
    expect(host.querySelectorAll('.he-lang--pill')).toHaveLength(1);
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  });
});
