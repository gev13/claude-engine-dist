import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CardGridVariant } from '@/components/blocks/library/content';
import { blockSchemas } from '@/lib/blocks';

/* 3.39.1 — an overlay card whose words have a width of their own: centred or
   set right, the box moves with them, on every screen; left or unset as before. */

const css = readFileSync(join(__dirname, '..', 'src/styles/library-details.css'), 'utf8');
const grid = (card: Record<string, unknown>) =>
  renderToStaticMarkup(<CardGridVariant {...blockSchemas.cardGrid.parse({ blockId: 'b1', variant: 'overlay', cards: [{ title: 'One', imageUrl: '/media/a.png', ...card }] })} />);
const li = (card: Record<string, unknown>) => grid(card).match(/<li class="([^"]*he-ocard[^"]*)"/)?.[1] ?? '';

describe('an overlay card’s narrowed words follow its alignment', () => {
  it('adds nothing when left, unset, or with no width of their own', () => {
    expect(li({ textWidth: '320px' })).not.toMatch(/is-tw-/);
    expect(li({ textWidth: '320px', style: { align: 'left' } })).not.toMatch(/is-tw-/);
    expect(li({ style: { align: 'center' } })).not.toMatch(/is-tw-/);
    expect(li({ style: { align: 'right' } })).not.toMatch(/is-tw-/);
  });
  it('centres the box', () => {
    expect(li({ textWidth: '320px', style: { align: 'center' } })).toContain('is-tw-center');
    expect(css).toContain('.he-ocard.has-tw.is-tw-center .he-ocard__text { margin-inline: auto; }');
  });
  it('sets the box at the right', () => {
    expect(li({ textWidth: '320px', style: { align: 'right' } })).toContain('is-tw-right');
    expect(css).toContain('.he-ocard.has-tw.is-tw-right .he-ocard__text { margin-left: auto; }');
  });
  it('does it on phones with a phone width alone', () => {
    const own = li({ textWidthMobile: '240px', style: { align: 'center' } });
    expect(own).toContain('has-tw-m');
    expect(own.split(' ')).not.toContain('has-tw');
    expect(own).toContain('is-tw-center');
    const phones = css.slice(css.indexOf('.he-ocard.has-tw-m .he-ocard__text'));
    expect(phones).toContain('.he-ocard.has-tw-m.is-tw-center .he-ocard__text { margin-inline: auto; }');
    expect(phones).toContain('.he-ocard.has-tw-m.is-tw-right .he-ocard__text { margin-left: auto; }');
  });
  it('leaves a card placed at a side where it is', () => {
    for (const at of [{ textPlace: 'right' }, { textPlaceTablet: 'left' }, { textPlaceMobile: 'right' }])
      expect(li({ textWidth: '320px', style: { align: 'center' }, ...at })).not.toMatch(/is-tw-/);
    expect(li({ textWidth: '320px', style: { align: 'center' }, textPlace: 'center' })).toContain('is-tw-center');
  });
});
