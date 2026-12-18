import { z } from 'zod';
import { isLength } from './lengthGrammar';
import { cornerShapeSchema, cutLegs, cutPolygon, hasPhoneCorners, leafRadii, type CornerShape } from './shape';
import { isColor } from './theme';
import { typeStyleSchema, typeVars } from './typeStyle';

/* ═══════════════════════════════════════════════════════════════════════════
   3.44 — list items drawn as tiles or as ruled rows.

   Two lists take it: a card's bullet points over its picture (cardGrid,
   `overlay`: `pointsLook`, `pointsTile`) and the bullet list in a Text
   block's rich text (prose: `listLook`, `listLookMobile`, `listTile`,
   `listRule`, `listType`, `listSpace`). A tile is a background, a padding
   and corners (lib/shape.ts: cut or leaf; unset, square). A ruled row is a
   padding and a line under every item but the last.

   Written as classes and custom properties in a style attribute, read by
   rules in library-details.css keyed to those classes; nothing set, nothing
   written, so a list without them is drawn as before.
   ═══════════════════════════════════════════════════════════════════════════ */

const colour = z.string().trim().max(60).refine(isColor, 'Not a colour');
const length = z.string().trim().max(40).refine(isLength, 'Not a valid CSS length');
/** One or two lengths: all round, or top and bottom then left and right (10px 12px). */
const padding = z
  .string()
  .trim()
  .max(60)
  .refine((v) => {
    const parts = v.split(/\s+/);
    return parts.length >= 1 && parts.length <= 2 && parts.every((part) => isLength(part));
  }, 'One or two lengths, e.g. 10px 12px');

/** A tile: its colour (any CSS colour, rgba too), its padding and its corners (cut or leaf; unset, square). */
export const tileSchema = z.object({
  background: colour.optional(),
  padding: padding.optional(),
  corners: cornerShapeSchema.optional(),
});
export type Tile = z.infer<typeof tileSchema>;

/** A Text block's tiles: a tile, and the space between two of them. */
export const listTileSchema = tileSchema.extend({
  gap: length.optional(),
});
export type ListTile = z.infer<typeof listTileSchema>;

/** A Text block's ruled rows: each item's padding, and the line under it (its colour and width). */
export const listRuleSchema = z.object({
  padding: padding.optional(),
  color: colour.optional(),
  width: length.optional(),
});
export type ListRule = z.infer<typeof listRuleSchema>;

export const LIST_LOOKS = ['tiles', 'rules'] as const;
export type ListLook = (typeof LIST_LOOKS)[number];

/** Spread into the `prose` schema. */
export const proseListFields = {
  /** How the rich text's bullet list (its `ul`) is drawn: tiles, or ruled rows; unset is the list as before. */
  listLook: z.enum(LIST_LOOKS).optional(),
  /** On phones (≤768px); `plain` is the list as before; unset keeps the look above. */
  listLookMobile: z.enum([...LIST_LOOKS, 'plain']).optional(),
  listTile: listTileSchema.optional(),
  listRule: listRuleSchema.optional(),
  /** The items' type, in either look (and with neither): face, size (and on phones), weight, line height, spacing, colour. */
  listType: typeStyleSchema.optional(),
  /** The space above the list, over the space between paragraphs. */
  listSpace: length.optional(),
};

const len = (v: unknown): string | undefined => (typeof v === 'string' && isLength(v.trim()) ? v.trim() : undefined);
const col = (v: unknown): string | undefined => (typeof v === 'string' && isColor(v.trim()) ? v.trim() : undefined);
const pad = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined;
  const parts = v.trim().split(/\s+/);
  return parts.length >= 1 && parts.length <= 2 && parts.every((part) => isLength(part)) ? parts.join(' ') : undefined;
};

/** A tile's corners as custom properties: a cut's clip, or a leaf's radii; on phones with `-m`. Nothing for square. */
function cornerVars(prefix: string, shape: CornerShape | undefined, phone: boolean): Record<string, string> {
  const suffix = phone ? '-m' : '';
  const legs = cutLegs(shape, 8, phone);
  if (legs) return { [`--he-${prefix}-clip${suffix}`]: cutPolygon(legs), [`--he-${prefix}-radius${suffix}`]: '0px' };
  const leaf = leafRadii(shape, 16, phone);
  if (leaf) return { [`--he-${prefix}-clip${suffix}`]: 'none', [`--he-${prefix}-radius${suffix}`]: leaf };
  return {};
}

/** A tile's custom properties (`--he-<prefix>-bg`, `-pad`, `-radius`, `-clip`, and `-m` corners), each checked again. */
export function tileVars(prefix: string, tile: Tile | ListTile | undefined): Record<string, string> {
  if (!tile) return {};
  const out: Record<string, string> = {};
  const bg = col(tile.background);
  if (bg) out[`--he-${prefix}-bg`] = bg;
  const padding = pad(tile.padding);
  if (padding) out[`--he-${prefix}-pad`] = padding;
  Object.assign(out, cornerVars(prefix, tile.corners, false));
  if (hasPhoneCorners(tile.corners)) Object.assign(out, cornerVars(prefix, tile.corners, true));
  if ('gap' in tile) {
    const gap = len(tile.gap);
    if (gap) out[`--he-${prefix}-gap`] = gap;
  }
  return out;
}

type CardPoints = { variant?: string; pointsLook?: string; pointsTile?: Tile };

/** A card grid's bullet points as tiles: the grid's class and custom properties; nothing unless asked for. */
export function pointsTiles(p: CardPoints): { className?: string; style: Record<string, string> } {
  if (p.variant !== 'overlay' || p.pointsLook !== 'tiles') return { style: {} };
  return { className: 'is-points-tiles', style: tileVars('ocard-pt', p.pointsTile) };
}

type ProseList = { listLook?: string; listLookMobile?: string; listTile?: ListTile; listRule?: ListRule; listType?: z.input<typeof typeStyleSchema>; listSpace?: string };

const isLook = (v: unknown): v is ListLook => v === 'tiles' || v === 'rules';

/**
 * A Text block's bullet list: its classes (`he-ll-d-<look>` from tablets up,
 * `he-ll-m-<look>` on phones, `he-ll-type`, `he-ll-space`) and custom
 * properties. Empty for nothing set, so the block is written as before.
 */
export function proseList(p: ProseList): { classes: string[]; style: Record<string, string> } {
  const classes: string[] = [];
  const style: Record<string, string> = {};
  const wide = isLook(p.listLook) ? p.listLook : undefined;
  const phone = p.listLookMobile === 'plain' ? undefined : isLook(p.listLookMobile) ? p.listLookMobile : wide;
  if (wide) classes.push(`he-ll-d-${wide}`);
  if (phone) classes.push(`he-ll-m-${phone}`);
  const looks = new Set([wide, phone]);
  if (looks.has('tiles')) Object.assign(style, tileVars('ll-t', p.listTile));
  if (looks.has('rules') && p.listRule) {
    const padding = pad(p.listRule.padding);
    if (padding) style['--he-ll-r-pad'] = padding;
    const color = col(p.listRule.color);
    if (color) style['--he-ll-r-color'] = color;
    const width = len(p.listRule.width);
    if (width) style['--he-ll-r-width'] = width;
  }
  const type = typeVars('ll', p.listType as never);
  if (Object.keys(type).length) {
    classes.push('he-ll-type');
    Object.assign(style, type);
  }
  const space = len(p.listSpace);
  if (space) {
    classes.push('he-ll-space');
    style['--he-ll-space'] = space;
  }
  return { classes, style };
}
