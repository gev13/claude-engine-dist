import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CardGridVariant } from '@/components/blocks/library/content';
import { blockSchemas } from '@/lib/blocks';
import { pointsTiles, proseList, tileVars } from '@/lib/listLook';

/* 3.44 — list items drawn as tiles: a card's bullet points over its picture,
   and a Text block's bullet list as tiles or ruled rows (with a look of its
   own on phones), its items' type and the space above it. Nothing changes
   until an option is set. */

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push() {} }) }));
vi.mock('@/components/site/Messages', () => ({ useMessages: () => (k: string) => k }));
const { ProseBlock } = await import('@/components/blocks/index');

const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
const details = read('src/styles/library-details.css');
const grid = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(<CardGridVariant {...blockSchemas.cardGrid.parse({ variant: 'overlay', cards: [{ title: 'One', imageUrl: '/media/a.png', points: ['First point', 'Second'] }], ...props })} />);
const html = '<p>Northwind keeps every batch to one standard.</p><ul><li>First</li><li>Second</li></ul>';
const prose = (props: Record<string, unknown> = {}) => renderToStaticMarkup(<ProseBlock {...blockSchemas.prose.parse({ html, ...props })} />);
const leaf = { style: 'leaf', size: 12, corners: ['tr', 'bl'] };

describe('a card’s bullet points as tiles', () => {
  it('writes nothing unset, nor on a grid that is not pictures with text over them', () => {
    const plain = grid();
    expect(plain).not.toMatch(/is-points-(tiles|fit)|--he-ocard-pt/);
    expect(grid({ pointsTile: { background: '#ffffff' } })).toBe(plain);
    expect(pointsTiles({ variant: 'cards', pointsLook: 'tiles', pointsTile: { background: '#ffffff' } })).toEqual({ style: {} });
    expect(grid({ pointsLook: 'bullets' })).toBe(plain);
  });

  it('marks the grid and writes the tile’s colour, padding and leaf corners', () => {
    const out = grid({ pointsLook: 'tiles', pointsTile: { background: 'rgba(0,0,0,0.06)', padding: '8px 14px', corners: leaf }, pointsColumns: 2, pointsGap: '4px' });
    expect(out).toContain('is-points-tiles');
    expect(out).toContain('--he-ocard-pt-bg:rgba(0,0,0,0.06)');
    expect(out).toContain('--he-ocard-pt-pad:8px 14px');
    expect(out).toContain('--he-ocard-pt-radius:0px 12px 0px 12px');
    expect(out).toContain('--he-ocard-pt-clip:none');
    expect(out).toContain('--he-ocard-pcols:2');
    expect(out).toContain('<ul class="he-ocard__points"><li>First point</li><li>Second</li></ul>');
  });

  it('cuts corners with a clip, and gives phones corners of their own', () => {
    const cut = tileVars('x', { corners: { style: 'cut', size: 6 } });
    expect(cut['--he-x-clip']).toMatch(/^polygon\(/);
    expect(cut['--he-x-radius']).toBe('0px');
    const phone = tileVars('x', { corners: { ...leaf, sizeMobile: 8 } } as never);
    expect(phone['--he-x-radius-m']).toBe('0px 8px 0px 8px');
  });

  it('checks every value', () => {
    for (const bad of [{ background: 'red;}' }, { padding: '1px 2px 3px' }, { padding: 'url(x)' }, { corners: { style: 'leaf', size: 999 } }])
      expect(blockSchemas.cardGrid.safeParse({ variant: 'overlay', pointsLook: 'tiles', pointsTile: bad, cards: [] }).success, JSON.stringify(bad)).toBe(false);
    expect(blockSchemas.cardGrid.safeParse({ variant: 'overlay', pointsLook: 'boxes', cards: [] }).success).toBe(false);
  });

  it('columns that fill the box, a long point’s column growing to it, only where they fit', () => {
    const out = grid({ pointsColumnWidth: 'fit' });
    expect(out).toContain('is-points-fit');
    // Equal columns from the server; the browser check (PointsFit, its hidden anchor) turns the growing ones on.
    expect(out).toContain('<span hidden=""></span></div></section>');
    expect(grid({ pointsColumnWidth: 'auto' })).not.toMatch(/is-points-fit|<span hidden/);
    expect(grid()).not.toContain('<span hidden');
    expect(details).toContain('.he-fgrid.is-points-fit .he-ocard__points.is-fit { grid-template-columns: repeat(var(--he-ocard-pcols, 1), minmax(max-content, 1fr)); }');
    const fit = read('src/components/blocks/library/PointsFit.tsx');
    expect(fit).toContain("list.classList.add('is-fit');");
    expect(fit).toContain("if (list.scrollWidth > list.clientWidth + 0.5) list.classList.remove('is-fit');");
  });

  it('draws the tile with no marker or indent, the row equally tall and the words centred', () => {
    expect(details).toContain('.he-fgrid.is-points-tiles .he-ocard__points { list-style: none; padding: 0; }');
    expect(details).toMatch(/\.he-fgrid\.is-points-tiles \.he-ocard__points > li \{ display: flex; align-items: center;[^}]*background: var\(--he-ocard-pt-bg/);
  });
});

describe('a Text block’s bullet list as tiles or ruled rows', () => {
  it('writes nothing unset; a tile or rule alone, with no look, writes nothing either', () => {
    const plain = prose();
    expect(plain).not.toMatch(/he-ll-|--he-ll/);
    expect(prose({ listTile: { background: '#ffffff' }, listRule: { color: '#000000' } })).toBe(plain);
    expect(prose({ listLookMobile: 'plain' })).toBe(plain);
    expect(proseList({})).toEqual({ classes: [], style: {} });
  });

  it('keeps the list inside the one rich-text string', () => {
    expect(prose({ listLook: 'tiles' })).toContain(`<div class="prose-edge mt-5">${html}</div>`);
  });

  it('tiles everywhere, ruled rows on phones, with every value set', () => {
    const out = proseList({
      listLook: 'tiles',
      listLookMobile: 'rules',
      listTile: { background: 'rgba(0,0,0,0.06)', padding: '8px 14px', corners: leaf as never, gap: '4px' },
      listRule: { padding: '14px 0', color: 'rgba(0,0,0,0.3)', width: '1px' },
      listType: { size: '15px', weight: '600', line: '1.2', tracking: '-0.2px', color: '#333333' },
      listSpace: '20px',
    });
    expect(out.classes).toEqual(['he-ll-d-tiles', 'he-ll-m-rules', 'he-ll-type', 'he-ll-space']);
    expect(out.style).toEqual({
      '--he-ll-t-bg': 'rgba(0,0,0,0.06)',
      '--he-ll-t-pad': '8px 14px',
      '--he-ll-t-radius': '0px 12px 0px 12px',
      '--he-ll-t-clip': 'none',
      '--he-ll-t-gap': '4px',
      '--he-ll-r-pad': '14px 0',
      '--he-ll-r-color': 'rgba(0,0,0,0.3)',
      '--he-ll-r-width': '1px',
      '--he-ll-size': '15px',
      '--he-ll-weight': '600',
      '--he-ll-line': '1.2',
      '--he-ll-tracking': '-0.2px',
      '--he-ll-color': '#333333',
      '--he-ll-space': '20px',
    });
  });

  it('a look on every screen, or on tablets up only, and only the look in use writes its values', () => {
    expect(proseList({ listLook: 'rules' }).classes).toEqual(['he-ll-d-rules', 'he-ll-m-rules']);
    expect(proseList({ listLook: 'tiles', listLookMobile: 'plain' }).classes).toEqual(['he-ll-d-tiles']);
    expect(proseList({ listLookMobile: 'tiles' }).classes).toEqual(['he-ll-m-tiles']);
    expect(proseList({ listLook: 'rules', listTile: { background: '#ffffff' } }).style).toEqual({});
  });

  it('renders the classes and properties on the block’s wrapper', () => {
    const out = prose({ listLook: 'tiles', listTile: { gap: '4px' }, listType: { weight: '500' } });
    expect(out).toContain('he-ll-d-tiles he-ll-m-tiles he-ll-type');
    expect(out).toContain('--he-ll-t-gap:4px');
    expect(out).toContain('--he-ll-weight:500');
  });

  it('checks every value', () => {
    for (const bad of [{ listLook: 'cards' }, { listLookMobile: 'none' }, { listTile: { gap: 'red' } }, { listRule: { width: '1px;}' } }, { listRule: { color: 'url(x)' } }, { listType: { weight: '450' } }, { listSpace: 'auto' }])
      expect(blockSchemas.prose.safeParse({ html, ...bad }).success, JSON.stringify(bad)).toBe(false);
  });

  it('is drawn by unlayered rules per tier, over the theme’s list rules', () => {
    const tail = details.slice(details.indexOf('/* 3.44 — a Text block'));
    expect(tail).not.toContain('@layer');
    expect(tail).toContain('@media (width > 48rem) {\n  .he-ll-d-tiles .prose-edge > ul { display: grid; gap: var(--he-ll-t-gap, 8px); list-style: none; padding-left: 0; }');
    expect(tail).toContain('@media (width <= 48rem) {\n  .he-ll-m-tiles .prose-edge > ul');
    expect(tail).toContain('.he-ll-m-rules .prose-edge > ul > li:last-child { border-bottom: 0; }');
    expect(tail).toContain(':is(.he-ll-d-tiles, .he-ll-d-rules) .prose-edge > ul > li::before { content: none; }');
    expect(tail).toContain('.he-ll-type .prose-edge > ul > li { font-family: var(--he-ll-font, revert-layer);');
    expect(tail).toContain('.he-ll-space .prose-edge > * + ul { margin-top: var(--he-ll-space); }');
  });
});
