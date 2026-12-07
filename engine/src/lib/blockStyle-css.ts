import { BREAKPOINTS, FONT_STACKS, isColor, isUsableLength as isLength } from './theme';
import { TIER_RANGE } from './tierRange';
import { cutLegs, cutPolygon, hasCornerSizes, hasPhoneCorners, leafClip, leafRadii } from './shape';
import { FOCUS } from './pictureZoom';
import { UNIT_LENGTH_PATTERN } from './lengthGrammar';
import { type BlockStyle, type ColumnAlign, type ColumnJustify, type ColumnSticky, type ColumnOrder, type ColumnWidth, BG_POSITION, BG_SIZE, GRADIENT_ANGLES, GRADIENT_STOPS, type RowTracks, SECTION_VIDEO, type SpacingBox, type TypeOverride, isTrackList } from './blockStyle';

/* ═══════════════════════════════════════════════════════════════════════════
   Section style → CSS
   ───────────────────────────────────────────────────────────────────────────
   Pure, and unit-tested alongside the theme generator it mirrors.

   Each styled block gets one generated class, `.he-b-<id>`, so nothing is
   written as an inline style attribute: the same rules can then carry media
   queries, hover states and descendant selectors, and the CSP does not have to
   allow anything it does not already allow.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Ids come from the editor, so they are never trusted into a selector. */
export function isSafeBlockId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,64}$/.test(id);
}

function safe(value: string | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/[<>{};@\\]/.test(trimmed)) return null;
  return trimmed;
}

type Decl = [property: string, value: string];

function push(out: Decl[], property: string, value: string | undefined, check: (v: string) => boolean) {
  const clean = safe(value);
  if (clean && check(clean)) out.push([property, clean]);
}

const isKeyword = (allowed: readonly string[]) => (v: string) => allowed.includes(v);

const CSS_SIDE: Record<keyof SpacingBox, string> = {
  marginTop: 'margin-top',
  marginRight: 'margin-right',
  marginBottom: 'margin-bottom',
  marginLeft: 'margin-left',
  paddingTop: 'padding-top',
  paddingRight: 'padding-right',
  paddingBottom: 'padding-bottom',
  paddingLeft: 'padding-left',
};

function boxDecls(box: SpacingBox | undefined): Decl[] {
  if (!box) return [];
  const out: Decl[] = [];
  for (const [key, property] of Object.entries(CSS_SIDE) as [keyof SpacingBox, string][]) {
    push(out, property, box[key], isLength);
  }
  return out;
}

function backgroundDecls(style: BlockStyle): Decl[] {
  const out: Decl[] = [];
  const bg = style.background;
  if (!bg) return out;

  push(out, 'background-color', bg.color, isColor);

  // The image is a URL rather than a length or a colour, so it gets its own
  // check: same-origin path or a full http(s) URL, and nothing that could
  // close the url() and start a new declaration.
  const url = safe(bg.imageUrl);
  // 3.38 — a zoomed picture is drawn by its own layer (zoomedBackgroundCss); the section keeps its colour and a gradient under it.
  if (url && isBackgroundUrl(url) && zoomOf(bg.zoom) !== null) {
    const gradient = gradientValue(bg.gradient);
    if (gradient && bg.gradientLayer === 'under') out.push(['background-image', gradient]);
    return out;
  }
  if (url && isBackgroundUrl(url)) {
    const size = customSize(bg.sizeCustom) ?? (bg.size && ['cover', 'contain', 'auto'].includes(bg.size) ? bg.size : undefined);
    const position = customPosition(bg.positionCustom) ?? (bg.position && ['center', 'top', 'bottom', 'left', 'right'].includes(bg.position) ? bg.position : undefined);
    const repeat = bg.repeat && ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'].includes(bg.repeat) ? bg.repeat : undefined;
    const layered = layeredDecls(`url("${url}")`, size, position, repeat, bg.gradientLayer, gradientValue(bg.gradient));
    if (layered) out.push(...layered);
    else {
      out.push(['background-image', `url("${url}")`]);
      if (size) out.push(['background-size', size]);
      if (position) out.push(['background-position', position]);
      if (repeat) out.push(['background-repeat', repeat]);
    }
    push(out, 'background-attachment', bg.attachment, isKeyword(['scroll', 'fixed']));
  } else {
    const gradient = gradientValue(bg.gradient);
    if (gradient) {
      out.push(['background-image', gradient]);
      if (bg.gradient?.animate) {
        out.push(['background-size', '220% 220%']);
        out.push(['animation', 'he-grad 16s ease-in-out infinite alternate']);
      }
    }
  }

  return out;
}

const customSize = (v: string | undefined) => (v && BG_SIZE.test(v.trim()) ? v.trim() : undefined);
const customPosition = (v: string | undefined) => (v && BG_POSITION.test(v.trim()) ? v.trim() : undefined);

/**
 * 3.37 — a picture and a gradient in one background: the gradient under the
 * picture or over it, filling the section, while the picture keeps its own
 * size, place and repeat. Null without both, or without a layer asked for.
 */
function layeredDecls(image: string, size: string | undefined, position: string | undefined, repeat: string | undefined, layer: string | undefined, gradient: string | null): Decl[] | null {
  if (!gradient || (layer !== 'under' && layer !== 'over')) return null;
  const pic = { image, size: size ?? 'auto', position: position ?? '0% 0%', repeat: repeat ?? 'repeat' };
  const fill = { image: gradient, size: '100% 100%', position: '0% 0%', repeat: 'no-repeat' };
  const [top, bottom] = layer === 'over' ? [fill, pic] : [pic, fill];
  return [
    ['background-image', `${top.image},${bottom.image}`],
    ['background-size', `${top.size},${bottom.size}`],
    ['background-position', `${top.position},${bottom.position}`],
    ['background-repeat', `${top.repeat},${bottom.repeat}`],
  ];
}

function isBackgroundUrl(url: string): boolean {
  return /^(\/[A-Za-z0-9._~\-/%]*|https?:\/\/[A-Za-z0-9._~\-/%?=&:]+)$/.test(url) && !url.includes(')');
}

/** 3.33 — the background on phones; only what was set, so the rest stays the wider screen's. */
function mobileBackgroundDecls(style: BlockStyle): Decl[] {
  const bg = style.background;
  const m = bg?.mobile;
  if (!m) return [];
  const out: Decl[] = [];
  if (m.clear) out.push(['background-color', 'transparent'], ['background-image', 'none']);
  push(out, 'background-color', m.color, isColor);
  // 3.38 — a picture zoomed on phones is the layer's; the section's own background there is its colour and a gradient under it.
  if (!m.clear && zoomOf(m.zoom ?? bg?.zoom) !== null && phonePicture(style)) {
    const gradient = gradientValue(m.gradient ? { angle: bg?.gradient?.angle, ...m.gradient } : bg?.gradient);
    out.push(['background-image', gradient && bg?.gradientLayer === 'under' ? gradient : 'none']);
    return out;
  }
  const url = safe(m.imageUrl);
  const ownUrl = url && isBackgroundUrl(url) ? url : null;
  const size = customSize(m.sizeCustom) ?? (m.size && ['cover', 'contain', 'auto'].includes(m.size) ? m.size : undefined);
  const position = customPosition(m.positionCustom) ?? (m.position && ['center', 'top', 'bottom', 'left', 'right'].includes(m.position) ? m.position : undefined);
  // 3.37 — a gradient on phones, or a layered one whose picture or place changes there: the whole list again.
  const wide = safe(bg?.imageUrl);
  const picture = m.clear ? null : (ownUrl ?? (wide && isBackgroundUrl(wide) ? wide : null));
  // A phone gradient keeps the wider screen's direction unless it has its own.
  const gradient = gradientValue(m.gradient ? { angle: bg?.gradient?.angle, ...m.gradient } : bg?.gradient);
  if (!m.clear && (m.gradient || ((ownUrl || size || position) && picture && bg?.gradientLayer && gradient))) {
    if (picture) {
      const wideSize = customSize(bg?.sizeCustom) ?? (bg?.size && ['cover', 'contain', 'auto'].includes(bg.size) ? bg.size : undefined);
      const widePosition = customPosition(bg?.positionCustom) ?? (bg?.position && ['center', 'top', 'bottom', 'left', 'right'].includes(bg.position) ? bg.position : undefined);
      const repeat = bg?.repeat && ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'].includes(bg.repeat) ? bg.repeat : undefined;
      const layered = layeredDecls(`url("${picture}")`, size ?? wideSize, position ?? widePosition, repeat, bg?.gradientLayer, gradient);
      if (layered) return [...out, ...layered];
    } else if (gradient) return [...out, ['background-image', gradient]];
  }
  if (ownUrl) out.push(['background-image', `url("${ownUrl}")`]);
  if (size) out.push(['background-size', size]);
  if (position) out.push(['background-position', position]);
  return out;
}

const zoomOf = (z: unknown): number | null => (typeof z === 'number' && Number.isFinite(z) && z >= 100 && z <= 300 ? Math.round(z * 100) / 10000 : null);
const focusOf = (f: unknown): string | null => (typeof f === 'string' && FOCUS.test(f.trim()) ? f.trim() : null);
/** The picture a section shows on phones, checked; null for none. */
function phonePicture(style: BlockStyle): string | null {
  const bg = style.background;
  if (bg?.mobile?.clear) return null;
  const own = safe(bg?.mobile?.imageUrl);
  if (own && isBackgroundUrl(own)) return own;
  const wide = safe(bg?.imageUrl);
  return wide && isBackgroundUrl(wide) ? wide : null;
}

/**
 * 3.38 — a section's picture zoomed about a point: drawn on `.he-bgz`, a
 * layer the renderer adds only then, as `::before` (cover, anchored and
 * scaled at the focus) with a gradient laid over it as `::after`. The layer
 * clips; the section only gains a stacking context. On a tier without a zoom
 * (a zoom set for phones alone) the layer is not shown and the section draws
 * its picture as before.
 */
export function hasZoomedBackground(style: BlockStyle | undefined): boolean {
  const bg = style?.background;
  return Boolean(bg && (zoomOf(bg.zoom) !== null || zoomOf(bg.mobile?.zoom) !== null));
}
function zoomedBackgroundCss(root: string, style: BlockStyle): string {
  const bg = style.background;
  if (!bg || !hasZoomedBackground(style)) return '';
  const layer = `${root}>.he-bgz`;
  const parts = [`${root}{position:relative;isolation:isolate}`, `${layer}{position:absolute;inset:0;z-index:-2;overflow:hidden;pointer-events:none}`, `${layer}::before,${layer}::after{content:"";position:absolute;inset:0}`];
  const draw = (url: string | null, zoom: number | null, focus: string | null, over: string | null) =>
    url && zoom !== null
      ? `${layer}{display:block}${layer}::before{background:url("${url}") ${focus ?? '50% 50%'}/cover no-repeat;transform-origin:${focus ?? '50% 50%'};scale:${zoom}}${layer}::after{background:${over ?? 'none'}}`
      : `${layer}{display:none}`;
  const wideUrl = safe(bg.imageUrl);
  const over = (g: string | null) => (g && bg.gradientLayer === 'over' ? g : null);
  parts.push(draw(wideUrl && isBackgroundUrl(wideUrl) ? wideUrl : null, zoomOf(bg.zoom), focusOf(bg.focus), over(gradientValue(bg.gradient))));
  const m = bg.mobile;
  if (m?.zoom !== undefined || m?.focus !== undefined || m?.imageUrl || m?.clear || m?.gradient) {
    const phoneGradient = gradientValue(m?.gradient ? { angle: bg.gradient?.angle, ...m.gradient } : bg.gradient);
    parts.push(`@media (max-width:768px){${draw(phonePicture(style), zoomOf(m?.zoom ?? bg.zoom), focusOf(m?.focus ?? bg.focus), over(phoneGradient))}}`);
  }
  return parts.join('');
}

/** P3-C4 — a linear gradient from checked colours and a closed list of angles; null if anything fails. */
function gradientValue(g: NonNullable<BlockStyle['background']>['gradient']): string | null {
  // 3.37 — written stops, checked again, over the two or three colours.
  if (g?.stops && GRADIENT_STOPS.test(g.stops.trim())) {
    const angle = g.angle && (GRADIENT_ANGLES as readonly string[]).includes(g.angle) ? g.angle : '135';
    return `linear-gradient(${angle}deg,${g.stops.trim().replace(/\s*,\s*/g, ',')})`;
  }
  if (!g?.from || !g.to) return null;
  const stops = [g.from, g.via, g.to].filter((c): c is string => c !== undefined).map((c) => safe(c));
  if (stops.some((c) => !c || !isColor(c))) return null;
  const angle = g.angle && (GRADIENT_ANGLES as readonly string[]).includes(g.angle) ? g.angle : '135';
  return `linear-gradient(${angle}deg,${stops.join(',')})`;
}

/**
 * The sides of the block's own band that a chosen padding replaces.
 *
 * Every block paints a full-bleed band with its own vertical rhythm — `py-24`
 * as a Tailwind utility, `padding-block: 88px` in the components layer. Both
 * sit in a layer, and the rules here do not, so a padding chosen in the Design
 * panel wins on the wrapper — but the wrapper is *outside* the band, so the two
 * used to add up, and setting a padding to 0 changed nothing at all. That is
 * the "I can't edit this section's padding" report.
 *
 * So a side the editor sets takes the band's side with it; a side they leave
 * alone keeps the block's own rhythm. Same bargain the background already
 * strikes when it makes the band transparent.
 */
function neutralisePadding(root: string, box: SpacingBox | undefined): string {
  if (!box) return '';
  const decls: Decl[] = [];
  for (const [key, property] of Object.entries(CSS_SIDE) as [keyof SpacingBox, string][]) {
    if (!property.startsWith('padding')) continue;
    const clean = safe(box[key]);
    if (clean && isLength(clean)) decls.push([property, '0']);
  }

  /* Two places, because the blocks disagree about where the band's padding
     lives: the library sections carry it themselves (`padding-block: 88px` on
     the section), while the older blocks put it on the inner `.shell`
     (`py-14 md:py-20`). Both are one or two steps below the wrapper and
     nowhere near a nested block's own section, which is why this is written
     structurally rather than as a descendant sweep. */
  return block(`${root}>*,${root}>*>.shell`, decls);
}

function borderDecls(style: BlockStyle): Decl[] {
  const out: Decl[] = [];
  const border = style.border;
  if (!border) return out;

  push(out, 'border-top-width', border.topWidth, isLength);
  push(out, 'border-right-width', border.rightWidth, isLength);
  push(out, 'border-bottom-width', border.bottomWidth, isLength);
  push(out, 'border-left-width', border.leftWidth, isLength);
  push(out, 'border-color', border.color, isColor);
  push(out, 'border-style', border.style, isKeyword(['none', 'solid', 'dashed', 'dotted', 'double']));
  push(out, 'border-radius', border.radius, isLength);

  return out;
}

function typeDecls(override: TypeOverride | undefined): Decl[] {
  if (!override) return [];
  const out: Decl[] = [];

  if (override.family && override.family in FONT_STACKS) {
    out.push(['font-family', FONT_STACKS[override.family]]);
  }
  push(out, 'font-size', override.size, isLength);
  push(out, 'font-weight', override.weight, isKeyword(['100', '200', '300', '400', '500', '600', '700', '800', '900']));
  push(out, 'color', override.color, isColor);
  push(out, 'line-height', override.lineHeight, isLineHeight);
  push(out, 'letter-spacing', override.letterSpacing, isLength);
  push(out, 'text-transform', override.transform, isKeyword(['none', 'uppercase', 'lowercase', 'capitalize']));
  push(out, 'text-align', override.align, isKeyword(['left', 'center', 'right']));
  // 3.37
  push(out, 'word-spacing', override.wordSpacing, isLength);
  push(out, 'text-wrap', override.wrap, isKeyword(WRAPS));

  return out;
}

const WRAPS = ['wrap', 'pretty', 'balance'];
/** 3.37 — `normal` too, which the schema always took and the stylesheet dropped. */
const isLineHeight = (v: string) => v === 'normal' || /^(?:\d*\.?\d+|\d*\.?\d+(?:px|rem|em))$/.test(v);

/** A role's size, line height and letter spacing on one tier (3.3; the last two 3.13.1). */
function tierDecls(override: TypeOverride | undefined, tier: 'tablet' | 'mobile'): Decl[] {
  const out: Decl[] = [];
  if (!override) return out;
  push(out, 'font-size', tier === 'tablet' ? override.sizeTablet : override.sizeMobile, isLength);
  push(out, 'line-height', tier === 'tablet' ? override.lineHeightTablet : override.lineHeightMobile, isLineHeight);
  push(out, 'letter-spacing', tier === 'tablet' ? override.letterSpacingTablet : override.letterSpacingMobile, isLength);
  push(out, 'text-align', tier === 'tablet' ? override.alignTablet : override.alignMobile, isKeyword(['left', 'center', 'right']));
  if (tier === 'mobile') push(out, 'color', override.colorMobile, isColor);
  push(out, 'word-spacing', tier === 'tablet' ? override.wordSpacingTablet : override.wordSpacingMobile, isLength);
  push(out, 'text-wrap', tier === 'tablet' ? override.wrapTablet : override.wrapMobile, isKeyword(WRAPS));
  return out;
}

function block(selector: string, decls: Decl[]): string {
  if (decls.length === 0) return '';
  return `${selector}{${decls.map(([p, v]) => `${p}:${v}`).join(';')}}`;
}

/**
 * Render one block's style as a stylesheet scoped to `.he-b-<id>`.
 *
 * Returns an empty string for a block that has no style, which is the common
 * case — an unstyled page ships no per-block CSS at all.
 */
/**
 * The element a `swipeOn` turns into a track, which is not the same element
 * for a row as for everything else.
 *
 * A row's tracks are its own generated grid, one level inside the shell —
 * matched exactly, so setting swipe on an outer row does not also flatten the
 * rows nested inside it. Every other block draws its grid with Tailwind's
 * `grid-cols-*`, which only ever appears once in a block that is not a row.
 */
function swipeTarget(root: string, isRow: boolean): string {
  /* 3.22 — the library blocks draw their grids with their own classes, so
     each marks its grid `he-swipe-track`; a `grid-cols-*` grid inside one of
     those cards is not a second track. */
  return isRow ? `${root}>.shell>[class^="he-r-"]` : `${root} :is(.he-swipe-track,[class*="grid-cols-"]:not(.he-swipe-track *))`;
}

/**
 * Turn a grid into a horizontal scroll-snap track.
 *
 * `flex-direction` is set explicitly because a row with `reverseOnMobile`
 * has already been told `column-reverse` at this width; swiping wins, and
 * has to say so rather than inherit a stacking rule.
 */
function swipeCss(root: string, isRow: boolean, maxWidth: number, width?: number, arrowsBelow = false, arrowBox?: number, expand = false): string {
  const target = swipeTarget(root, isRow);
  const share = typeof width === 'number' && Number.isInteger(width) && width >= 20 && width <= 100 ? width : 84;
  // 3.28 — room for buttons of their own size.
  const below = typeof arrowBox === 'number' && arrowBox >= 20 && arrowBox <= 80 ? `${arrowBox + 20}px` : '64px';
  return (
    `@media (max-width:${maxWidth}px){` +
    `${target}{display:flex;flex-direction:row;grid-template-columns:none;` +
    `overflow-x:auto;scroll-snap-type:x mandatory;` +
    `scroll-padding-inline:var(--spacing-gutter,24px);` +
    `scrollbar-width:none;-webkit-overflow-scrolling:touch}` +
    `${target}::-webkit-scrollbar{display:none}` +
    /* A card shy of full width, so the sliver of the next one is the thing
       that says "this scrolls" — no arrows, no dots, no script. */
    `${target}>*{flex:0 0 ${share}%;min-width:0;scroll-snap-align:start${expand ? swipeWidthVar(`${share}%`) : ''}}` +
    // 3.22 — room under the cards for the arrows placed there.
    (arrowsBelow ? `${target}{margin-bottom:${below}}` : '') +
    `}` +
    (expand ? swipeExpandCss(root, maxWidth) : '')
  );
}

/**
 * 3.42 — a gallery whose pictures widen (`gallery.expand`), sliding: its
 * cards' width is also written as `--he-swipe-w`, in the gallery's container
 * units (the track is as wide as its `.he-cq`, so a percentage of the track is
 * the same number of `cqi`), which a height can use as well as a flex basis.
 */
const swipeWidthVar = (width: string) => `;--he-swipe-w:${width.replace(/(\d*\.?\d+)%/g, '$1cqi')}`;

/**
 * 3.42 — and its pictures share the row's length out: the one pointed at (or
 * focused) n·w·f/(n−1+f), each other n·w/(n−1+f), so the row's length — its
 * scroll positions and the arrows that follow them — never changes, even
 * mid-transition. From tablets up, where it slides; the pointer wins over a
 * picture the keyboard left focused. Specificity beats the card width above.
 *
 * Snapping is off while a picture is wide and comes back only once it has
 * narrowed again (a discrete transition, delayed by the widening's length):
 * a browser re-snaps a row whose cards change width, which moved a row
 * scrolled to its end back by the difference and woke its arrow.
 */
function swipeExpandCss(root: string, maxWidth: number): string {
  const g = `${root} .he-gal.is-expand`;
  const n = 'var(--he-gal-n,1)';
  const wide = `flex-basis:calc(var(--he-swipe-w) * ${n} * var(--he-expand) / (${n} - 1 + var(--he-expand)))`;
  const narrow = `flex-basis:calc(var(--he-swipe-w) * ${n} / (${n} - 1 + var(--he-expand)))`;
  const loose = 'scroll-snap-type:none;transition-delay:0s';
  const at = `(width > 48rem) and (max-width:${maxWidth}px)`;
  return (
    `@media ${at}{` +
    `${g}{transition:scroll-snap-type 0s calc(var(--he-expand-t,700ms) * var(--he-motion,1)) allow-discrete}` +
    `${g}:has(>.he-gal__item :focus-visible){${loose}}` +
    `${g}:has(>.he-gal__item :focus-visible)>.he-gal__item{${narrow}}` +
    `${g}:has(>.he-gal__item :focus-visible)>.he-gal__item:has(:focus-visible){${wide}}` +
    `}` +
    `@media ${at} and (hover:hover){` +
    `${g}:has(>.he-gal__item:hover){${loose}}` +
    `${g}:has(>.he-gal__item:hover)>.he-gal__item:not(:hover){${narrow}}` +
    `${g}:has(>.he-gal__item:hover)>.he-gal__item:hover{${wide}}` +
    `}`
  );
}

/**
 * 3.34 — the pinned section's custom properties, read by the stylesheet's
 * `.he-pin` rules and by ScrollPin; every value re-checked, nothing for an
 * option left unset.
 */
function scrollPinCss(root: string, pin: NonNullable<BlockStyle['scrollPin']>): string {
  const decls: Decl[] = [];
  const len = (property: string, value: unknown) => {
    if (typeof value === 'string' && isLength(value)) decls.push([property, value.trim()]);
  };
  const colour = (property: string, value: unknown) => {
    if (typeof value === 'string' && isColor(value)) decls.push([property, value.trim()]);
  };
  len('--he-pin-offset', pin.offset);
  if (pin.counterFont === 'display') decls.push(['--he-pin-count-font', 'var(--font-display)']);
  if (pin.counterFont === 'body') decls.push(['--he-pin-count-font', 'var(--font-sans)']);
  len('--he-pin-count-size', pin.counterSize);
  len('--he-pin-count-inset', pin.counterInset);
  colour('--he-pin-count-color', pin.counterColor);
  colour('--he-pin-count-total', pin.counterTotalColor);
  len('--he-pin-line-w', pin.lineWidth);
  len('--he-pin-line-h', pin.lineHeight);
  colour('--he-pin-line-track', pin.lineTrack);
  colour('--he-pin-line-fill', pin.lineFill);
  return block(root, decls);
}

/* ── What each typography role of a section reaches (3.13) ─────────────────
   Body text is any paragraph, item, cell or span, except the labels, markers
   and headings that live in spans or paragraphs of their own — each of those
   belongs to its own role, or keeps the size it is drawn at (a counter's big
   number, a button's label). */
/* 3.27 — and never a slider's indicator, arrows or pause button, which keep their own colours (`.he-ind`, `.he-arrows`, `.he-pause`). */
export const BODY = ':is(p,li,td,span,.he-ucard__body,.he-figs__label,.he-stat__label):not(.type-eyebrow,.he-ilist__slash,.he-title-after,.he-hero__kicker,.he-mrows__num,.he-counter__value,.he-faq__q,.he-cbtn *,.he-btn *,.he-ind,.he-ind *,.he-arrows *,.he-pause *)';
/** Every heading, but not a list's small title, which is a label drawn as an h3. */
export const HEADINGS = ':is(h1,h2,h3,h4,h5,h6):not(.he-ilist__title)';
/** Card and item titles, the FAQ's questions and a list's titles — as heavy as HEADINGS (the :not), written after it. */
export const SUBHEADINGS = ':is(h3,h4,h5,h6,.he-faq__btn,.he-faq__q):not(.type-eyebrow)';
/** The section's eyebrow, the hero's kicker, and (unless Card labels says otherwise) the cards' labels. */
export const EYEBROWS = ':is(.he-eyebrow .type-eyebrow,.he-hero__kicker,.he-ucard__eyebrow,.he-mrows__num,.he-fgrid__eyebrow,.he-tile__eyebrow,.he-ocard__eyebrow)';
/** Cards' small labels and "/01" numbers — as heavy as the eyebrow rule, written after it. */
/** 3.26 — the cards' link lines, written after body (which also reaches a span) so they can differ from it. */
export const CARD_LINKS = ':is(.he-more,.he-fgrid__more,.he-ocard__more,.he-card__more,.he-plst__more):not(.he-show__more)';
export const CARD_LABELS = ':is(.he-ucard__eyebrow,.he-mrows__num,.he-fgrid__eyebrow,.he-tile__eyebrow,.he-ocard__eyebrow,.he-ocard__num):not(.type-eyebrow)';

export function blockStyleToCss(
  id: string,
  style: BlockStyle | undefined,
  prefix = 'he-b',
  /** Rows keep their grid somewhere else; see `swipeTarget`. */
  isRow = false,
  /** 3.23 — a column's rules are scoped to its own row (`.he-r-<row>>`): two rows may both have a column `c0`. */
  scope = '',
  /** 3.42 — a gallery whose pictures widen: its sliding row shares the row's length out (`swipeExpandCss`). */
  expand = false,
): string {
  if (!style || !isSafeBlockId(id)) return '';

  const root = `${scope}.${prefix}-${id}`;
  const parts: string[] = [];

  /* Only a block's own wrapper stands directly outside the band it paints. A
     column's children are whole blocks, and their bands are not the column's
     to flatten. */
  const ownsBand = prefix === 'he-b';

  const background = backgroundDecls(style);
  const border = borderDecls(style);

  /* Two inherited properties rather than rules aimed at anything.
     
     `--he-gap` is read by every item grid in the stylesheets — each with its
     own drawn-in value as the fallback, so a block nobody touched is
     unchanged. Inline spacing (an icon beside a word) deliberately does not
     read it: that is not what anybody means by "space between items", and a
     single property that moved both would be unusable.
     
     `--he-motion` multiplies every duration, so a block's hover at 150ms and
     its entrance at 600ms keep their relation to each other. One duration for
     both would flatten a deliberate difference. */
  const own: Decl[] = [];
  const gap = safe(style.gap);
  if (gap && isLength(gap)) own.push(['--he-gap', gap]);
  const titleWidth = safe(style.titleWidth);
  if (titleWidth && isLength(titleWidth)) own.push(['--he-title-measure', titleWidth]);
  const maxWidth = safe(style.maxWidth);
  // 3.33 — where it sits: centred unless told otherwise.
  const maxWidthAt = style.maxWidthAlign === 'start' ? ['0', 'auto'] : style.maxWidthAlign === 'end' ? ['auto', '0'] : null;
  if (maxWidth && isLength(maxWidth)) own.push(['max-width', maxWidth], ...(maxWidthAt ? ([['margin-left', maxWidthAt[0]], ['margin-right', maxWidthAt[1]]] as Decl[]) : ([['margin-inline', 'auto']] as Decl[])));
  if (typeof style.motion === 'number' && Number.isFinite(style.motion) && style.motion >= 0) {
    own.push(['--he-motion', String(style.motion)]);
  }
  // 3.0 — the glitch's colours, inherited by the heading and its copies.
  for (const [key, property] of [['colorA', '--he-glitch-a'], ['colorB', '--he-glitch-b'], ['background', '--he-glitch-bg']] as const) {
    const value = safe(style.glitch?.[key]);
    if (value && isColor(value)) own.push([property, value]);
  }

  /* 2.21 — a panel first, so anything set by hand below (margins, a colour,
     corners) still wins inside the same rule. The inset shrinks with the
     screen by itself, so a phone keeps its width. */
  const panel: Decl[] = style.panel
    ? [
        ['margin-inline', 'min(var(--he-panel-inset,24px),3vw)'],
        // 3.15 — the phone gap between sections reaches a panel through these two.
        ['margin-top', 'var(--he-panel-mt,min(var(--he-panel-gap,24px),3vw))'],
        ['margin-bottom', 'var(--he-panel-mb,min(var(--he-panel-gap,24px),3vw))'],
        ['background-color', 'var(--he-panel-bg,var(--color-surface))'],
        ['clip-path', 'var(--he-panel-clip,none)'],
      ]
    : [];
  const legs = cutLegs(style.corners, 28);
  // 3.29 — a leaf clips the band to its rounded corners, as a cut does.
  const leaf = leafRadii(style.corners, 64);
  const shape: Decl[] = legs ? [['clip-path', cutPolygon(legs)]] : leaf ? [['clip-path', leafClip(leaf)]] : [];
  if (style.clip && !legs && !leaf) shape.push(['overflow', 'hidden']);
  // 3.34.2 — sizes per corner or for phones: the radius follows the shape too, so a border or an outline keeps to the curve.
  const sized = hasCornerSizes(style.corners);
  if (sized && leaf) shape.push(['border-radius', leaf]);

  parts.push(block(root, [...panel, ...boxDecls(style.spacing?.base), ...own, ...background, ...border, ...shape]));
  // 3.28 — reaching into the gutter by the bleed, on each side, from tablets up.
  if (style.bleed && isLength(style.bleed)) {
    const from = style.panel ? 'min(var(--he-panel-inset,24px),3vw)' : '0px';
    parts.push(`@media (min-width:769px){${root}{margin-inline:calc(${from} - ${style.bleed})}}`);
  }

  /* 3.34.2 — the corners on phones. Before a panel set aside on phones, whose
     square edge still wins there. */
  if (hasPhoneCorners(style.corners)) {
    const phoneLegs = cutLegs(style.corners, 28, true);
    const phoneLeaf = leafRadii(style.corners, 64, true);
    const decls: Decl[] = phoneLegs ? [['clip-path', cutPolygon(phoneLegs)]] : phoneLeaf ? [['clip-path', leafClip(phoneLeaf)], ['border-radius', phoneLeaf]] : [];
    if (decls.length) parts.push(`@media (max-width:768px){${block(root, decls)}}`);
  }

  /* 3.33 — a panel set aside, or inset differently, on phones. Before the
     phone spacing and the phone background below, so those still win. */
  if (style.panel && style.panelMobile === 'off') {
    parts.push(`@media (max-width:768px){${root}{margin-inline:0;background-color:transparent;clip-path:none}}`);
  } else if (style.panel && style.panelInsetMobile && isLength(style.panelInsetMobile)) {
    parts.push(`@media (max-width:768px){${root}{margin-inline:${style.panelInsetMobile}}}`);
  }

  if (ownsBand) {
    parts.push(neutralisePadding(root, style.spacing?.base));

    /* Setting a width or a style is taking charge of the block's edges, so the
       band's own hairline rule goes. Radius and colour alone are not: they
       describe a border rather than ask for one. */
    if (border.some(([property]) => property.endsWith('-width') || property === 'border-style')) {
      parts.push(`${root}>*{border-width:0}`);
    }
  }

  /* Every block paints its own band. With a background chosen here, that band
     steps aside so the choice is actually seen — unlayered, so it beats the
     band's own utility or component rule. */
  const video = Boolean(style.background?.videoUrl && SECTION_VIDEO.test(style.background.videoUrl));
  if (video || style.panel || background.some(([property]) => property === 'background-color' || property === 'background-image')) {
    parts.push(`${root}>*{background:transparent}`);
  }
  // A panel is its own edge: the band's hairline rule underneath it goes.
  if (style.panel && ownsBand) parts.push(`${root}>*{border-bottom-width:0}`);
  if (style.background?.gradient?.animate && background.some(([property]) => property === 'animation')) {
    parts.push(`@media (prefers-reduced-motion:reduce){${root}{animation:none}}.he-reduce-motion ${root}{animation:none}`);
  }

  // An overlay needs a stacking context and a pseudo-element; only emitted
  // when there is actually something to lay it over.
  const overlay = safe(style.background?.overlay);
  // A video background (2.17) sits in the same stacking context, under the overlay.
  if (video || (overlay && isColor(overlay))) parts.push(`${root}{position:relative;isolation:isolate}`);
  // 3.38 — a zoomed picture's layer.
  if (prefix === 'he-b') parts.push(zoomedBackgroundCss(root, style));
  if (overlay && isColor(overlay)) {
    parts.push(
      `${root}::before{content:"";position:absolute;inset:0;background:${overlay};pointer-events:none;z-index:-1}`,
    );
  }

  const heading = typeDecls(style.typography?.heading);
  if (heading.length) {
    parts.push(block(`${root} ${HEADINGS}`, heading));
  }

  const body = typeDecls(style.typography?.body);
  if (body.length) {
    parts.push(block(`${root} ${BODY}`, body));
  }

  // 3.6 — card and item titles, then the eyebrow (after body, which also reaches its span).
  const subheading = typeDecls(style.typography?.subheading);
  if (subheading.length) parts.push(block(`${root} ${SUBHEADINGS}`, subheading));
  const eyebrow = typeDecls(style.typography?.eyebrow);
  if (eyebrow.length) parts.push(block(`${root} ${EYEBROWS}`, eyebrow));
  // 3.12 — card labels and numbers on their own, after the eyebrow that also reaches them.
  const cardLabel = typeDecls(style.typography?.cardLabel);
  // `:not(.type-eyebrow)` lifts it to the eyebrow rule's weight, so being written later is enough to win.
  if (cardLabel.length) parts.push(block(`${root} ${CARD_LABELS}`, cardLabel));
  // 3.37 — a card number given a colour shows it as set, not faded.
  if (style.typography?.cardLabel?.color && isColor(style.typography.cardLabel.color)) parts.push(`${root} .he-ocard__num{opacity:1}`);
  const cardLink = typeDecls(style.typography?.cardLink);
  if (cardLink.length) parts.push(block(`${root} ${CARD_LINKS}`, cardLink));
  const eyebrowColor = safe(style.typography?.eyebrow?.color);
  if (eyebrowColor && isColor(eyebrowColor)) parts.push(`${root} .he-eyebrow__rule{background-color:${eyebrowColor}}`);
  // 3.33 — the eyebrow is a flex row: its alignment moves the row. And its rule can go.
  if (style.typography?.eyebrow?.rule === false) parts.push(`${root} .he-eyebrow__rule{display:none}${root} .he-eyebrow{gap:0}`);
  const eyebrowJustify = (value: string | undefined) => (value === 'left' ? 'flex-start' : value === 'center' ? 'center' : value === 'right' ? 'flex-end' : undefined);
  const eyebrowAlign = eyebrowJustify(style.typography?.eyebrow?.align);
  if (eyebrowAlign) parts.push(`${root} .he-eyebrow{justify-content:${eyebrowAlign}}`);
  const eyebrowBelow = safe(style.typography?.eyebrow?.spaceBelow);
  if (eyebrowBelow && isLength(eyebrowBelow)) parts.push(`${root} .he-eyebrow{margin-bottom:${eyebrowBelow}}`);

  /* 3.3 — a section's own sizes on tablets and phones, so a 56px heading
     set for a desktop is not 56px on a phone. */
  for (const tier of ['tablet', 'mobile'] as const) {
    const maxWidth = BREAKPOINTS.find((b) => b.key === tier)!.maxWidth;
    const tierGap = safe(tier === 'tablet' ? style.gapTablet : style.gapMobile);
    const inner = [
      block(`${root} ${HEADINGS}`, tierDecls(style.typography?.heading, tier)),
      block(`${root} ${BODY}`, tierDecls(style.typography?.body, tier)),
      block(`${root} ${SUBHEADINGS}`, tierDecls(style.typography?.subheading, tier)),
      block(`${root} ${EYEBROWS}`, tierDecls(style.typography?.eyebrow, tier)),
      block(`${root} ${CARD_LABELS}`, tierDecls(style.typography?.cardLabel, tier)),
      block(`${root} ${CARD_LINKS}`, tierDecls(style.typography?.cardLink, tier)),
      // 3.13 — the section's gap on this tier.
      block(root, tierGap && isLength(tierGap) ? [['--he-gap', tierGap]] : []),
      // 3.37 — the space under the eyebrow on this tier.
      block(`${root} .he-eyebrow`, (() => {
        const below = safe(tier === 'tablet' ? style.typography?.eyebrow?.spaceBelowTablet : style.typography?.eyebrow?.spaceBelowMobile);
        return below && isLength(below) ? ([['margin-bottom', below]] as Decl[]) : [];
      })()),
      // 3.33 — the eyebrow's row, when its alignment changes on this tier.
      block(`${root} .he-eyebrow`, eyebrowJustify(tier === 'tablet' ? style.typography?.eyebrow?.alignTablet : style.typography?.eyebrow?.alignMobile) ? [['justify-content', eyebrowJustify(tier === 'tablet' ? style.typography?.eyebrow?.alignTablet : style.typography?.eyebrow?.alignMobile)!]] : []),
    ].join('');
    if (inner) parts.push(`@media (max-width:${maxWidth}px){${inner}}`);
  }

  /* 3.33 — the phone's background and width, before the phone spacing. */
  const phoneBackground = mobileBackgroundDecls(style);
  if (phoneBackground.length) {
    // The band steps aside here too, as it does for a background on every screen; a column's blocks are not its band.
    parts.push(`@media (max-width:768px){${block(root, phoneBackground)}${ownsBand ? `${root}>*{background:transparent}` : ''}}`);
  }
  if (style.maxWidthMobile && isLength(style.maxWidthMobile)) parts.push(`@media (max-width:768px){${root}{max-width:${style.maxWidthMobile}}}`);
  // 3.37 — the heading's measure on tablets and phones.
  const titleTablet = safe(style.titleWidthTablet);
  if (titleTablet && isLength(titleTablet)) parts.push(`@media (max-width:1024px){${root}{--he-title-measure:${titleTablet}}}`);
  const titlePhone = safe(style.titleWidthMobile);
  if (titlePhone && isLength(titlePhone)) parts.push(`@media (max-width:768px){${root}{--he-title-measure:${titlePhone}}}`);

  for (const { key, maxWidth } of BREAKPOINTS) {
    const decls = boxDecls(style.spacing?.[key]);
    // `hideAt` (2.19) has its own exact ranges below; the old `hideOn` keeps the rule it always had.
    const hidden = !style.hideAt && style.hideOn?.includes(key);
    const inner: string[] = [];
    if (decls.length) inner.push(block(root, decls));
    if (ownsBand) inner.push(neutralisePadding(root, style.spacing?.[key]));
    if (hidden) inner.push(`${root}{display:none}`);
    if (inner.filter(Boolean).length) parts.push(`@media (max-width:${maxWidth}px){${inner.join('')}}`);

    /* Its own media query rather than a line in the one above: the track
       rules carry their own selectors, and folding two selector sets into one
       block would mean emitting the wider one's declarations for both. */
    if (style.swipeOn === key) parts.push(swipeCss(root, isRow, maxWidth, style.swipeWidth, style.swipeArrows === 'belowRight', style.swipeArrowBox, expand));
  }
  // 3.29 — a sliding row at every width.
  if (style.swipeOn === 'always') parts.push(swipeCss(root, isRow, 100000, style.swipeWidth, style.swipeArrows === 'belowRight', style.swipeArrowBox, expand));
  // 3.34 — a section pinned to the scroll: the header's room, the counter's and the line's look.
  if (prefix === 'he-b' && style.scrollPin?.at?.length) parts.push(scrollPinCss(root, style.scrollPin));
  // 3.28 — the cards' share on tablets and phones (a grid that is not swiping there ignores it).
  if (style.swipeOn) {
    const target = swipeTarget(root, isRow);
    /* 3.42 — a widening gallery is a flex line where it does not slide, so
       there a card width would be a flex basis after all: its card widths
       stop where the sliding stops. Every other grid ignores a basis, and its
       rules are written as before. */
    const slideTo = style.swipeOn === 'always' ? Infinity : (BREAKPOINTS.find((b) => b.key === style.swipeOn)?.maxWidth ?? Infinity);
    const upTo = (max: number) => (expand ? Math.min(max || Infinity, slideTo) : max || Infinity);
    const within = (max: number, rule: string) => (upTo(max) === Infinity ? rule : `@media (max-width:${upTo(max)}px){${rule}}`);
    for (const [share, max] of [
      [style.swipeWidthTablet, 1024],
      [style.swipeWidthMobile, 768],
    ] as const) {
      if (typeof share === 'number' && Number.isInteger(share) && share >= 20 && share <= 100) parts.push(within(max, `${target}>*{flex:0 0 ${share}%${expand ? swipeWidthVar(`${share}%`) : ''}}`));
    }
    // 3.37 — a card width as a length, over the share (a grid that is not swiping ignores a flex basis).
    for (const [width, max] of [
      [style.swipeCardWidth, 0],
      [style.swipeCardWidthTablet, 1024],
      [style.swipeCardWidthMobile, 768],
    ] as const) {
      const w = safe(width);
      const v = expand ? swipeWidthVar(w ?? '') : '';
      if (w && isLength(w)) parts.push(within(max, `${target}>*{flex:0 0 ${w}${v}}`));
    }
    // 3.37 — the side buttons' distance in from the row's ends.
    if (style.swipeArrows === 'sides') {
      for (const [inset, max] of [
        [style.swipeArrowInset, 0],
        [style.swipeArrowInsetTablet, 1024],
        [style.swipeArrowInsetMobile, 768],
      ] as const) {
        const v = safe(inset);
        if (v && isLength(v)) parts.push(max ? `@media (max-width:${max}px){${root} .he-swipe-nav.is-sides{padding-inline:${v}}}` : `${root} .he-swipe-nav.is-sides{padding-inline:${v}}`);
      }
    }
    /* 3.43 — the buttons above the row: in from its right end and up from its
       top. The block's own buttons only, never a nested block's. */
    if (style.swipeArrows === 'aboveRight') {
      for (const [value, name, max] of [
        [style.swipeArrowInset, '--he-swipe-inset', 0],
        [style.swipeArrowInsetTablet, '--he-swipe-inset', 1024],
        [style.swipeArrowInsetMobile, '--he-swipe-inset', 768],
        [style.swipeArrowLift, '--he-swipe-lift', 0],
        [style.swipeArrowLiftTablet, '--he-swipe-lift', 1024],
        [style.swipeArrowLiftMobile, '--he-swipe-lift', 768],
      ] as const) {
        // Added to lengths inside calc(), where a bare 0 is not one: a unit on every number.
        const raw = safe(value);
        const v = raw === '0' ? '0px' : raw;
        const rule = `${root}>.he-swipe-nav.is-aboveRight{${name}:${v}}`;
        if (v && UNIT_LENGTH_PATTERN.test(v)) parts.push(max ? `@media (max-width:${max}px){${rule}}` : rule);
      }
    }
  }

  /* 2.19 (T32) — hidden on exactly the tiers chosen, each its own range, so
     "phones only" is expressible: hidden on large desktop, desktop and tablet. */
  for (const tier of style.hideAt ?? []) {
    const range = TIER_RANGE[tier];
    if (range) parts.push(`@media ${range}{${root}{display:none}}`);
  }

  /* 3.15 — the section's buttons on phones, stacked 12px apart. A row of
     buttons is any box whose children are buttons, which covers every
     block's own class for it. */
  if (style.buttonsMobile === 'fit' || style.buttonsMobile === 'full') {
    const row = `${root} :where(div,section):has(>:is(.he-btn,.he-cbtn))`;
    const button = `${row}>:is(.he-btn,.he-cbtn)`;
    parts.push(
      style.buttonsMobile === 'fit'
        ? // 3.33 — `.he-btns` asks to be centred or at the right; a stack has to honour that across, where its row did along.
          // 3.37 — and so does a band whose words are centred on phones: its buttons stay centred, each at its own width.
          `@media (max-width:768px){${row}{flex-direction:column;align-items:flex-start;gap:12px}${button}{flex:0 0 auto;width:auto;max-width:100%}${root} .he-btns.is-center{align-items:center}${root} .he-btns.is-right{align-items:flex-end}${root} .he-band:is(.is-m-center,.is-m-bottomCenter) .he-actions{align-items:center}}`
        : `@media (max-width:768px){${row}{flex-direction:column;align-items:stretch;gap:12px}${button}{flex:0 0 auto;width:100%;justify-content:space-between;text-align:left;white-space:normal;line-height:1.35}}`,
    );
  }

  /* 3.28 — the section's own button colours, as the properties every button reads. */
  // 3.37 — and on phones.
  for (const [colours, phone] of [
    [style.buttonColors, false],
    [style.buttonColorsMobile, true],
  ] as const) {
    if (!colours) continue;
    const decls: string[] = [];
    for (const variant of ['primary', 'outline'] as const) {
      const c = colours[variant];
      if (!c) continue;
      const pairs: [string, string | undefined][] = [
        ['bg', c.background],
        ['text', c.text],
        ['border', c.border],
        ['hover-bg', c.hoverBackground],
        ['hover-text', c.hoverText],
        ['hover-border', c.hoverBorder],
      ];
      for (const [name, value] of pairs) if (value && isColor(value)) decls.push(`--he-btn-${variant}-${name}:${value}`);
    }
    if (decls.length) parts.push(phone ? `@media (max-width:768px){${root}{${decls.join(';')}}}` : `${root}{${decls.join(';')}}`);
  }

  /* A fixed background is the parallax effect, and it has two well-known
     failure modes rather than one. On touch devices it either janks or is
     ignored outright, and for anyone who has asked for less motion it is
     exactly the kind of movement they asked not to see. Both fall back to a
     background that simply scrolls with its section — which still looks
     deliberate, because the image and overlay are unchanged. */
  if (style.background?.attachment === 'fixed') {
    parts.push(`@media (hover:none),(prefers-reduced-motion:reduce){${root}{background-attachment:scroll}}`);
  }

  return parts.filter(Boolean).join('');
}

/* ── Rows and columns ─────────────────────────────────────────────────────── */

export type RowCssInput = {
  id: string;
  gap?: string;
  align?: 'start' | 'center' | 'end' | 'stretch';
  reverseOnMobile?: boolean;
  minHeight?: string;
  gapTablet?: string;
  gapMobile?: string;
  minHeightMobile?: string;
  /** 3.33 — the tracks written out, per tier, over the twelfths. */
  tracks?: RowTracks;
  alignContentMobile?: 'start' | 'center' | 'end';
  columns: { id: string; width: ColumnWidth; order?: ColumnOrder; alignSelf?: ColumnAlign; justify?: ColumnJustify; sticky?: ColumnSticky; style?: BlockStyle }[];
  /** 3.35 — the row clips its overflow (`style.clip`): with a column held in view it clips without becoming a scroll box, which would stop it. */
  clip?: boolean;
};

/**
 * The track list for a row at one breakpoint.
 *
 * Tracks come from the columns themselves, one per column, sized in twelfths —
 * **not** from a fixed twelve-track grid. That was the original design and it
 * was wrong: twelve tracks carry eleven gaps, so a row with a 48px gap has a
 * minimum width of 528px and overflows any phone, whatever the spans say.
 * One track per column means one gap per boundary, and a row that fits.
 *
 * When every column is full width the row stacks: a single track, so the gap
 * becomes the space *between* stacked columns rather than beside them.
 */
function trackList(spans: number[]): string {
  if (spans.length === 0) return 'minmax(0,1fr)';
  if (spans.every((s) => s >= 12)) return 'minmax(0,1fr)';
  return spans.map((s) => `minmax(0,${s}fr)`).join(' ');
}

/** A column's span at a breakpoint, inheriting from the next one up. */
function spanAt(width: ColumnWidth, breakpoint: 'base' | 'laptop' | 'tablet' | 'mobile'): number {
  if (breakpoint === 'base') return width.base;
  if (breakpoint === 'laptop') return width.laptop ?? width.base;
  if (breakpoint === 'tablet') return width.tablet ?? width.laptop ?? width.base;
  return width.mobile ?? width.tablet ?? width.laptop ?? width.base;
}


/** 3.33 — a written track list as a template; `minmax(0, …fr)`, so long words cannot widen a track. */
function writtenTracks(value: string): string {
  return value.trim().split(/\s+/).map((track) => (track.endsWith('fr') ? `minmax(0,${track})` : track)).join(' ');
}

export function rowToCss(row: RowCssInput): string {
  if (!isSafeBlockId(row.id)) return '';

  const root = `.he-r-${row.id}`;
  const columns = row.columns.filter((c) => isSafeBlockId(c.id));

  /**
   * A column hidden at a breakpoint must lose its track there too.
   *
   * `display:none` removes the column from the grid's flow but not its track
   * from the template, so the remaining columns kept their old share and the
   * rest of the row was blank — the hero's text sat in 648px of a 1024px
   * viewport with the hidden figure's 347px empty beside it.
   */
  const spansAt = (breakpoint: 'base' | 'laptop' | 'tablet' | 'mobile') =>
    columns
      .filter((c) =>
        // `hideAt` removes a column's track on exactly its tiers; `hideOn` keeps the rule it always had.
        c.style?.hideAt ? !c.style.hideAt.includes(breakpoint) : breakpoint === 'base' || !c.style?.hideOn?.includes(breakpoint),
      )
      .map((c) => spanAt(c.width, breakpoint));
  /* 3.33 — a tier's written tracks, or the wider tier's while the columns
     keep their widths there. Where the twelfths change (the row stacks on
     phones) the twelfths decide, so a written desktop list cannot squeeze a
     stacked phone layout back into columns. */
  const TIERS = ['base', 'laptop', 'tablet', 'mobile'] as const;
  const writtenAt = (breakpoint: (typeof TIERS)[number]): string | undefined => {
    const own = row.tracks?.[breakpoint];
    if (own && isTrackList(own)) return own;
    const index = TIERS.indexOf(breakpoint);
    if (index === 0) return undefined;
    const wider = TIERS[index - 1];
    return spansAt(breakpoint).join() === spansAt(wider).join() ? writtenAt(wider) : undefined;
  };
  const tracksAt = (breakpoint: (typeof TIERS)[number]) => {
    const written = writtenAt(breakpoint);
    return written ? writtenTracks(written) : trackList(spansAt(breakpoint));
  };

  const decls: Decl[] = [
    ['display', 'grid'],
    ['grid-template-columns', tracksAt('base')],
  ];

  push(decls, 'gap', row.gap, isLength);
  push(decls, 'align-items', row.align, isKeyword(['start', 'center', 'end', 'stretch']));
  push(decls, 'min-height', row.minHeight, isLength);

  const parts = [block(root, decls)];

  for (const { key, maxWidth } of BREAKPOINTS) {
    const tracks = tracksAt(key);
    const previous = tracksAt(key === 'laptop' ? 'base' : key === 'tablet' ? 'laptop' : 'tablet');
    if (tracks === previous) continue;
    parts.push(`@media (max-width:${maxWidth}px){${root}{grid-template-columns:${tracks}}}`);
  }

  // 3.13 — the gap on tablets and phones, and the least height on phones.
  for (const [maxWidth, tier] of [
    [1024, [['gap', row.gapTablet]]],
    [768, [['gap', row.gapMobile], ['min-height', row.minHeightMobile]]],
  ] as const) {
    const tierDecls: Decl[] = [];
    for (const [prop, value] of tier) push(tierDecls, prop, value, isLength);
    if (tierDecls.length) parts.push(`@media (max-width:${maxWidth}px){${block(root, tierDecls)}}`);
  }

  if (row.alignContentMobile && ['start', 'center', 'end'].includes(row.alignContentMobile)) parts.push(`@media (max-width:768px){${root}{align-content:${row.alignContentMobile}}}`);

  // Below the point where columns stack, "reverse" is the only way to say
  // "the image should come first on a phone".
  //
  // `align-items` has to be reset with it. On the grid it means vertical
  // alignment, which is what the editor chose; on a flex column it means
  // *horizontal*, so carrying `center` over would shrink every stacked column
  // to the width of its own content instead of filling the row.
  if (row.reverseOnMobile) {
    parts.push(
      `@media (max-width:768px){${root}{display:flex;flex-direction:column-reverse;align-items:stretch}}`,
    );
  }

  // A column's place at a smaller tier. `order` defaults to 0 for every
  // item, so placing one column means ordering all of them: each tier that
  // names a place restates the whole row as slots — chosen places first
  // (a clash goes to the one written earlier, the other to the next free
  // slot), then everything else fills the gaps in the order written. A place
  // set for Desktop carries down to tablet and phone until one of those says
  // otherwise, the same inheritance a width has.
  const placeAt = (c: (typeof columns)[number], key: 'laptop' | 'tablet' | 'mobile') => {
    const order = c.order;
    const n = key === 'laptop' ? order?.laptop : key === 'tablet' ? (order?.tablet ?? order?.laptop) : (order?.mobile ?? order?.tablet ?? order?.laptop);
    return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 6 ? n : undefined;
  };
  for (const { key, maxWidth } of BREAKPOINTS) {
    if (!columns.some((c) => c.order?.[key] !== undefined)) continue;
    const slots: (number | undefined)[] = new Array(columns.length).fill(undefined);
    const free = (from: number) => {
      for (let i = 0; i < slots.length; i++) if (slots[(from + i) % slots.length] === undefined) return (from + i) % slots.length;
      return -1;
    };
    columns.forEach((c, index) => {
      const place = placeAt(c, key);
      if (place !== undefined) slots[free(Math.min(place, columns.length) - 1)] = index;
    });
    columns.forEach((c, index) => {
      if (placeAt(c, key) === undefined) slots[free(0)] = index;
    });
    const rules = columns.map((c, index) => `${root}>.he-c-${c.id}{order:${slots.indexOf(index) + 1}}`).join('');
    parts.push(`@media (max-width:${maxWidth}px){${rules}}`);
  }

  /* 3.33 — how each column sits in the row, and how its blocks spread down
     it. Written per tier, widest first, so an unset tier keeps the wider one's. */
  const JUSTIFY: Record<string, string> = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' };
  for (const key of TIERS) {
    const rules = columns
      .map((c) => {
        const decls: Decl[] = [];
        push(decls, 'align-self', c.alignSelf?.[key], isKeyword(['start', 'center', 'end', 'stretch']));
        const justify = c.justify?.[key];
        if (justify && JUSTIFY[justify]) decls.push(['display', 'flex'], ['flex-direction', 'column'], ['justify-content', JUSTIFY[justify]]);
        return block(`${root}>.he-c-${c.id}`, decls);
      })
      .join('');
    if (!rules) continue;
    parts.push(key === 'base' ? rules : `@media (max-width:${BREAKPOINTS.find((b) => b.key === key)!.maxWidth}px){${rules}}`);
  }

  /* 3.35 — a column held in view, on each tier asked for where it sits beside
     the others: a column a whole row wide there (or a row that stacks in
     reverse on phones) has nothing to be held beside. It sits at the top of
     its place and sticks under the offset; centred, it is at least the
     visible part tall (never taller than the row) with its blocks in the
     middle. After the alignment rules above, so it wins on its tiers.
     3.36 — centred to `rise`: the column stays as tall as its blocks and
     starts at its written place; its top is the offset plus half of what
     the visible part has over it, so it rises with the page to the middle
     and holds there. Its height comes from a script (`--he-hold-h`); with
     none, or a column taller than the visible part, it holds at the offset. */
  const stackedAt = (c: (typeof columns)[number], tier: (typeof TIERS)[number]) =>
    (tier === 'mobile' && Boolean(row.reverseOnMobile)) ||
    (writtenAt(tier) ? writtenAt(tier)!.trim().split(/\s+/).length < 2 : spanAt(c.width, tier) >= 12);
  let held = false;
  for (const c of columns) {
    const sticky = c.sticky;
    if (!sticky?.at?.length) continue;
    const offset = sticky.offset && isLength(sticky.offset) ? sticky.offset.trim() : '0px';
    const decls: Decl[] = [['position', 'sticky'], ['top', offset], ['align-self', 'start']];
    if (sticky.center && sticky.rise) decls[1] = ['top', `max(${offset},calc(${offset} + (100svh - ${offset} - var(--he-hold-h,100svh))/2))`];
    else if (sticky.center) decls.push(['min-height', `min(100%,calc(100svh - ${offset}))`], ['display', 'flex'], ['flex-direction', 'column'], ['justify-content', 'center']);
    for (const tier of TIERS) {
      if (!sticky.at.includes(tier) || stackedAt(c, tier)) continue;
      held = true;
      parts.push(`@media ${TIER_RANGE[tier]}{${block(`${root}>.he-c-${c.id}`, decls)}}`);
    }
  }
  if (held && row.clip) parts.push(`.he-row.he-b-${row.id}{overflow:clip}`);

  // 3.23 — scoped to this row: a column id is unique only inside its row, and `.he-c-c0` alone hid every row's first column.
  for (const column of columns) {
    parts.push(blockStyleToCss(column.id, column.style, 'he-c', false, `${root}>`));
  }

  return parts.filter(Boolean).join('');
}

/** Every styled block on a page, as one stylesheet. */
export function blocksStyleToCss(blocks: { id: string; style?: BlockStyle }[]): string {
  return blocks.map((b) => blockStyleToCss(b.id, b.style)).filter(Boolean).join('');
}
