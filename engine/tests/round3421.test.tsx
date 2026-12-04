import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CardGridVariant } from '@/components/blocks/library/content';
import { blockSchemas } from '@/lib/blocks';
import { BG_FUNCTION_MAX, BG_POSITION, BG_SIZE, type BlockStyle, blockStyleSchema } from '@/lib/blockStyle';
import { blockStyleToCss } from '@/lib/blockStyle-css';

/* 3.42.1 — a background picture's written size and place take, per value, the
   length grammar's calc()/min()/max()/clamp() as well as the plain tokens. */

const style = (input: unknown) => blockStyleToCss('a', blockStyleSchema.parse(input));
/** Straight into the CSS writer, past the schema, as an edited database would. */
const unchecked = (background: Record<string, unknown>) => blockStyleToCss('a', { background } as BlockStyle);
const parses = (background: Record<string, unknown>) => blockStyleSchema.safeParse({ background }).success;

describe('a background picture sized and placed with worked-out lengths', () => {
  it('still takes every plain value it took', () => {
    for (const v of ['auto', '1200px auto', '150% auto', '0 0', '-1.5rem 2vw', '100svh', 'auto auto']) expect(BG_SIZE.test(v), v).toBe(true);
    for (const v of ['left', 'left 40%', '-240px 20px', 'center top', '.5em 0', 'right bottom']) expect(BG_POSITION.test(v), v).toBe(true);
  });

  it('takes calc(), min(), max() and clamp() for either value', () => {
    for (const v of ['max(600px, calc(100% + 120px)) auto', 'auto min(100%, 900px)', 'calc(100% - 24px)', 'clamp(300px, 50vw, 900px) calc(50% + 1rem)', 'max(600px,calc(100% + 120px))  auto'])
      expect(BG_SIZE.test(v), v).toBe(true);
    for (const v of ['calc(100% - 24px) 0', 'left calc(50% - 10px)', 'min(-120px, -10vw) top', 'max(0px, calc(100% - 300px)) clamp(0px, 5vw, 40px)'])
      expect(BG_POSITION.test(v), v).toBe(true);
  });

  it('refuses keywords in the wrong field, three values, a bare number and bad brackets', () => {
    for (const v of ['left', 'cover', '1px 2px 3px', 'calc(100% + 5)', 'max(1px, 2px', 'max(1px, 2px))', 'calc(100%+5px)', '1px)(', 'MAX(1px, 2px)', 'var(--x)', 'url(x)', '1px;}'])
      expect(BG_SIZE.test(v), v).toBe(false);
    for (const v of ['auto', 'left calc(1px + 2px) top', 'calc(1px + 2px);', 'expression(1)']) expect(BG_POSITION.test(v), v).toBe(false);
  });

  it('refuses a nested value and one past the length a part may have', () => {
    const nested = 'calc(max(1px, 2px) + 3px)';
    const long = `clamp(100px, calc(50vw - 12.5px), 1200.25px)`;
    expect(long.length).toBeGreaterThan(BG_FUNCTION_MAX);
    expect(parses({ sizeCustom: `${nested} auto` })).toBe(false);
    expect(parses({ positionCustom: long })).toBe(false);
    expect(parses({ mobile: { sizeCustom: long } })).toBe(false);
    // Two parts at their longest fit the field.
    const forty = 'clamp(10px, calc(50vw - 12.5px), 1200px)';
    expect(forty.length).toBe(BG_FUNCTION_MAX);
    expect(parses({ sizeCustom: `${forty} ${forty}` })).toBe(true);
  });

  it('writes a worked-out size and place, wide and on phones', () => {
    const out = style({ background: { imageUrl: '/media/a.png', size: 'cover', sizeCustom: 'max(600px, calc(100% + 120px)) auto', positionCustom: 'calc(100% - 24px) 0', mobile: { sizeCustom: 'auto min(100%, 900px)', positionCustom: '-120px 0' } } });
    expect(out).toContain('background-size:max(600px, calc(100% + 120px)) auto;background-position:calc(100% - 24px) 0');
    expect(out).toContain('@media (max-width:768px){.he-b-a{background-size:auto min(100%, 900px);background-position:-120px 0}');
  });

  it('carries them into a layered gradient’s lists', () => {
    const out = style({ background: { imageUrl: '/media/a.png', sizeCustom: 'max(600px, calc(100% + 120px)) auto', gradientLayer: 'under', gradient: { stops: '#111111 10%, #222222 90%', angle: '180' }, mobile: { positionCustom: 'calc(100% - 24px) 0' } } });
    expect(out).toContain('background-size:max(600px, calc(100% + 120px)) auto,100% 100%;background-position:0% 0%,0% 0%');
    expect(out).toContain('@media (max-width:768px){.he-b-a{background-image:url("/media/a.png"),linear-gradient(180deg,#111111 10%,#222222 90%);background-size:max(600px, calc(100% + 120px)) auto,100% 100%;background-position:calc(100% - 24px) 0,0% 0%');
  });

  it('drops what never passed the schema before it reaches the stylesheet', () => {
    for (const bad of ['calc(max(1px, 2px) + 3px) auto', 'clamp(100px, calc(50vw - 12.5px), 1200.25px)', '1px;}body{x:y', 'calc(1px + 2px));']) {
      const out = unchecked({ imageUrl: '/media/a.png', sizeCustom: bad, positionCustom: bad, mobile: { sizeCustom: bad, positionCustom: bad } });
      expect(out, bad).not.toContain('background-size');
      expect(out, bad).not.toContain('background-position');
    }
  });

  it('writes plain values exactly as before', () => {
    const out = style({ background: { imageUrl: '/media/a.png', size: 'cover', sizeCustom: '120% auto', positionCustom: '-30px 10%', mobile: { sizeCustom: '900px auto', positionCustom: 'left 12px' } } });
    expect(out).toContain('background-size:120% auto;background-position:-30px 10%');
    expect(out).toContain('@media (max-width:768px){.he-b-a{background-size:900px auto;background-position:left 12px}');
  });

  it('gives an overlay card’s underlay the same grammar, on save and on the page', () => {
    const card = (underlay: Record<string, unknown>) => ({ variant: 'overlay', cards: [{ title: 'One', imageUrl: '/media/a.webp', underlay: { color: '#112233', ...underlay } }] });
    expect(blockSchemas.cardGrid.safeParse(card({ size: 'calc(max(1px, 2px) + 3px)' })).success).toBe(false);
    const html = (underlay: Record<string, unknown>) => renderToStaticMarkup(<CardGridVariant {...(blockSchemas.cardGrid.parse(card(underlay)) as Parameters<typeof CardGridVariant>[0])} />);
    const worked = html({ size: 'max(300px, calc(100% + 40px)) auto', position: 'calc(100% - 12px) 0' });
    expect(worked).toContain('--he-ocard-us:max(300px, calc(100% + 40px)) auto');
    expect(worked).toContain('--he-ocard-up:calc(100% - 12px) 0');
    const plain = html({ size: 'contain', position: 'left 10%' });
    expect(plain).toContain('--he-ocard-us:contain');
    expect(plain).toContain('--he-ocard-up:left 10%');
  });
});
