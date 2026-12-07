import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { blockStyleSchema } from '@/lib/blockStyle';
import { blockStyleToCss } from '@/lib/blockStyle-css';

/* 3.43 — a sliding row's ‹ › together above its top right corner, out of the
   page's flow: in from the row's right end by the inset, up from its top by
   the lift. Nothing changes until `swipeArrows: 'aboveRight'` is set. */

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push() {} }) }));
vi.mock('@/components/site/Messages', () => ({ useMessages: () => (k: string) => k }));
const { BlockRenderer } = await import('@/components/blocks/Renderer');
const render = (blocks: unknown[]) => renderToStaticMarkup(<BlockRenderer blocks={blocks as never} />);

const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
const parse = (value: unknown) => blockStyleSchema.parse(value);
const css = (value: unknown, isRow = false) => blockStyleToCss('a', parse(value), 'he-b', isRow);
const images = [1, 2, 3, 4].map((n) => ({ url: `/media/${n}.webp`, alt: `Picture ${n}` }));
const above = { swipeOn: 'always', swipeArrows: 'aboveRight' } as const;

describe('arrows above the row, on the right', () => {
  it('takes the placement and the lift, with the length checks', () => {
    const parsed = parse({ ...above, swipeArrowInset: '32px', swipeArrowLift: '10px', swipeArrowLiftTablet: '8px', swipeArrowLiftMobile: 'calc(1rem - 2px)' });
    expect(parsed.swipeArrows).toBe('aboveRight');
    expect([parsed.swipeArrowLift, parsed.swipeArrowLiftTablet, parsed.swipeArrowLiftMobile]).toEqual(['10px', '8px', 'calc(1rem - 2px)']);
    for (const bad of [{ swipeArrows: 'aboveLeft' }, { swipeArrowLift: 'red' }, { swipeArrowLift: '1px;}' }])
      expect(blockStyleSchema.safeParse({ swipeOn: 'always', ...bad }).success, JSON.stringify(bad)).toBe(false);
  });

  it('writes the inset and the lift for the block’s own buttons, per screen', () => {
    const out = css({ ...above, swipeArrowInset: '32px', swipeArrowInsetTablet: '20px', swipeArrowInsetMobile: '12px', swipeArrowLift: '14px', swipeArrowLiftTablet: '12px', swipeArrowLiftMobile: '8px' });
    expect(out).toContain('.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-inset:32px}');
    expect(out).toContain('@media (max-width:1024px){.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-inset:20px}}');
    expect(out).toContain('@media (max-width:768px){.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-inset:12px}}');
    expect(out).toContain('.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-lift:14px}');
    expect(out).toContain('@media (max-width:1024px){.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-lift:12px}}');
    expect(out).toContain('@media (max-width:768px){.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-lift:8px}}');
    // They are added inside calc(): a bare number is px, a zero gets its unit, a unitless term is left out.
    expect(css({ ...above, swipeArrowLift: '12', swipeArrowInset: '0' })).toContain('.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-inset:0px}.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-lift:12px}');
    expect(css({ ...above, swipeArrowLift: 'calc(1rem - 2)' })).not.toContain('--he-swipe-lift');
    // A row's own buttons too, never a nested block's.
    expect(css({ ...above, swipeArrowInset: '32px' }, true)).toContain('.he-b-a>.he-swipe-nav.is-aboveRight{--he-swipe-inset:32px}');
    // Nothing reserved under or over the row: the page's flow is unchanged.
    expect(css(above)).toBe(css({ swipeOn: 'always' }));
    expect(css({ ...above, swipeArrowInset: '32px' })).not.toContain('is-sides');
  });

  it('leaves the other placements as they were, and a lift alone does nothing', () => {
    for (const swipeArrows of ['sides', 'belowRight', 'none', undefined]) {
      const set = { swipeOn: 'always', swipeArrows, swipeArrowLift: '14px', swipeArrowLiftMobile: '8px' };
      expect(css(set)).toBe(css({ swipeOn: 'always', swipeArrows }));
      expect(css(set)).not.toContain('--he-swipe-lift');
    }
    // The side buttons' inset is still their padding.
    expect(css({ swipeOn: 'always', swipeArrows: 'sides', swipeArrowInset: '100px' })).toContain('.he-b-a .he-swipe-nav.is-sides{padding-inline:100px}');
    // An unchecked style (cast past the schema) drops a bad length.
    const loose = blockStyleToCss('a', { ...above, swipeArrowInset: '1px}body{x:1', swipeArrowLift: 'url(x)' } as never);
    expect(loose).not.toContain('--he-swipe-inset');
    expect(loose).not.toContain('--he-swipe-lift');
  });

  it('renders the buttons with the placement’s class, after the content as before', () => {
    const html = render([{ id: 'g1', type: 'gallery', props: { images, columns: 3, expand: 1.3 }, style: { ...above, swipeArrowEnds: 'dim', swipeArrowFill: 'primary', swipeArrowsMobile: 'none' } }]);
    const nav = html.match(/<div class="(he-swipe-nav[^"]*)"/)?.[1] ?? '';
    expect(nav.split(' ')).toEqual(expect.arrayContaining(['he-swipe-nav', 'is-aboveRight', 'is-fill-primary', 'is-no-phone']));
    expect(nav).not.toContain('is-hide-ends');
    expect(html.indexOf('he-swipe-nav')).toBeGreaterThan(html.indexOf('he-gal'));
    expect(html.indexOf('is-prev')).toBeLessThan(html.indexOf('is-next'));
    expect(html).toMatch(/class="he-b-g1 he-swipe-host"/);
  });

  it('draws them over the row’s top right corner, from the measured track', () => {
    const lib = read('src/styles/library-blocks.css');
    expect(lib).toContain(
      '.he-swipe-nav.is-aboveRight { bottom: calc(100% - var(--he-swipe-top, 0px) + var(--he-swipe-lift, 10px)); right: calc(var(--he-swipe-right, 0px) + var(--he-swipe-inset, 0px)); }',
    );
    // The pair's own gap and the dimmed and filled looks are the shared ones.
    expect(lib).toContain('.he-swipe-nav { position: absolute; z-index: 2; display: flex; gap: 10px; pointer-events: none; }');
  });

  it('has editor fields', () => {
    const panel = read('src/components/admin/BlockDesignPanel.tsx');
    expect(panel).toContain('<option value="aboveRight">Above the cards, on the right</option>');
    expect(panel).toContain('label="Space under the arrows"');
    expect(panel).toContain('label="Arrows in from the right end"');
  });
});
