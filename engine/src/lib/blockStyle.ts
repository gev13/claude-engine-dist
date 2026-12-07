import { z } from 'zod';
import { FONT_STACKS, SECTION_REVEALS, isColor, isLength, normaliseLength } from './theme';
import { cornerShapeSchema } from './shape';
import { FOCUS } from './pictureZoom';
import { UNIT_LENGTH_PATTERN } from './lengthGrammar';

/* ═══════════════════════════════════════════════════════════════════════════
   Per-section style
   ───────────────────────────────────────────────────────────────────────────
   Every block carries an optional `style`. It is the equivalent of WPBakery's
   Design Options panel, with two deliberate differences documented in
   docs/builder-model.md: spacing is per-breakpoint, and there is no free-text
   CSS escape hatch.

   The same rule as the theme applies, and for the same reason — these values
   are rendered into a <style> element, so every one of them is constrained by
   a grammar or an allowlist, and `blockStyleToCss` re-checks before emitting.
   ═══════════════════════════════════════════════════════════════════════════ */

export const color = z.string().trim().refine(isColor, 'Not a valid colour');
export const length = z.string().trim().transform(normaliseLength).refine(isLength, 'Not a valid CSS length');

/** Widths a section can occupy. Named, rather than WPBakery's stretch modes. */
export const SECTION_WIDTHS = ['narrow', 'standard', 'wide', 'full'] as const;
export type SectionWidth = (typeof SECTION_WIDTHS)[number];

export const SECTION_WIDTH_LABELS: Record<SectionWidth, string> = {
  narrow: 'Narrow — a reading column',
  standard: 'Standard — the site container',
  wide: 'Wide — a broader container',
  full: 'Full width — edge to edge',
};

/** Breakpoints, mirroring the theme's so the two never disagree. */
export const STYLE_BREAKPOINTS = ['laptop', 'tablet', 'mobile'] as const;

/** Every tier, the widest first — what `hideAt` names (2.19). */
export const VISIBILITY_TIERS = ['base', 'laptop', 'tablet', 'mobile'] as const;
export type VisibilityTier = (typeof VISIBILITY_TIERS)[number];

/**
 * The tiers a block is hidden on: `hideAt` as saved, or the old `hideOn`
 * read as it always rendered — hidden at that width and every narrower one.
 */
export function hiddenTiers(style: { hideAt?: readonly VisibilityTier[]; hideOn?: readonly (typeof STYLE_BREAKPOINTS)[number][] } | undefined): VisibilityTier[] {
  if (!style) return [];
  if (style.hideAt) return [...style.hideAt];
  if (!style.hideOn?.length) return [];
  const widest = Math.min(...style.hideOn.map((bp) => VISIBILITY_TIERS.indexOf(bp)));
  return VISIBILITY_TIERS.slice(widest);
}
export type StyleBreakpoint = (typeof STYLE_BREAKPOINTS)[number];

export const box = z.object({
  marginTop: length.optional(),
  marginRight: length.optional(),
  marginBottom: length.optional(),
  marginLeft: length.optional(),
  paddingTop: length.optional(),
  paddingRight: length.optional(),
  paddingBottom: length.optional(),
  paddingLeft: length.optional(),
});

export type SpacingBox = z.infer<typeof box>;

export const BOX_SIDES = [
  ['marginTop', 'Margin top'],
  ['marginRight', 'Margin right'],
  ['marginBottom', 'Margin bottom'],
  ['marginLeft', 'Margin left'],
  ['paddingTop', 'Padding top'],
  ['paddingRight', 'Padding right'],
  ['paddingBottom', 'Padding bottom'],
  ['paddingLeft', 'Padding left'],
] as const satisfies readonly (readonly [keyof SpacingBox, string])[];

const BORDER_STYLES = ['none', 'solid', 'dashed', 'dotted', 'double'] as const;
export type BorderStyle = (typeof BORDER_STYLES)[number];

const BACKGROUND_SIZES = ['cover', 'contain', 'auto'] as const;
const BACKGROUND_POSITIONS = ['center', 'top', 'bottom', 'left', 'right'] as const;
const BACKGROUND_REPEATS = ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'] as const;

/* ── Effects (package 3, phase C) ─────────────────────────────────────────── */

export const REVEALS = SECTION_REVEALS;

/** 3.28 — one button variant's colours in a section. */
const sectionColor = z.string().trim().max(60).refine(isColor, 'Not a valid colour');
const sectionButtonColors = z.object({
  background: sectionColor.optional(),
  text: sectionColor.optional(),
  border: sectionColor.optional(),
  hoverBackground: sectionColor.optional(),
  hoverText: sectionColor.optional(),
  hoverBorder: sectionColor.optional(),
});
export const REVEAL_DELAYS = [100, 200, 300, 500, 800] as const;
export const HOVER_EFFECTS = ['lift', 'grow', 'shadow', 'tilt'] as const;
export const DIVIDER_SHAPES = ['wave', 'curve', 'tilt', 'triangle', 'zigzag', 'arrow'] as const;
/** 3.0 — the glitch effects a block's heading can carry (library-glitch.css). */
export const GLITCH_EFFECTS = ['noise', 'psycho', 'split'] as const;
export const GRADIENT_ANGLES = ['0', '45', '90', '135', '180', '225', '270', '315'] as const;
/* 3.37 — a picture's size and place as written lengths, and a gradient's own stops. */
const BG_TOKEN = '(?:-?(?:\\d+|\\d*\\.\\d+)(?:px|%|rem|em|vw|vh|svh)|0)';
const BG_PLAIN = new RegExp(`^${BG_TOKEN}$`);
/** 3.42.1 — the longest calc()/min()/max()/clamp() one part of a picture's size or place may be. */
export const BG_FUNCTION_MAX = 40;

/**
 * 3.42.1 — a size or place split into its parts at the spaces outside
 * brackets, so `max(600px, calc(100% + 120px)) auto` is two parts. Null for
 * unbalanced brackets or anything but one or two parts.
 */
function bgParts(value: string): string[] | null {
  const parts: string[] = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth++;
    else if (ch === ')' && --depth < 0) return null;
    if (depth === 0 && /\s/.test(ch)) {
      if (start >= 0) parts.push(value.slice(start, i));
      start = -1;
    } else if (start < 0) start = i;
  }
  if (depth !== 0) return null;
  if (start >= 0) parts.push(value.slice(start));
  return parts.length === 1 || parts.length === 2 ? parts : null;
}

/** One length part: a plain token as before, or (3.42.1) the length grammar with a unit on every number but 0, up to BG_FUNCTION_MAX characters. */
const bgLength = (part: string) => BG_PLAIN.test(part) || (part.length <= BG_FUNCTION_MAX && UNIT_LENGTH_PATTERN.test(part));

/** A checker with a regular expression's `test`, so the editor's pattern fields and every schema read it the same way. */
const bgGrammar = (keywords: readonly string[]) => ({
  test: (value: string) => {
    const parts = bgParts(value.trim());
    return !!parts && parts.every((part) => keywords.includes(part) || bgLength(part));
  },
});
/** One or two of auto, a length or a percentage: `1200px auto`, `150% auto`, `max(600px, calc(100% + 120px)) auto`. */
export const BG_SIZE = bgGrammar(['auto']);
/** One or two of a side keyword, a length or a percentage, negatives allowed: `-240px 20px`, `left 40%`, `calc(100% - 24px) 0`. */
export const BG_POSITION = bgGrammar(['left', 'right', 'center', 'top', 'bottom']);
/** Two parts at their longest, with room for the space between. */
export const BG_VALUE_MAX = 2 * BG_FUNCTION_MAX + 10;
const STOP_COLOUR = '(?:#[0-9a-f]{3,8}|rgba?\\(\\s*[0-9.]+\\s*,\\s*[0-9.]+\\s*,\\s*[0-9.]+\\s*(?:,\\s*[0-9.]+\\s*)?\\)|transparent)';
/** Two to six colours, each at a place: `#445566 25%, #8899aa 75%`. */
export const GRADIENT_STOPS = new RegExp(`^${STOP_COLOUR}\\s+\\d{1,3}(?:\\.\\d{1,4})?%(?:\\s*,\\s*${STOP_COLOUR}\\s+\\d{1,3}(?:\\.\\d{1,4})?%){1,5}$`, 'i');
const bgSize = z.string().trim().max(BG_VALUE_MAX).refine((v) => BG_SIZE.test(v), 'One or two of auto, a length or a percentage');
const bgPosition = z.string().trim().max(BG_VALUE_MAX).refine((v) => BG_POSITION.test(v), 'One or two of a side, a length or a percentage');
const gradientSchema = z.object({
  from: color.optional(),
  to: color.optional(),
  via: color.optional(),
  angle: z.enum(GRADIENT_ANGLES).optional(),
  animate: z.boolean().optional(),
  /** 3.37 — colours at places, over from/via/to: `#445566 25%, #8899aa 75%`. */
  stops: z.string().trim().max(300).refine((v) => GRADIENT_STOPS.test(v), 'Colours and places, such as #445566 25%, #8899aa 75%').optional(),
});

/** P3-C3 — a shape drawn over the top or bottom edge, in the neighbouring section's colour. */
const dividerShape = z.object({
  kind: z.enum(DIVIDER_SHAPES),
  color: color.optional(),
  height: z.enum(['small', 'medium', 'large']).optional(),
  flip: z.boolean().optional(),
});

/**
 * 3.0 — a glitch on the block's heading. Off unless chosen; the colours
 * start at the effect's own and the speed follows the block's `motion`.
 */
const glitchStyle = z.object({
  effect: z.enum(GLITCH_EFFECTS),
  /** `title` (the default) — the block's first heading; `headings` — every heading in it. */
  scope: z.enum(['title', 'headings']).optional(),
  /**
   * `always` (the default) — runs while on screen; `hover` — only while the
   * pointer is over the block; `interval` (3.5) — a burst every few seconds.
   */
  trigger: z.enum(['always', 'hover', 'interval']).optional(),
  /** 3.5 — with `interval`: seconds between bursts (5 when empty) and how long each lasts (1). */
  every: z.number().min(1).max(120).optional(),
  burst: z.number().min(0.2).max(10).optional(),
  /**
   * 3.5 — how the colours show: `edge` (the default) — a thin coloured edge,
   * the effect as drawn; `fill` — the torn copies painted in the colours, so
   * a choice of colour is plain to see on a large heading.
   */
  tint: z.enum(['edge', 'fill']).optional(),
  /** The two tones of the torn copies. */
  colorA: color.optional(),
  colorB: color.optional(),
  /** What the copies are painted on; found from the section when empty. */
  background: color.optional(),
});

/** A section-level typography override — the same shape the theme uses. */
const typeOverride = z.object({
  /** One of the site's own faces, or (2.21) any face in the catalogue. */
  family: z
    .string()
    .refine((value) => ['display', 'sans', 'mono', 'system', 'serif'].includes(value) || value in FONT_STACKS, 'Not a font this site has')
    .optional(),
  size: length.optional(),
  weight: z.enum(['100', '200', '300', '400', '500', '600', '700', '800', '900']).optional(),
  color: color.optional(),
  lineHeight: z.string().trim().optional(),
  letterSpacing: length.optional(),
  transform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  /** 3.3 — the size on tablets and below, and on phones; unset keeps the size above. */
  sizeTablet: length.optional(),
  sizeMobile: length.optional(),
  /** 3.33 — the alignment on tablets and on phones; unset keeps the wider screen's. */
  alignTablet: z.enum(['left', 'center', 'right']).optional(),
  alignMobile: z.enum(['left', 'center', 'right']).optional(),
  /** 3.33 — the colour on phones; unset keeps the one above. */
  colorMobile: color.optional(),
  /** 3.33 — eyebrow only: false leaves out the short rule before the words; the space under it. */
  rule: z.boolean().optional(),
  spaceBelow: length.optional(),
  /** 3.13.1 — line height and letter spacing on tablets and on phones; unset keeps the value above. */
  lineHeightTablet: z.string().trim().optional(),
  lineHeightMobile: z.string().trim().optional(),
  letterSpacingTablet: length.optional(),
  letterSpacingMobile: length.optional(),
  /** 3.37 — the space between words, and on tablets and phones; unset keeps the font's. */
  wordSpacing: length.optional(),
  wordSpacingTablet: length.optional(),
  wordSpacingMobile: length.optional(),
  /** 3.37 — how lines break: plainly, avoiding a lone last word (the theme's for paragraphs), or balanced (its headings'); and on tablets and phones. */
  wrap: z.enum(['wrap', 'pretty', 'balance']).optional(),
  wrapTablet: z.enum(['wrap', 'pretty', 'balance']).optional(),
  wrapMobile: z.enum(['wrap', 'pretty', 'balance']).optional(),
  /** 3.37 — eyebrow only: the space under it on tablets and on phones; each unset keeps the wider screen's. */
  spaceBelowTablet: length.optional(),
  spaceBelowMobile: length.optional(),
});

export type TypeOverride = z.infer<typeof typeOverride>;

/* ── Columns ──────────────────────────────────────────────────────────────────
   Widths are twelfths, the same denominator the reference builder uses, so a
   layout described as "3/4 + 1/4" translates directly.
   ──────────────────────────────────────────────────────────────────────────── */

export const COLUMN_SPANS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type ColumnSpan = (typeof COLUMN_SPANS)[number];

const span = z.union(COLUMN_SPANS.map((n) => z.literal(n)) as [z.ZodLiteral<1>, z.ZodLiteral<2>, ...z.ZodLiteral<number>[]]);

/**
 * A column's width. `base` is required; a breakpoint overrides it at that width
 * and below, and an unset breakpoint inherits the next one up — so the common
 * case, "full width on mobile", is one value rather than three.
 */
export const columnWidthSchema = z.object({
  base: span,
  laptop: span.optional(),
  tablet: span.optional(),
  mobile: span.optional(),
});

export type ColumnWidth = z.infer<typeof columnWidthSchema>;

/**
 * Where a column sits at the smaller tiers (2.19) — "the picture first on a
 * phone" in a row of three, which `reverseOnMobile` cannot say. Each tier
 * inherits from the one above, like a width; unset everywhere is the order
 * the columns were written in.
 */
const place = z.number().int().min(1).max(6);
export const columnOrderSchema = z.object({
  laptop: place.optional(),
  tablet: place.optional(),
  mobile: place.optional(),
});

export type ColumnOrder = z.infer<typeof columnOrderSchema>;

/**
 * 3.33 — a row's tracks written out, per tier, where twelfths cannot say it:
 * `592fr 584fr`, `230px 1fr`. Fractions and lengths only, one per column.
 */
const TRACK = /^(?:\d{1,5}(?:\.\d{1,3})?fr|\d{1,5}(?:\.\d{1,3})?(?:px|rem|em|%|vw))$/;
export function isTrackList(value: string): boolean {
  const tracks = value.trim().split(/\s+/);
  return tracks.length >= 1 && tracks.length <= 6 && tracks.every((track) => TRACK.test(track));
}
const trackList = z.string().trim().max(120).refine(isTrackList, 'Fractions or lengths separated by spaces, e.g. 592fr 584fr or 230px 1fr');
export const rowTracksSchema = z.object({
  base: trackList.optional(),
  laptop: trackList.optional(),
  tablet: trackList.optional(),
  mobile: trackList.optional(),
});
export type RowTracks = z.infer<typeof rowTracksSchema>;

export const COLUMN_ALIGNS = ['start', 'center', 'end', 'stretch'] as const;
export const COLUMN_JUSTIFIES = ['start', 'center', 'end', 'between'] as const;
/**
 * 3.34 — a section pinned to the scroll.
 *
 * On the tiers in `at`, the section holds at the top of the screen (under
 * `offset`, room for a sticky header) and ordinary vertical scrolling moves
 * the first sliding row inside it — a block's own, or one in a row's columns —
 * from its first card to its last; then the page scrolls on. Before the
 * script runs, on other tiers, and for a visitor who asked for less motion it
 * is the ordinary sliding row. While pinned the row's arrows step aside: the
 * scroll is the one control. An optional counter ("01 / 07") and a thin line
 * follow along.
 */
export const scrollPinSchema = z.object({
  at: z.array(z.enum(VISIBILITY_TIERS)).max(4),
  offset: length.optional(),
  counter: z.boolean().optional(),
  counterFont: z.enum(['display', 'body']).optional(),
  counterSize: length.optional(),
  counterColor: color.optional(),
  /** The "/ 07" after the number. */
  counterTotalColor: color.optional(),
  /** 3.38 — the counter and line set in from the row's end by this much, beside the words (unset, at the end). */
  counterInset: length.optional(),
  line: z.boolean().optional(),
  lineWidth: length.optional(),
  lineHeight: length.optional(),
  lineTrack: color.optional(),
  lineFill: color.optional(),
});
export type ScrollPin = z.infer<typeof scrollPinSchema>;

/**
 * 3.35 — a column held in view while the other columns of its row scroll
 * past: on the tiers in `at` where the columns sit side by side (never where
 * they stack), under `offset` (room for a sticky header); `center` keeps its
 * blocks in the middle of the visible part below the offset. When the row
 * ends, the column leaves with it. A column taller than the screen is held at
 * the offset and its foot arrives with the row's.
 */
export const columnStickySchema = z.object({
  at: z.array(z.enum(VISIBILITY_TIERS)).max(4),
  offset: length.optional(),
  center: z.boolean().optional(),
  /** 3.36 — with `center`: its blocks start at their written place and rise with the page until their middle is the visible part's, then hold. */
  rise: z.boolean().optional(),
});
export type ColumnSticky = z.infer<typeof columnStickySchema>;

const tiered = <T extends readonly [string, ...string[]]>(values: T) =>
  z.object({ base: z.enum(values).optional(), laptop: z.enum(values).optional(), tablet: z.enum(values).optional(), mobile: z.enum(values).optional() });
/** 3.33 — how one column sits in its row, and how its blocks are spread down it, per tier. */
export const columnAlignSchema = tiered(COLUMN_ALIGNS);
export const columnJustifySchema = tiered(COLUMN_JUSTIFIES);
export type ColumnAlign = z.infer<typeof columnAlignSchema>;
export type ColumnJustify = z.infer<typeof columnJustifySchema>;

/** The layout presets offered in the editor, mirroring the reference builder. */
export const COLUMN_PRESETS: { label: string; spans: ColumnSpan[] }[] = [
  { label: '1/1', spans: [12] },
  { label: '1/2 + 1/2', spans: [6, 6] },
  { label: '2/3 + 1/3', spans: [8, 4] },
  { label: '1/3 + 2/3', spans: [4, 8] },
  { label: '3/4 + 1/4', spans: [9, 3] },
  { label: '1/4 + 3/4', spans: [3, 9] },
  { label: '1/3 + 1/3 + 1/3', spans: [4, 4, 4] },
  { label: '1/4 + 1/2 + 1/4', spans: [3, 6, 3] },
  { label: '1/4 × 4', spans: [3, 3, 3, 3] },
  { label: '1/6 × 6', spans: [2, 2, 2, 2, 2, 2] },
];

/** A section's video background: a file in the media library, nothing else (2.17). */
export const SECTION_VIDEO = /^\/media\/[A-Za-z0-9._\-/]+\.(mp4|webm)$/;

export const blockStyleSchema = z.object({
  /** Admin-only label, so a long page is navigable in the builder. */
  label: z.string().max(80).optional(),

  width: z.enum(SECTION_WIDTHS).optional(),

  /** Base applies everywhere; a breakpoint overrides it at that width and below. */
  spacing: z
    .object({
      base: box.optional(),
      laptop: box.optional(),
      tablet: box.optional(),
      mobile: box.optional(),
    })
    .optional(),

  background: z
    .object({
      color: color.optional(),
      imageUrl: z.string().max(500).optional(),
      size: z.enum(BACKGROUND_SIZES).optional(),
      position: z.enum(BACKGROUND_POSITIONS).optional(),
      repeat: z.enum(BACKGROUND_REPEATS).optional(),
      /**
       * `fixed` is the parallax effect: the background stays put while the
       * section scrolls over it. Implemented in CSS with no JavaScript, and
       * disabled on touch and for reduced-motion users, where a fixed
       * attachment either does not work or is actively unpleasant.
       */
      attachment: z.enum(['scroll', 'fixed']).optional(),
      /** Laid over the image so text stays readable. */
      overlay: color.optional(),
      /**
       * 2.17 — a film behind the section: muted, looped, playing only while
       * on screen and never by itself for a visitor who wants less motion.
       * Uploaded files only; `videoPoster` shows until it plays, and instead
       * of it where it does not.
       */
      videoUrl: z.string().regex(SECTION_VIDEO, 'An mp4 or webm from the media library').optional(),
      /** 3.22 — the same film in another format (a WebM beside the MP4). */
      videoUrlAlt: z.string().regex(SECTION_VIDEO, 'An mp4 or webm from the media library').optional(),
      /** 3.22 — the pause button over the film (unset or true, as before). */
      videoControls: z.boolean().optional(),
      /** A lighter film for phones. */
      videoMobileUrl: z.string().regex(SECTION_VIDEO, 'An mp4 or webm from the media library').optional(),
      videoPoster: z.string().max(500).optional(),
      /** `poster` shows only the poster on phones — and every visitor with data saver on gets it anyway. */
      videoMobile: z.enum(['video', 'poster']).optional(),
      /** 3.33 — the background on phones (≤768px): a colour, a picture of its own, or `clear` for none at all; each unset keeps the wider screen's. */
      mobile: z
        .object({
          clear: z.boolean().optional(),
          color: color.optional(),
          imageUrl: z.string().max(500).optional(),
          size: z.enum(BACKGROUND_SIZES).optional(),
          position: z.enum(BACKGROUND_POSITIONS).optional(),
          /** 3.37 — the picture's size and place on phones as written values, over `size`/`position`. */
          sizeCustom: bgSize.optional(),
          positionCustom: bgPosition.optional(),
          /** 3.37 — a gradient of its own on phones, drawn as the wider screen's is. */
          gradient: gradientSchema.optional(),
          /** 3.38 — the picture zoomed about a point on phones; each unset keeps the wider screen's. */
          zoom: z.number().min(100).max(300).optional(),
          focus: z.string().trim().max(40).refine((v) => FOCUS.test(v), 'One or two of a percentage, a length or a side').optional(),
        })
        .optional(),
      /** P3-C4 — a gradient, used when there is no image; it can drift slowly. Drawn once both ends (or its stops) are set. */
      gradient: gradientSchema.optional(),
      /** 3.37 — the picture's size and place as written values (`1200px auto`, `-240px 20px`), over `size`/`position`. */
      sizeCustom: bgSize.optional(),
      positionCustom: bgPosition.optional(),
      /** 3.37 — with a picture, the gradient drawn as well: under it or over it. Unset, a gradient shows only without a picture. */
      gradientLayer: z.enum(['under', 'over']).optional(),
      /**
       * 3.38 — the picture covering the section, then zoomed (100–300 %) about
       * a point that also anchors it, as a card's picture is. Drawn on a layer
       * of its own, so written sizes and places give way to it.
       */
      zoom: z.number().min(100).max(300).optional(),
      focus: z.string().trim().max(40).refine((v) => FOCUS.test(v), 'One or two of a percentage, a length or a side').optional(),
    })
    .optional(),

  border: z
    .object({
      topWidth: length.optional(),
      rightWidth: length.optional(),
      bottomWidth: length.optional(),
      leftWidth: length.optional(),
      color: color.optional(),
      style: z.enum(BORDER_STYLES).optional(),
      radius: length.optional(),
    })
    .optional(),

  /** 2.21 — the block's corners cut on the diagonal (see lib/shape.ts). */
  corners: cornerShapeSchema.optional(),
  /** 2.21 — clip what the block holds (a picture, a film) to its rounded or cut corners. */
  clip: z.boolean().optional(),
  /** 2.21 — the block as a panel: inset from the page's edges, in the panel colour and corners set in Appearance. */
  panel: z.boolean().optional(),
  /** 3.33 — on phones (≤768px): `off` is no panel there (full width, no colour or corners); or a side inset of its own. */
  panelMobile: z.enum(['off']).optional(),
  panelInsetMobile: length.optional(),
  /** 3.28 — wider than its place by this much on each side, from tablets up: a panel or a column reaching into the page's gutter. */
  bleed: z.string().trim().max(40).refine((v) => isLength(v), 'Not a valid CSS length').optional(),

  typography: z
    .object({
      heading: typeOverride.optional(),
      body: typeOverride.optional(),
      /** 3.6 — the small label over the section's heading, and its marker. */
      eyebrow: typeOverride.optional(),
      /** 3.6 — card and item titles (h3–h6), after `heading` so they can differ from the section's own. */
      subheading: typeOverride.optional(),
      /** 3.12 — the cards' small labels and "/01" numbers, apart from the section's eyebrow. */
      cardLabel: typeOverride.optional(),
      /** 3.26 — the cards' link lines ("Learn more", "Read more"), apart from the site's Card links role. */
      cardLink: typeOverride.optional(),
    })
    .optional(),

  /**
   * SC4 — plays once as the section scrolls into view. The section renders
   * visible; the effect is armed in the browser only when motion is allowed,
   * and never for anything already on screen.
   */
  /* 3.5 — `none` keeps a section still when the site gives every section an entrance. */
  reveal: z.enum([...REVEALS, 'none']).optional(),
  /** 3.28 — the entrance plays on each part in turn (headings, text, cards, list items, logos) rather than on the block as one piece. */
  revealItems: z.boolean().optional(),
  /** P3-C1 — milliseconds before the entrance plays, for sections that follow one another. */
  revealDelay: z.union([z.literal(100), z.literal(200), z.literal(300), z.literal(500), z.literal(800)]).optional(),

  /** P3-C2 — how the block answers the pointer; `tilt` leans towards it. */
  hover: z.enum(HOVER_EFFECTS).optional(),

  /** 3.0 — a glitch on the heading text (noise, psycho, split). */
  glitch: glitchStyle.optional(),

  /** 3.8 — how far this section's heading runs before it wraps; the site's (Appearance) when unset. */
  titleWidth: length.optional(),
  /** 3.37 — that width on tablets and on phones; each unset keeps the wider screen's. */
  titleWidthTablet: length.optional(),
  titleWidthMobile: length.optional(),
  /** 3.12 — the section no wider than this, centred: a document card on a wide page. */
  maxWidth: length.optional(),
  /** 3.33 — where a section narrower than its place sits (unset, centred), and its width on phones. */
  maxWidthAlign: z.enum(['start', 'center', 'end']).optional(),
  maxWidthMobile: length.optional(),

  /** P3-C3 — shape dividers along the top and bottom edges. */
  shapeTop: dividerShape.optional(),
  shapeBottom: dividerShape.optional(),

  /** P3-C5 — stays in view while its row, or the page, scrolls past. */
  sticky: z.boolean().optional(),

  /** 2.19 (T31) — the site's alternate palette on this section, every colour at once. */
  scheme: z.enum(['alt', 'alt2']).optional(),
  /** P3-C5 — the page settles on this block when scrolling stops near it. */
  snap: z.boolean().optional(),

  /**
   * P10-C — below this width the block's grid becomes a swipeable track.
   *
   * Three or four things across on a desktop, one at a time under a thumb on
   * a phone: the layout the design asks for, and the reason it is a *style*
   * rather than an option on six separate blocks. Every block with a grid in
   * it gets this, and a row gets it for its columns.
   *
   * CSS only — scroll-snap, which the browser drives. Nothing is hidden, so
   * every card stays in the DOM, in the tab order, and reachable by a screen
   * reader; focusing one scrolls it into view for free. A JavaScript carousel
   * that renders one slide at a time buys animation and pays for it in
   * everything above.
   */
  /**
   * The space between the items this block lays out.
   *
   * One value reaching every grid in the block, through an inherited custom
   * property — not the inline spacing inside it: an icon beside a word keeps
   * the distance it was drawn with, because that is not what anybody means
   * by "space between items".
   */
  gap: length.optional(),
  /** 3.13 — the space between items on tablets and on phones; each unset keeps the wider screen's. */
  gapTablet: length.optional(),
  gapMobile: length.optional(),

  /**
   * How fast this block animates, as a multiple of the drawn-in timings.
   *
   * A multiplier rather than a duration, because a block has several — a
   * hover at 150ms, an entrance at 600ms — and one duration for all of them
   * would flatten a deliberate difference. `1` is what is drawn today.
   */
  motion: z.number().min(0).max(5).optional(),

  /** 3.29 — `always`: a sliding row at every width, the desktop too. */
  swipeOn: z.enum([...STYLE_BREAKPOINTS, 'always']).optional(),
  /** 3.22 — how much of the width each card takes while swiping, in %; unset is 84, so the next card peeks in. */
  swipeWidth: z.number().int().min(20).max(100).optional(),
  /** 3.28 — each card's share on tablets and on phones, over the one above. */
  swipeWidthTablet: z.number().int().min(20).max(100).optional(),
  swipeWidthMobile: z.number().int().min(20).max(100).optional(),
  /** 3.37 — each card's width as a length (e.g. 400px), over the share; and on tablets and phones. */
  swipeCardWidth: length.optional(),
  swipeCardWidthTablet: length.optional(),
  swipeCardWidthMobile: length.optional(),
  /**
   * 3.22 — ‹ › buttons for the swipe: none (unset, as before), under the cards
   * on the right, or either side of them. Hidden when the cards fit. 3.43 —
   * `aboveRight`: side by side over the row's top right corner, out of the
   * page's flow, in the room the block above already leaves.
   */
  swipeArrows: z.enum(['none', 'belowRight', 'sides', 'aboveRight']).optional(),
  /** 3.33 — `none`: phones swipe without the buttons, wider screens keep them. */
  swipeArrowsMobile: z.enum(['none']).optional(),
  /** 3.28 — those buttons in circles (unset, as before) or as bare chevrons, and their box in px. */
  swipeArrowLook: z.enum(['circle', 'plain']).optional(),
  swipeArrowBox: z.number().int().min(20).max(80).optional(),
  /** 3.37 — the side buttons' distance in from the row's ends (unset 6px); and on tablets and phones. 3.43 — the buttons above: theirs in from the row's right end (unset 0). */
  swipeArrowInset: length.optional(),
  swipeArrowInsetTablet: length.optional(),
  swipeArrowInsetMobile: length.optional(),
  /** 3.43 — the buttons above the row: the space between them and the row's top (unset 10px); and on tablets and phones. */
  swipeArrowLift: length.optional(),
  swipeArrowLiftTablet: length.optional(),
  swipeArrowLiftMobile: length.optional(),
  /** 3.29 — an arrow out of sight at its end (unset, dimmed, as before); the arrows filled in the main button's colours. */
  swipeArrowEnds: z.enum(['dim', 'hide']).optional(),
  swipeArrowFill: z.enum(['surface', 'primary']).optional(),
  /** 3.34 — held at the top while vertical scrolling runs its first sliding row from the first card to the last; see `scrollPinSchema`. */
  scrollPin: scrollPinSchema.optional(),

  /** Hidden at these widths and below — how visibility was stored before 2.19; still read. */
  hideOn: z.array(z.enum(STYLE_BREAKPOINTS)).max(3).optional(),
  /**
   * 2.19 (T32) — hidden on exactly these tiers, each on its own: a block can
   * show on phones only. Wins over `hideOn`, which the editor replaces with
   * this the first time visibility is changed.
   */
  hideAt: z.array(z.enum(VISIBILITY_TIERS)).max(4).optional(),

  /**
   * 3.15 — this section's buttons on phones (≤768px): `fit`, stacked and each
   * as wide as its label; `full`, the width of the column with the label at
   * the start and the arrow at the end. Unset is the block's own (most
   * stretch to fill the row).
   */
  buttonsMobile: z.enum(['fit', 'full']).optional(),

  /**
   * 3.28 — this section's own button colours, over the theme's: the main and
   * the outline button, at rest and under the pointer. A hover left empty
   * follows the theme's; set it to the resting colour for no change.
   */
  buttonColors: z
    .object({
      primary: sectionButtonColors.optional(),
      outline: sectionButtonColors.optional(),
    })
    .optional(),
  /** 3.37 — the same on phones (≤768px); each colour unset keeps the one above. */
  buttonColorsMobile: z
    .object({
      primary: sectionButtonColors.optional(),
      outline: sectionButtonColors.optional(),
    })
    .optional(),

  /** Kept out of the render entirely, without being deleted. */
  disabled: z.boolean().optional(),

  /**
   * Classes of your own, for the custom CSS to aim at.
   *
   * The vocabulary above is closed on purpose, and this is the deliberate
   * door out of it: a name here plus a rule in the page's or the site's
   * custom CSS. Space-separated, letters, digits, dashes and underscores —
   * enough to be a class name, not enough to close the attribute or start
   * another one.
   */
  className: z
    .string()
    .trim()
    .max(120)
    .regex(/^[A-Za-z_-][A-Za-z0-9_ -]*$/, 'Letters, digits, dashes and underscores; separate several with spaces')
    .optional(),

  /** Anchor target. Not a styling hook — the vocabulary above is closed. */
  anchorId: z
    .string()
    .max(60)
    .regex(/^[A-Za-z][A-Za-z0-9_-]*$/, 'Must start with a letter; letters, digits, - and _ only')
    .optional(),
});

export type BlockStyle = z.infer<typeof blockStyleSchema>;

/* ── Text tags ────────────────────────────────────────────────────────────────
   "Is this heading text or plain text?" — the choice WPBakery's Heading element
   exposes as `heading_type`. Every block that renders a title accepts one, and
   defaults to the tag it has always used, so existing content is untouched.
   ──────────────────────────────────────────────────────────────────────────── */

export const TEXT_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'div'] as const;
export type TextTag = (typeof TEXT_TAGS)[number];

export const textTagSchema = z.enum(TEXT_TAGS);

export const TEXT_TAG_LABELS: Record<TextTag, string> = {
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  h4: 'Heading 4',
  h5: 'Heading 5',
  h6: 'Heading 6',
  p: 'Paragraph',
  span: 'Inline text',
  div: 'Plain block',
};

export { BORDER_STYLES, BACKGROUND_SIZES, BACKGROUND_POSITIONS, BACKGROUND_REPEATS, FONT_STACKS };
