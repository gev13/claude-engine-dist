import { z } from 'zod';
import { SIMPLE_LENGTH, isLength, isUsableLength } from './lengthGrammar';

export { isLength, isUsableLength };
import { blogSchema } from './blog';
import { careersLookSchema } from './careersLook';
import { chromeSchema } from './chrome';
import { cornerShapeSchema } from './shape';
import { FONT_CATALOGUE, type CatalogueRole } from './fontCatalogue';
import { BRAND_STACKS, FONT_STACKS } from './fontStacks';

/** The entrances a section can play as it scrolls into view (SC4); blockStyle's REVEALS is this list. */
export const SECTION_REVEALS = ['fade', 'rise', 'zoom', 'left', 'right', 'blur', 'fadeSlow'] as const;

/* ═══════════════════════════════════════════════════════════════════════════
   Global theme
   ───────────────────────────────────────────────────────────────────────────
   The site's design tokens, editable from Appearance in the admin and stored
   as a single `theme` row in the settings table.

   Two rules govern everything in this file.

   1. The defaults below reproduce the mockup values exactly. A site with no
      saved theme renders identically to one that never had this feature, so
      turning the theme on changes nothing until somebody edits it.

   2. Every value here is interpolated into a <style> element. A value that is
      not validated is a CSS injection, so each field is constrained by an
      allowlist or a strict pattern — never by a "looks fine" string check.
      `themeToCss` validates a second time at render, and drops anything that
      does not pass rather than emitting it.
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── Value grammars ───────────────────────────────────────────────────────── */

/**
 * Colours: hex, or an rgb/rgba/hsl/hsla function whose arguments are numbers,
 * percentages and separators only. Deliberately excludes url(), var() and
 * anything that could carry a declaration terminator.
 */
const COLOR_PATTERN =
  /^(#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|(?:rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/deg-]+\))$/;

/* 3.38 — the length grammar lives in lengthGrammar.ts, shared with the files this one imports. */

/** Line height: unitless ratio (1.62) or a length (24px). */
const LINE_HEIGHT_PATTERN = new RegExp(`^(?:\\d*\\.?\\d+|${SIMPLE_LENGTH})$`);

/** The two keywords a button or border legitimately needs. */
const COLOR_KEYWORDS = new Set(['transparent', 'currentColor']);

export function isColor(value: string): boolean {
  const trimmed = value.trim();
  return COLOR_KEYWORDS.has(trimmed) || COLOR_PATTERN.test(trimmed);
}


/**
 * A bare number means pixels.
 *
 * Typing `56` in a padding field is what everybody does, and it used to be
 * accepted, stored, and emitted as `padding-top: 56` — which is not valid CSS,
 * so the browser dropped the declaration and the padding simply never
 * appeared. Nothing said why.
 *
 * So a unitless number is completed to `px` here, at the schema, which means
 * values already saved as `56` start working on the next render rather than
 * needing to be typed again. Zero keeps its unit optional, because `0` is
 * legal CSS on its own.
 */
export function normaliseLength(value: string): string {
  const trimmed = value.trim();
  if (!/^-?\d*\.?\d+$/.test(trimmed)) return trimmed;
  return Number(trimmed) === 0 ? '0' : `${trimmed}px`;
}


/** 3.33 — a box shadow: offsets, a blur, an optional spread, a colour. */
const SHADOW_PATTERN = /^-?\d{1,3}(?:px)?\s+-?\d{1,3}(?:px)?\s+\d{1,3}(?:px)?(\s+-?\d{1,3}px)?\s+(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/deg-]+\))$/i;
export function isShadow(value: string): boolean {
  return SHADOW_PATTERN.test(value.trim());
}

export function isLineHeight(value: string): boolean {
  return LINE_HEIGHT_PATTERN.test(value.trim());
}

const color = z.string().trim().refine(isColor, 'Not a valid colour');
const length = z.string().trim().transform(normaliseLength).refine(isLength, 'Not a valid CSS length');
const lineHeight = z.string().trim().refine(isLineHeight, 'Not a valid line height');

/* ── Font families ────────────────────────────────────────────────────────────
   An allowlist, not a free-text family name. The fonts are self-hosted and
   subset so that the CSP needs no third-party origin and the LCP budget holds;
   letting an editor name an arbitrary Google font would quietly break both.
   Adding a face means adding it to public/fonts, to fonts.css, and here.
   ──────────────────────────────────────────────────────────────────────────── */

export { BRAND_STACKS, FONT_STACKS } from './fontStacks';

export type FontKey = string;

export const FONT_LABELS: Record<FontKey, string> = {
  display: 'Bricolage Grotesque (display)',
  sans: 'Archivo (body)',
  mono: 'JetBrains Mono (labels)',
  system: 'System sans',
  serif: 'Serif',
  ...Object.fromEntries(FONT_CATALOGUE.map((f) => [f.key, f.family])),
};

/** What each face is for, so a picker can group fifty of them usefully. */
export const FONT_ROLES: Record<FontKey, CatalogueRole> = {
  display: 'display',
  sans: 'sans',
  mono: 'mono',
  system: 'sans',
  serif: 'serif',
  ...Object.fromEntries(FONT_CATALOGUE.map((f) => [f.key, f.role])),
};

/** The five the engine ships with, which need no download. */
export const BRAND_KEYS = Object.keys(BRAND_STACKS) as FontKey[];

/**
 * A face, checked against the list rather than typed.
 *
 * It is interpolated into a `<style>` element, so it stays an allowlist —
 * the list is simply longer now, and generated.
 */
const fontKey = z.string().refine((value) => value in FONT_STACKS, 'Not a font this site has');

/* ── Typography ───────────────────────────────────────────────────────────── */

export const TYPE_ROLES = ['body', 'lede', 'eyebrow', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'footerTitle', 'cardLink', 'footerText', 'footerSocial', 'footerBottom'] as const;
export type TypeRole = (typeof TYPE_ROLES)[number];

export const TYPE_ROLE_LABELS: Record<TypeRole, string> = {
  body: 'Body text',
  lede: 'Lede / pull quote',
  eyebrow: 'Eyebrow label',
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  h4: 'H4',
  h5: 'H5',
  h6: 'H6',
  label: 'Labels (chips, meta, small captions)',
  footerTitle: 'Footer column titles',
  cardLink: 'Card links (Learn more, Read more)',
  footerText: 'Footer links, contacts and bottom row',
  footerSocial: 'Footer social names (Fb. / Ig.)',
  footerBottom: 'Footer bottom row (copyright, legal links)',
};

/**
 * 3.22 — the three label roles. Unlike the others they have no single value
 * to fall back to: every small label was drawn with a size and tracking of
 * its own, so each stylesheet rule reads `var(--he-label-size, <its own>)`
 * and an unset role leaves every label exactly as it was. Footer column
 * titles and card links read their own role first, then Labels.
 */
export const LABEL_ROLES = ['label', 'footerTitle', 'cardLink', 'footerText', 'footerSocial', 'footerBottom'] as const;

/** The custom-property stem of a role: `footerTitle` → `footer-title`. */
export function roleVar(role: TypeRole): string {
  return role.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

/**
 * Breakpoints, widest first. These are max-widths: `tablet` styles apply at
 * 1024px and below. They mirror the Tailwind breakpoints the components
 * already use, so a theme override and a utility class never disagree.
 *
 * Four tiers in all: the base values are the large desktop (wider than
 * 1440px), then these three. The key stays `laptop` because it is stored in
 * saved themes and page styles; only the label changed.
 */
export const BREAKPOINTS = [
  { key: 'laptop', label: 'Desktop', maxWidth: 1440 },
  { key: 'tablet', label: 'Tablet', maxWidth: 1024 },
  { key: 'mobile', label: 'Mobile', maxWidth: 768 },
] as const;

/** What each tier is called in the admin, base included. */
export const TIER_LABELS = {
  base: 'Large desktop',
  laptop: 'Desktop',
  tablet: 'Tablet',
  mobile: 'Mobile',
} as const;

export type BreakpointKey = (typeof BREAKPOINTS)[number]['key'];

const typeStyle = z.object({
  family: fontKey.optional(),
  size: length.optional(),
  weight: z.enum(['100', '200', '300', '400', '500', '600', '700', '800', '900']).optional(),
  style: z.enum(['normal', 'italic']).optional(),
  color: color.optional(),
  transform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
  decoration: z.enum(['none', 'underline', 'line-through']).optional(),
  lineHeight: lineHeight.optional(),
  letterSpacing: length.optional(),
});

export type TypeStyle = z.infer<typeof typeStyle>;

/** Per breakpoint only the values worth re-stating responsively. */
const adaptiveTypeStyle = z.object({
  size: length.optional(),
  lineHeight: lineHeight.optional(),
  letterSpacing: length.optional(),
});

export type AdaptiveTypeStyle = z.infer<typeof adaptiveTypeStyle>;

const typeRoleSchema = z.object({
  base: typeStyle.optional(),
  laptop: adaptiveTypeStyle.optional(),
  tablet: adaptiveTypeStyle.optional(),
  mobile: adaptiveTypeStyle.optional(),
});

export type TypeRoleSettings = z.infer<typeof typeRoleSchema>;

/* ── Buttons ──────────────────────────────────────────────────────────────── */

export const BUTTON_VARIANTS = ['primary', 'outline', 'ghost'] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];

export const BUTTON_VARIANT_LABELS: Record<ButtonVariant, string> = {
  primary: 'Primary (filled)',
  outline: 'Outline',
  ghost: 'Ghost (text only)',
};

/** 3.13 — a button's geometry on one screen tier. */
const buttonTier = z.object({
  paddingX: length.optional(),
  paddingY: length.optional(),
  fontSize: length.optional(),
});

const buttonStyle = z.object({
  background: color.optional(),
  text: color.optional(),
  border: color.optional(),
  /** Kept separate from the colour so a variant's geometry stays deliberate. */
  borderWidth: length.optional(),
  hoverBackground: color.optional(),
  hoverText: color.optional(),
  hoverBorder: color.optional(),
  /** 3.9 — the arrow's colour, when it should differ from the label's. */
  arrow: color.optional(),
});

/* ── The theme ────────────────────────────────────────────────────────────── */

const palette = z.object({
  background: color.optional(),
  surface: color.optional(),
  surfaceRaised: color.optional(),
  textPrimary: color.optional(),
  textBody: color.optional(),
  textMuted: color.optional(),
  primary: color.optional(),
  primaryHover: color.optional(),
  primarySoft: color.optional(),
  hairline: color.optional(),
  rule: color.optional(),
  link: color.optional(),
  linkHover: color.optional(),
  selection: color.optional(),
});

export type Palette = z.infer<typeof palette>;

/** The three family variables, any of which a language may override. */
const localeFontSchema = z.object({
  display: fontKey.optional(),
  sans: fontKey.optional(),
  mono: fontKey.optional(),
  /**
   * 3.35 — one face for every text on this language's pages: headings, body,
   * every block's own face, header, menus, buttons, forms, cards, footer and
   * the cookie notice. Code, `pre`, `kbd` and `samp` keep theirs; weights,
   * sizes and spacing stay as set.
   */
  all: fontKey.optional(),
});

/* ═══════════════════════════════════════════════════════════════════════════
   Meaning colours, which are not the brand
   ───────────────────────────────────────────────────────────────────────────
   Open, closed, warning, a star, a line on a chart. These were written into
   the stylesheets as literals, which was the right instinct and the wrong
   mechanism: a "success" green that follows a brand accent stops meaning
   success, so they must not simply become the palette — but a site whose own
   colours fight them had no recourse at all.

   So they are their own group, with the drawn-in values as defaults. A site
   that changes nothing gets exactly what it has today; a site that needs its
   amber to be a different amber can say so, without any of this being wired
   to the accent.
   ═══════════════════════════════════════════════════════════════════════════ */
export const STATUS_DEFAULTS = {
  success: '#3fb37f',
  warning: '#e0a030',
  danger: '#e05a4f',
  rating: '#f2b01e',
} as const;

/* The first follows the brand accent, the rest are fixed — read from
   `library-widgets.css`, where they are declared. */
export const CHART_DEFAULTS = ['#d94f2b', '#4a93d9', '#e0a030', '#3fb37f', '#9b6ad8', '#d85a9b'] as const;

const statusPalette = z.object({
  /** Open now, a success notice. */
  success: color.optional(),
  warning: color.optional(),
  /** Closed, a danger notice. */
  danger: color.optional(),
  /** The filled half of a star rating. */
  rating: color.optional(),
});

export type StatusPalette = z.infer<typeof statusPalette>;

export const themeSchema = z.object({
  colors: palette.optional(),

  /**
   * The second palette a visitor can switch to when the light/dark switch is
   * on (GL6). Only the colours that differ need setting; the rest inherit.
   */
  colorsAlt: palette.optional(),
  /** 3.22 — a third palette a page or a section can take (a light section and a black project page, each its own). */
  colorsAlt2: palette.optional(),

  /** Header, menus, footer and site-wide features — see src/lib/chrome.ts. */
  chrome: chromeSchema.optional(),

  /** The blog's list and post layouts — see src/lib/blog.ts. */
  blog: blogSchema.optional(),
  /** 3.29 — the careers pages' look (lib/careersLook.ts). */
  careers: careersLookSchema.optional(),

  /**
   * The text sizes inside blocks.
   *
   * Separate from the `body` type role, which governs prose generally: these
   * are the sizes the block components were drawn with, and they are
   * deliberately not pointed at the body role, because doing so would move
   * every intro paragraph on every existing site by a pixel.
   */
  /** 3.37 — `body`: the paragraphs of bands, panels and sections' own text (drawn 17px, 16px on phones); `card`: a card's words — pictures with text over them, their bullet points, post card excerpts (drawn 15px). Each unset keeps the drawn size. */
  blockText: z
    .object({ lead: length.optional(), text: length.optional(), small: length.optional(), body: length.optional(), card: length.optional() })
    .optional(),
  /** 3.13 — the same on phones; each unset keeps the size above. */
  blockTextMobile: z
    .object({ lead: length.optional(), text: length.optional(), small: length.optional(), body: length.optional(), card: length.optional() })
    .optional(),

  /**
   * Site-wide spacing between the items a block lays out, and how fast
   * everything animates.
   *
   * Both are the same shape as the per-block controls in the Design tab and
   * are overridden by them. Unset means each block keeps the value it was
   * drawn with — which is why this is not a number with a default: a single
   * gap for every block would flatten spacing that differs on purpose.
   */
  motion: z.number().min(0).max(5).optional(),
  /**
   * 3.5 — the entrance every top-level section plays as it scrolls into view,
   * unless it chooses its own (or "none") in its Design tab. Unset: only the
   * sections that ask for one move, as before.
   */
  reveal: z.enum(SECTION_REVEALS).optional(),
  /**
   * 3.16 — with `reveal`: each part of a section enters on its own —
   * headings, text, cards, list items, pictures, buttons — instead of the
   * section as one piece; parts arriving together follow one another.
   */
  revealItems: z.boolean().optional(),
  /** 3.33 — the footer enters too, as the sections do. */
  revealFooter: z.boolean().optional(),
  /**
   * 3.28 — how every entrance moves: how far a rise travels, how long and with
   * what easing, where on the screen it starts (85 — when its top reaches 85%
   * of the screen's height), and whether it plays again each time it comes
   * back into view. The slow fade's own length. Each unset keeps the drawn one.
   */
  entrance: z
    .object({
      distance: length.optional(),
      duration: z.number().int().min(0).max(3000).optional(),
      easing: z.enum(['soft', 'ease', 'easeOut', 'easeInOut', 'linear']).optional(),
      start: z.number().int().min(50).max(100).optional(),
      replay: z.boolean().optional(),
      slowDuration: z.number().int().min(0).max(5000).optional(),
    })
    .optional(),
  gap: length.optional(),
  /** 3.13 — the site's space between items on tablets and on phones. */
  gapTablet: length.optional(),
  gapMobile: length.optional(),

  /** Meaning colours — open, closed, warning, stars. Not the brand palette. */
  status: statusPalette.optional(),

  /**
   * The six series colours a chart cycles through.
   *
   * An array rather than six fields: their *order* is what a reader follows
   * between the chart and its legend, and six named fields would let somebody
   * set the fourth without ever seeing the first three.
   */
  chart: z.array(color).max(6).optional(),

  linkUnderline: z.boolean().optional(),

  /**
   * The typeface each language uses, when one face cannot draw them all.
   *
   * Package 8 said "no per-locale theme — one design, three languages", and
   * that still holds for the palette and the layout. A typeface is the
   * exception, because a face that has no Armenian glyphs is not a design
   * choice being overridden: it is a page rendering in whatever the reader's
   * device happened to substitute. This narrows the rule rather than breaking
   * it — only the three family variables move, and only per language.
   *
   * Keyed by locale; a language with no entry uses the site's own fonts.
   */
  localeFonts: z.record(z.string().trim().min(2).max(5), localeFontSchema).optional(),
  /**
   * 3.38 — a catalogue face's missing alphabets drawn from another face, by
   * key: `{ googleSansFlex: 'googleSans' }` gives Google Sans Flex the
   * Cyrillic, Greek and Armenian of Google Sans, wherever it is named.
   */
  fontFill: z
    .record(
      z.string().refine((key) => FONT_CATALOGUE.some((f) => f.key === key), 'Not a font in the catalogue'),
      z.string().refine((key) => FONT_CATALOGUE.some((f) => f.key === key), 'Not a font in the catalogue'),
    )
    .refine((value) => Object.keys(value).length <= 8, 'At most eight')
    .optional(),
  /** 3.33 — a language with longer words: its headings' scale (1 is as drawn), on phones too, and hyphens at line ends. */
  localeTypography: z
    .record(
      z.string().trim().min(2).max(5),
      z.object({
        headingScale: z.number().min(0.4).max(1.2).optional(),
        headingScaleMobile: z.number().min(0.4).max(1.2).optional(),
        hyphens: z.boolean().optional(),
        /** 3.39 — whole words in this language (see `wholeWords`). */
        wholeWords: z.boolean().optional(),
      }),
    )
    .optional(),
  /**
   * 3.39 — whole words, in every language: headings, labels, titles, buttons
   * and the header, menu and footer links never break inside a word; one
   * still wider than its box is drawn smaller, just enough, rather than cut.
   * The footer's link columns on phones are never narrower than their
   * longest word. Unset, nothing changes.
   */
  wholeWords: z.boolean().optional(),

  typography: z
    .object(
      Object.fromEntries(TYPE_ROLES.map((r) => [r, typeRoleSchema.optional()])) as {
        [K in TypeRole]: z.ZodOptional<typeof typeRoleSchema>;
      },
    )
    .optional(),

  buttons: z
    .object({
      radius: length.optional(),
      paddingX: length.optional(),
      paddingY: length.optional(),
      fontSize: length.optional(),
      letterSpacing: length.optional(),
      transform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
      primary: buttonStyle.optional(),
      outline: buttonStyle.optional(),
      ghost: buttonStyle.optional(),
      /** 2.21 — the buttons' own face; unset is the label face. */
      font: fontKey.optional(),
      /** 2.21 — a soft light round the primary button, in its own colour and size. */
      glow: z.object({ color: color.optional(), size: z.number().int().min(0).max(60).optional() }).optional(),
      /** 2.21 — a button's arrow inline (as before), or in a compartment of its own behind a thin divider. */
      icon: z.enum(['inline', 'cell']).optional(),
      /** 3.13 — padding and label size per screen tier, over the values above; each unset keeps the wider tier's. */
      laptop: buttonTier.optional(),
      tablet: buttonTier.optional(),
      mobile: buttonTier.optional(),
      /** 3.8 — the line before a compartmented arrow: soft (1px, faded, as before) or solid (2px, the label's colour). */
      divider: z.enum(['soft', 'solid']).optional(),
      /** 3.8 — the label's weight. */
      weight: z.enum(['400', '500', '600', '700']).optional(),
      /** 2.22 — a "Read more" link's arrow as it is, or on a small circle; (3.6) or none. */
      more: z.enum(['arrow', 'circle', 'none']).optional(),
      /** 3.17.1 — the "Read more" links' weight; unset is each block's own. */
      moreWeight: z.enum(['400', '500', '600', '700', '800']).optional(),
      /** 3.6 — the buttons' arrow pointing right (as drawn) or up and to the right. */
      arrow: z.enum(['right', 'diagonal']).optional(),
      /** 3.28 — the buttons' arrow drawn in a line (as before) or with a solid head; its size; the space before it; under the pointer it stays (as before) or slides out and back in. */
      arrowStyle: z.enum(['stroke', 'filled']).optional(),
      arrowSize: length.optional(),
      /** 3.37 — the arrow's line thickness (in its own 24-unit drawing; the buttons draw 2.4). */
      arrowStroke: z.number().min(0.5).max(4).optional(),
      /** 3.38.2 — the arrow's line in screen pixels, whatever its size (a non-scaling stroke); wins over `arrowStroke`. */
      arrowLine: z.number().min(0.5).max(4).optional(),
      arrowGap: length.optional(),
      /** 3.38.4 — `turn`: a diagonal arrow (↗) turns to point right (→) under the pointer and on keyboard focus. */
      arrowHover: z.enum(['none', 'slide', 'turn']).optional(),
      /** 3.38.4 — with `turn`: the turned arrow's size against its drawing; unset, 1.3, the size the diagonal is drawn at. */
      arrowTurnScale: z.number().min(0.5).max(3).optional(),
      /** 3.28 — "Text" buttons under the pointer: their colour, and the line under them (unset, shown). */
      textHoverColor: color.optional(),
      textUnderline: z.boolean().optional(),
      /** 3.28 — the large size: its height, side padding and text size; each unset keeps the drawn proportions. */
      large: z.object({ height: length.optional(), paddingX: length.optional(), fontSize: length.optional() }).optional(),
    })
    .optional(),

  /**
   * 2.21 — corners, per kind of element: rounded (as before) or cut on the
   * diagonal. See lib/shape.ts.
   */
  shape: z
    .object({
      cards: cornerShapeSchema.optional(),
      buttons: cornerShapeSchema.optional(),
      inputs: cornerShapeSchema.optional(),
      chips: cornerShapeSchema.optional(),
      images: cornerShapeSchema.optional(),
    })
    .optional(),

  /**
   * 2.21 — what a section marked *Panel* in its Design tab looks like: inset
   * from the page's edges, its own colour, its own corners. The page around
   * the panels is the page colour.
   */
  panel: z
    .object({
      inset: length.optional(),
      gap: length.optional(),
      background: color.optional(),
      shape: cornerShapeSchema.optional(),
      /** 3.3 — a panel's content in line with the content outside it, the inset taken from its own padding. */
      alignContent: z.boolean().optional(),
    })
    .optional(),

  /** 2.21 — the small line that opens a section: its marker and the marker's colour. */
  eyebrow: z
    .object({
      marker: z.enum(['rule', 'dot', 'none']).optional(),
      markerColor: color.optional(),
    })
    .optional(),

  /** 2.21 — the header's links. Unset is mono, 11px, capitals, as before. */
  nav: z
    .object({
      font: fontKey.optional(),
      size: length.optional(),
      weight: z.enum(['300', '400', '500', '600', '700']).optional(),
      transform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
      letterSpacing: length.optional(),
      gap: length.optional(),
      color: color.optional(),
      activeColor: color.optional(),
      /** 3.29 — the current page's link underlined, in the header and in the open menu; the line's distance below the words. */
      activeUnderline: z.boolean().optional(),
      underlineOffset: length.optional(),
    })
    .optional(),

  layout: z
    .object({
      containerWidth: length.optional(),
      /** 3.22 — the content column on each narrower tier; each unset keeps the wider tier's (86vw on desktop, 100% on phones). */
      containerWidthLaptop: length.optional(),
      containerWidthTablet: length.optional(),
      containerWidthMobile: length.optional(),
      gutter: length.optional(),
      radius: length.optional(),
      /** 3.1 — how wide a section's heading may run before it wraps (e.g. 820px or 32ch); unset keeps each block's own. */
      titleWidth: length.optional(),
      /** 3.1 — the thin line under each section and above the footer; unset (or true) keeps them. */
      sectionRules: z.boolean().optional(),
      /** 3.8 — headings balanced across their lines (as before) or filling each line before wrapping, as a layout tool would. */
      titleWrap: z.enum(['balance', 'wrap']).optional(),
      /** 3.8 — the space between a section's heading and its introduction, and how wide the introduction runs. */
      introGap: length.optional(),
      introWidth: length.optional(),
      /** 3.15 — phones (≤768px): the space from the screen's edges to the content; unset is 20px. */
      gutterMobile: length.optional(),
      /** 3.15 — phones: the space between one section and the next; unset is each block's own padding. */
      sectionGapMobile: length.optional(),
      /** 3.17 — phones: the space under the first section (the hero), when it should differ. */
      firstGapMobile: length.optional(),
      /** 3.15 — phones: the space between a section's parts — heading, intro, list — and between its cards. */
      itemGapMobile: length.optional(),
      /** 3.28 — the Text block's space above its words: always (unset, as before) or only under a heading. */
      proseTop: z.enum(['always', 'heading']).optional(),
      /** 3.23 — blocks inside a row's column lose their band's own space above and below, as the classic blocks always did. */
      nestedFlush: z.boolean().optional(),
      /** 3.23 — the space between an eyebrow and the heading under it (e.g. 12px); unset is each block's own (28px). */
      eyebrowGap: length.optional(),
      /** 3.36 — on the tiers given, at least this much space between a heading and paragraph text right after it; a larger space stays. */
      headingSpace: z
        .object({
          min: length,
          at: z.array(z.enum(['base', 'laptop', 'tablet', 'mobile'])).max(4),
        })
        .optional(),
    })
    .optional(),

  /** 3.23 — the numbered pages under a list: circles (as before) or rounded squares, the current page's colours, the face. */
  pager: z
    .object({
      shape: z.enum(['circle', 'square']).optional(),
      activeBackground: color.optional(),
      activeText: color.optional(),
      border: color.optional(),
      font: z.enum(['mono', 'body']).optional(),
    })
    .optional(),

  /** 3.26 — rich text (posts, rich-text blocks): its size, heading scale, spacing and lists. Unset draws it as before. */
  richText: z
    .object({
      /** The size and line height: its own 17px / 1.72 (unset) or the body role's. */
      text: z.enum(['own', 'body']).optional(),
      /** h2 and h3 as a share of the theme's: 0.85 and 0.9 (unset); 1 is exactly the theme's. */
      headingScale: z.number().min(0.5).max(1.5).optional(),
      /** The space between paragraphs, e.g. 1.35em. */
      paragraphGap: length.optional(),
      /** The space above an h2 or h3, above an h4, and after any of them. */
      headingTop: length.optional(),
      subheadingTop: length.optional(),
      headingBottom: length.optional(),
      /** 3.28 — the space above headings on phones (≤768px), over the two above. */
      headingTopMobile: length.optional(),
      subheadingTopMobile: length.optional(),
      /** 3.30 — h2 and h3 in a type of their own rather than the theme's h2/h3: the text's face or the headings', a size (over the scale), weight, line height, spacing and colour. */
      headingFont: z.enum(['body', 'display']).optional(),
      headingSize: length.optional(),
      headingWeight: z.enum(['300', '400', '500', '600', '700', '800']).optional(),
      headingLine: lineHeight.optional(),
      headingTracking: length.optional(),
      headingColor: color.optional(),
      /** Bullet lists: a short dash (unset), a disc, or nothing; their indent and the space between items. */
      listMarker: z.enum(['dash', 'disc', 'none']).optional(),
      /** 3.38.2 — the marker's size (a dash's length, a disc's width) and colour; unset, as drawn in the accent. A disc with a size is drawn as a dot, centred on the first line. */
      listMarkerSize: length.optional(),
      listMarkerColor: color.optional(),
      listIndent: length.optional(),
      listGap: length.optional(),
    })
    .optional(),

  /** 3.24 — text links under the pointer (header, footer, card links, the menu's sub-links): their colour only (as before), an underline, or a line that sweeps out and back in. */
  links: z
    .object({
      hover: z.enum(['color', 'underline', 'sweep']).optional(),
      /** The line's thickness, e.g. 0.18em; unset is a hairline. */
      lineWidth: length.optional(),
      /** 3.28 — the hover per area; each unset follows the one above. `none` is the area's own colour change only.
          The footer's contact links take a line only when theirs is set. */
      areas: z
        .object({
          header: z.enum(['none', 'underline', 'sweep']).optional(),
          menu: z.enum(['none', 'underline', 'sweep']).optional(),
          footer: z.enum(['none', 'underline', 'sweep']).optional(),
          contacts: z.enum(['none', 'underline', 'sweep']).optional(),
          body: z.enum(['none', 'underline', 'sweep']).optional(),
        })
        .optional(),
    })
    .optional(),

  /** 3.2 — the fill, edge and text of every text field and every unchosen choice chip. */
  fields: z
    .object({
      background: color.optional(),
      border: color.optional(),
      text: color.optional(),
      /** 3.27 — a one-line field's height, every field's corners and side padding, a text box's height. */
      height: length.optional(),
      radius: length.optional(),
      paddingInline: length.optional(),
      textareaHeight: length.optional(),
      /** 3.33 — frosted fields (blur behind, px) and a shadow under them. */
      blur: z.number().int().min(0).max(40).optional(),
      shadow: z.string().trim().max(120).refine(isShadow, 'Such as 0 4px 20px rgba(0,0,0,0.1)').optional(),
      /** 3.37 — the placeholder's colour and letter spacing; a text box's corners (unset: `radius`), its padding at the top and its resize grip. Written by lib/fieldsCss.ts. */
      placeholder: color.optional(),
      placeholderTracking: length.optional(),
      textareaRadius: length.optional(),
      textareaPaddingTop: length.optional(),
      textareaResize: z.enum(['none', 'vertical']).optional(),
    })
    .optional(),

  brand: z
    .object({
      /** `mark` keeps the built-in placeholder mark; `image` uses the uploaded logo. */
      logoType: z.enum(['mark', 'image']).optional(),
      logoUrl: z.string().max(500).optional(),
      logoMobileUrl: z.string().max(500).optional(),
      logoHeight: length.optional(),
      logoHeightMobile: length.optional(),
      wordmark: z.string().max(60).optional(),
      showWordmark: z.boolean().optional(),
      faviconUrl: z.string().max(500).optional(),
    })
    .optional(),
});

export type Theme = z.infer<typeof themeSchema>;
export type ThemeInput = z.input<typeof themeSchema>;

/** An empty theme: every field unset, so every default in the CSS wins. */
export const emptyTheme: Theme = themeSchema.parse({});

/**
 * Parse a stored value. Like `parseBlock`, this never throws — a malformed
 * theme row degrades to the built-in design rather than taking the site down.
 */
export function parseTheme(value: unknown): Theme {
  const result = themeSchema.safeParse(value ?? {});
  return result.success ? result.data : emptyTheme;
}
