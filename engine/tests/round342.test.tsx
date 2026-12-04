import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GalleryBlock } from '@/components/blocks/library/showcase';
import { blockStyleSchema } from '@/lib/blockStyle';
import { blockStyleToCss } from '@/lib/blockStyle-css';
import { blockSchemas } from '@/lib/blocks';
import { cardMotion, expandVars } from '@/lib/cardMotion';

/* 3.42 — the gallery's even grid widens the picture pointed at, as the card
   grid's overlay cards do: on its own in one row, and in a sliding row by
   sharing the row's length out, so the row never changes length. */

const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
const images = [1, 2, 3, 4].map((n) => ({ url: `/media/${n}.webp`, alt: `Picture ${n}` }));
const gallery = (props: Record<string, unknown>) => renderToStaticMarkup(<GalleryBlock {...(blockSchemas.gallery.parse({ images, ...props }) as Parameters<typeof GalleryBlock>[0])} />);
const list = (html: string) => html.match(/<ul class="([^"]*he-gal[^"]*)"[^>]*style="([^"]*)"/) ?? ['', '', ''];
const style = (input: unknown) => blockStyleSchema.parse(input);
const swiping = style({ swipeOn: 'always', swipeCardWidth: '31.5%', swipeCardWidthTablet: '45%', swipeCardWidthMobile: '85%', swipeArrows: 'sides' });

describe('the gallery’s pictures that widen', () => {
  it('takes the card grid’s three fields, with the same checks', () => {
    const parsed = blockSchemas.gallery.parse({ images, expand: 1.3, expandDuration: 700, expandEasing: 'soft' });
    expect([parsed.expand, parsed.expandDuration, parsed.expandEasing]).toEqual([1.3, 700, 'soft']);
    for (const bad of [{ expand: 1 }, { expand: 4.5 }, { expandDuration: 3001 }, { expandDuration: 1.5 }, { expandEasing: 'bounce' }])
      expect(blockSchemas.gallery.safeParse({ images, ...bad }).success, JSON.stringify(bad)).toBe(false);
  });

  it('adds nothing unset, on another layout, or to the card grid’s output', () => {
    for (const props of [{}, { expand: 1.3, layout: 'masonry' }, { expand: 1.3, layout: 'metro' }]) {
      const [, cls, css] = list(gallery(props));
      expect(cls).not.toContain('is-expand');
      expect(css).not.toContain('--he-expand');
      expect(css).not.toContain('--he-gal-n');
    }
    expect(cardMotion({ variant: 'overlay', expand: 1.3, expandDuration: 700, expandEasing: 'soft' })).toEqual({
      className: ['is-expand'],
      style: { '--he-expand': '1.3', '--he-expand-t': '700ms', '--he-expand-ease': 'cubic-bezier(0.2,0.7,0.2,1)' },
    });
  });

  it('marks the even grid and gives it the factor, length, easing and the count of pictures shown', () => {
    const [, cls, css] = list(gallery({ expand: 1.3, expandDuration: 700, expandEasing: 'soft' }));
    expect(cls.split(' ')).toContain('is-expand');
    expect(css).toContain('--he-expand:1.3');
    expect(css).toContain('--he-expand-t:700ms');
    expect(css).toContain('--he-expand-ease:cubic-bezier(0.2,0.7,0.2,1)');
    expect(css).toContain('--he-gal-n:4');
    // A long gallery counts the lot it shows.
    expect(list(gallery({ expand: 1.3, pagination: 'loadMore', perPage: 2 }))[2]).toContain('--he-gal-n:2');
    expect(expandVars({ expand: 9 })).toEqual({});
  });

  it('leaves a sliding row’s CSS byte for byte as it was unless the gallery widens', () => {
    expect(blockStyleToCss('g1', swiping, 'he-b', false, '', false)).toBe(blockStyleToCss('g1', swiping));
    expect(blockStyleToCss('g1', swiping)).not.toContain('--he-swipe-w');
    expect(blockStyleToCss('g1', swiping)).not.toContain('is-expand');
  });

  it('in a sliding row, writes the card width in the container’s units and shares the length out', () => {
    const css = blockStyleToCss('g1', swiping, 'he-b', false, '', true);
    expect(css).toContain('flex:0 0 31.5%;--he-swipe-w:31.5cqi');
    expect(css).toContain('@media (max-width:1024px){.he-b-g1 :is(.he-swipe-track,[class*="grid-cols-"]:not(.he-swipe-track *))>*{flex:0 0 45%;--he-swipe-w:45cqi}}');
    expect(css).toContain('flex:0 0 84%;min-width:0;scroll-snap-align:start;--he-swipe-w:84cqi');
    const wide = 'flex-basis:calc(var(--he-swipe-w) * var(--he-gal-n,1) * var(--he-expand) / (var(--he-gal-n,1) - 1 + var(--he-expand)))';
    const narrow = 'flex-basis:calc(var(--he-swipe-w) * var(--he-gal-n,1) / (var(--he-gal-n,1) - 1 + var(--he-expand)))';
    expect(css).toContain(
      `@media (width > 48rem) and (max-width:100000px) and (hover:hover){.he-b-g1 .he-gal.is-expand:has(>.he-gal__item:hover){scroll-snap-type:none;transition-delay:0s}.he-b-g1 .he-gal.is-expand:has(>.he-gal__item:hover)>.he-gal__item:not(:hover){${narrow}}.he-b-g1 .he-gal.is-expand:has(>.he-gal__item:hover)>.he-gal__item:hover{${wide}}}`,
    );
    expect(css).toContain(`.he-b-g1 .he-gal.is-expand:has(>.he-gal__item :focus-visible)>.he-gal__item:has(:focus-visible){${wide}}`);
    // A length stays a length; a percentage inside calc() becomes the container's unit too.
    expect(blockStyleToCss('g1', style({ swipeOn: 'always', swipeCardWidth: '320px' }), 'he-b', false, '', true)).toContain('flex:0 0 320px;--he-swipe-w:320px');
    expect(blockStyleToCss('g1', style({ swipeOn: 'always', swipeCardWidth: 'calc(50% - 12px)' }), 'he-b', false, '', true)).toContain('--he-swipe-w:calc(50cqi - 12px)');
    // Sliding on tablets and phones only: the shared-out rules start above phones and stop where the sliding does.
    expect(blockStyleToCss('g1', style({ swipeOn: 'tablet' }), 'he-b', false, '', true)).toContain('@media (width > 48rem) and (max-width:1024px) and (hover:hover)');
    // Snapping is off while a picture is wide, and back once it has narrowed.
    expect(css).toContain('.he-b-g1 .he-gal.is-expand{transition:scroll-snap-type 0s calc(var(--he-expand-t,700ms) * var(--he-motion,1)) allow-discrete}');
    expect(css).toContain('.he-b-g1 .he-gal.is-expand:has(>.he-gal__item:hover){scroll-snap-type:none;transition-delay:0s}');
  });

  it('keeps a card width to the screens that slide, where the plain row would take it as a basis', () => {
    const tablet = style({ swipeOn: 'tablet', swipeCardWidth: '40%', swipeWidthTablet: 50 });
    const widening = blockStyleToCss('g1', tablet, 'he-b', false, '', true);
    expect(widening).toContain('@media (max-width:1024px){.he-b-g1 :is(.he-swipe-track,[class*="grid-cols-"]:not(.he-swipe-track *))>*{flex:0 0 40%;--he-swipe-w:40cqi}}');
    expect(widening).not.toMatch(/\}\.he-b-g1 :is\(\.he-swipe-track,\[class\*="grid-cols-"\]:not\(\.he-swipe-track \*\)\)>\*\{flex:0 0 40%/);
    // Any other grid's card width is written for every screen, as before.
    expect(blockStyleToCss('g1', tablet)).toContain('.he-b-g1 :is(.he-swipe-track,[class*="grid-cols-"]:not(.he-swipe-track *))>*{flex:0 0 40%}');
    expect(blockStyleToCss('g1', tablet)).toContain('@media (max-width:1024px){.he-b-g1 :is(.he-swipe-track,[class*="grid-cols-"]:not(.he-swipe-track *))>*{flex:0 0 50%}}');
  });

  it('works out a shared-out row that keeps its length', () => {
    // n pictures of width w: one at n·w·f/(n−1+f), the rest at n·w/(n−1+f).
    for (const [n, f] of [[4, 1.3], [3, 2], [7, 1.05]] as const) {
      const w = 100;
      const wide = (w * n * f) / (n - 1 + f);
      const narrow = (w * n) / (n - 1 + f);
      expect(wide + (n - 1) * narrow).toBeCloseTo(n * w, 9);
      expect(wide / narrow).toBeCloseTo(f, 9);
    }
  });

  it('draws the plain grid from tablets up, hover for pointers that hover, and keeps the height', () => {
    const css = read('src/styles/library-scroll.css');
    expect(css).toContain('.he-gal.is-expand { --he-gal-hr: 1; display: flex; flex-wrap: nowrap; }');
    expect(css).toContain('.he-gal.is-expand > .he-gal__item:has(:focus-visible) { flex-grow: var(--he-expand); }');
    expect(css).toContain('@media (width > 48rem) and (hover: hover) {\n    .he-gal.is-expand > .he-gal__item:hover { flex-grow: var(--he-expand); }');
    expect(css).toContain('.he-gal.is-expand:not(.has-h) .he-gal__media { aspect-ratio: auto; height: calc(var(--he-swipe-w, calc((100cqi - (var(--he-gal-n, 1) - 1) * var(--g)) / var(--he-gal-n, 1))) * var(--he-gal-hr)); }');
    // Every rule of it is keyed to the class only the option writes, and motion off stops it.
    const block = css.slice(css.indexOf('3.42 — the gallery'), css.indexOf('@media (prefers-reduced-motion'));
    for (const line of block.split('\n').filter((l) => l.includes('{') && !l.includes('@media'))) expect(line).toContain('.he-gal.is-expand');
    expect(css).toContain('.he-reduce-motion :is(.he-gal.is-expand > .he-gal__item,');
  });

  it('has an editor field', () => {
    const fields = read('src/components/admin/blockFields.tsx');
    expect(fields).toContain('label="Widen the picture pointed at"');
  });
});
