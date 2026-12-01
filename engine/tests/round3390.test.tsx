import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PostCollection } from '@/components/blocks/dynamic';
import { blockSchemas } from '@/lib/blocks';
import { blogSchema } from '@/lib/blog';
import { blogCss } from '@/lib/blogCss';

/* 3.39.0 — post-card titles without the underline under the pointer (the
   blog's default for every list, a list's own over it), and fields the
   browser fills in keeping their own colours, and whole words. */

const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
const post = { id: 'p', slug: 'one', title: 'One', kind: 'article', excerpt: null, coverUrl: null, publishedAt: new Date('2026-01-02T00:00:00Z'), locale: 'en', categoryName: null, categorySlug: null, readingMinutes: 3 };
const list = (card: Record<string, unknown>) =>
  renderToStaticMarkup(<PostCollection posts={[post] as never} variant="list" permalinks={{} as never} card={card} />);

describe('a post card title’s underline', () => {
  it('adds nothing unset', () => {
    const html = list({});
    expect(html).not.toMatch(/title-line/);
    expect(blogCss(blogSchema.parse({}))).toBe('');
    expect(blogCss(blogSchema.parse({ card: { titleLines: 2 } }))).not.toContain('text-decoration');
  });
  it('leaves it off on a list that says so, or keeps it over the site’s default', () => {
    expect(list({ titleUnderline: false })).toContain('no-title-line');
    expect(list({ titleUnderline: true })).toContain('has-title-line');
    expect(read('src/styles/library-details.css')).toContain('.he-plst.no-title-line .he-plst__title, .he-news.no-title-line .he-news__title { text-decoration: none; }');
  });
  it('the blog’s own setting is the default for every post list', () => {
    expect(blogCss(blogSchema.parse({ card: { titleUnderline: false } }))).toBe(
      '@layer he-details{.he-plst:not(.has-title-line) .he-plst__title,.he-news:not(.has-title-line) .he-news__title{text-decoration:none}}',
    );
    expect(blogCss(blogSchema.parse({ card: { titleUnderline: true } }))).toBe('');
  });
  it('the post list block takes it', () => {
    expect(blockSchemas.postList.parse({ card: { titleUnderline: false } }).card?.titleUnderline).toBe(false);
    expect(blockSchemas.postList.safeParse({ card: { titleUnderline: 'none' } }).success).toBe(false);
  });
});

describe('fields the browser fills in', () => {
  it('keep their own background and text colour, a long delay and not a duration', () => {
    const css = read('src/styles/library-form-details.css');
    expect(css).toContain(':is(input, textarea, select):is(:autofill, :-webkit-autofill) {');
    expect(css).toContain('transition: background-color 0s 600000s, color 0s 600000s,');
  });
});

describe('whole words', async () => {
  const { themeToCss } = await import('@/lib/theme-css');
  const { themeSchema } = await import('@/lib/theme');
  const { WHOLE_WORD_TARGETS } = await import('@/lib/wholeWords');
  const theme = (value: unknown) => themeToCss(themeSchema.parse(value));
  it('writes nothing unset', () => {
    expect(theme({})).not.toContain('overflow-wrap:normal');
    expect(theme({ localeTypography: { ru: { headingScaleMobile: 0.8 } } })).not.toContain('overflow-wrap:normal');
    expect(read('src/app/(site)/[locale]/layout.tsx')).toContain("(theme.wholeWords === true || theme.localeTypography?.[locale]?.wholeWords === true) && <WholeWords />");
  });
  it('keeps words whole in one language, and the footer’s columns as wide as their longest word', () => {
    const out = theme({ localeTypography: { ru: { wholeWords: true } } });
    expect(out).toContain(`:root:lang(ru) ${WHOLE_WORD_TARGETS}{overflow-wrap:normal!important;word-break:normal!important;hyphens:manual!important}`);
    expect(out).toContain('@media (max-width:768px){:root:lang(ru) .he-ftr.is-links-row .he-ftr__grid{grid-template-columns:repeat(var(--he-footer-cols),minmax(min-content,1fr))}');
    expect(out).toContain(':root:lang(ru) .he-ftr.is-links-row .he-ftr__grid.he-ww-wrap{display:flex;flex-wrap:wrap}');
  });
  it('in every language once, whatever the languages say', () => {
    const out = theme({ wholeWords: true, localeTypography: { ru: { wholeWords: true } } });
    expect(out).toContain(`:root ${WHOLE_WORD_TARGETS}{overflow-wrap:normal!important`);
    expect(out).not.toContain(':root:lang(ru) :is(h1');
    expect(themeSchema.safeParse({ wholeWords: 'yes' }).success).toBe(false);
  });
});

describe('a modal holds the page without changing its width', () => {
  it('pads the locked page by the scrollbar it takes away and lets the body’s own overflow go', () => {
    const css = read('src/styles/library-showcase.css');
    expect(css).toContain('html:has(.he-vdialog[open], .he-lightbox[open]) { overflow: hidden; padding-inline-end: var(--he-sbw, 0px); }');
    expect(css).toContain('html:has(.he-vdialog[open], .he-lightbox[open]) body { overflow: visible; }');
    const showcase = read('src/components/blocks/library/showcase.tsx');
    expect(showcase.match(/keepPageWidth\(\);\n\s*dialogRef\.current\?\.showModal\(\);/g)).toHaveLength(2);
    expect(read('src/components/site/Header.tsx')).toContain('const bar = scrollbarWidth();');
  });
  it('a pinned row moves the page only for focus inside it', () => {
    expect(read('src/components/blocks/library/ScrollPin.tsx')).toContain('if (!track.contains(document.activeElement)) return;');
  });
});

describe('team members per row on phones', async () => {
  const { TeamBlock } = await import('@/components/blocks/library/elements');
  const team = (props: Record<string, unknown>) =>
    renderToStaticMarkup(<TeamBlock {...blockSchemas.team.parse({ members: [{ name: 'A' }, { name: 'B' }], ...props })} />);
  it('two as before, unset', () => {
    expect(team({})).not.toContain('is-cols-m-1');
    expect(team({ variant: 'portrait' })).not.toContain('is-cols-m-1');
  });
  it('one to a row, every layout', () => {
    expect(team({ columnsMobile: 1 })).toContain('is-cols-m-1');
    expect(team({ variant: 'portrait', columnsMobile: 1 })).toContain('is-cols-m-1');
    expect(read('src/styles/library-details.css')).toContain('.he-team__grid.is-cols-m-1 { grid-template-columns: minmax(0, 1fr); }');
    expect(blockSchemas.team.safeParse({ members: [], columnsMobile: 3 }).success).toBe(false);
  });
});
