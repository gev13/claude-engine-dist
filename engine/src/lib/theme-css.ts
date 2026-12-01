import { blogCss } from './blogCss';
import { careersCss } from './careersLook';
import { headingSpaceCss } from './headingSpace';
import { FILL_FACES, OWN_FACES, SUBSET_RANGES } from './fontFaces';
import { FONT_CATALOGUE } from './fontCatalogue';
import { chromeCss } from './chromeCss';
import {
  BREAKPOINTS,
  BUTTON_VARIANTS,
  FONT_STACKS,
  TYPE_ROLES,
  type BreakpointKey,
  type Theme,
  type TypeRole,
  isColor,
  isUsableLength as isLength,
  isLineHeight,
  isShadow,
  roleVar,
} from './theme';
import { CUT_BUTTON_FILL, CUT_BUTTON_RING, cutLegs, cutLines, cutPolygon, cutVars, leafClip, leafRadii } from './shape';
import { fieldsExtraCss } from './fieldsCss';
import { wholeWordsCss } from './wholeWords';

/* ═══════════════════════════════════════════════════════════════════════════
   Theme → CSS
   ───────────────────────────────────────────────────────────────────────────
   Pure, so it is unit-testable without a database or a browser.

   The output is a set of custom-property declarations, nothing more. Every
   component already reads these properties (globals.css declares the mockup
   values as their defaults), so a responsive override is just the same
   variable re-declared inside a media query — no component needs to know that
   a theme exists.

   Validation happens here a second time, after zod. The schema is the gate,
   but this function is what actually writes into a <style> element, so it
   refuses to emit a value it has not itself checked. A rejected value is
   dropped and the built-in default wins.
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Last line of defence. Nothing that could terminate a declaration, open an
 * at-rule or close the <style> element may pass, whatever the schema thought.
 */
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

/* ── Colours and layout ───────────────────────────────────────────────────── */

/**
 * Theme colour → the Tailwind token it overrides. Mapping onto the existing
 * token names rather than inventing parallel ones means every utility class in
 * the codebase (`bg-ink`, `text-ash`, `border-hairline`) follows the theme for
 * free.
 */
export const COLOR_TOKENS: Record<string, string> = {
  background: '--color-ink',
  surface: '--color-surface',
  surfaceRaised: '--color-surface-2',
  textPrimary: '--color-bone',
  textBody: '--color-ash',
  textMuted: '--color-smoke',
  primary: '--color-flare',
  primaryHover: '--color-flare-hot',
  primarySoft: '--color-flare-soft',
  hairline: '--color-hairline',
  rule: '--color-rule',
  link: '--he-link',
  linkHover: '--he-link-hover',
  selection: '--he-selection',
};

/** The colour tokens of one palette, checked — exported for a page that takes the alternate palette (2.19). */
export function colorDecls(theme: Theme, which: 'colors' | 'colorsAlt' | 'colorsAlt2' = 'colors'): Decl[] {
  const out: Decl[] = [];
  const colors = theme[which] ?? {};
  for (const [key, token] of Object.entries(COLOR_TOKENS)) {
    push(out, token, (colors as Record<string, string | undefined>)[key], isColor);
  }
  return out;
}

/* Meaning colours and the chart series. Emitted only where a site set one —
   the drawn-in defaults live in `globals.css` like every other `--he-*`, so an
   untouched site's CSS is byte for byte what it was. */
function statusDecls(theme: Theme): Decl[] {
  const out: Decl[] = [];
  const status = theme.status ?? {};
  push(out, '--he-gap', theme.gap, isLength);
  if (typeof theme.motion === 'number' && Number.isFinite(theme.motion) && theme.motion >= 0) {
    out.push(['--he-motion', String(theme.motion)]);
  }

  const blockText = theme.blockText ?? {};
  push(out, '--he-block-lead', blockText.lead, isLength);
  push(out, '--he-block-text', blockText.text, isLength);
  push(out, '--he-block-small', blockText.small, isLength);
  push(out, '--he-block-body', blockText.body, isLength);
  push(out, '--he-block-card', blockText.card, isLength);

  push(out, '--he-status-success', status.success, isColor);
  push(out, '--he-status-warning', status.warning, isColor);
  push(out, '--he-status-danger', status.danger, isColor);
  push(out, '--he-status-rating', status.rating, isColor);

  (theme.chart ?? []).forEach((value, i) => {
    // The properties are one-based, matching what the stylesheet reads.
    push(out, `--he-chart-${i + 1}`, value, isColor);
  });

  return out;
}

function layoutDecls(theme: Theme): Decl[] {
  const out: Decl[] = [];
  const layout = theme.layout ?? {};
  push(out, '--container-shell', layout.containerWidth, isLength);
  push(out, '--spacing-gutter', layout.gutter, isLength);
  push(out, '--he-radius', layout.radius, isLength);
  push(out, '--he-title-measure', layout.titleWidth, isLength);
  push(out, '--he-intro-gap', layout.introGap, isLength);
  push(out, '--he-intro-measure', layout.introWidth, isLength);
  return out;
}

/**
 * 3.22 — every property `globals.css` declares from a palette colour, with
 * that declaration. `tests/theme.test.ts` reads the stylesheet and fails when
 * the two lists drift apart.
 */
export const PALETTE_FOLLOWERS: Decl[] = [
  ['--he-link', 'var(--color-flare-soft)'],
  ['--he-link-hover', 'var(--color-flare-hot)'],
  ['--he-selection', 'var(--color-flare)'],
  ['--he-body-color', 'var(--color-bone)'],
  ['--he-lede-color', 'var(--color-bone)'],
  ['--he-eyebrow-color', 'var(--he-label-color, var(--color-smoke))'],
  ['--he-h1-color', 'var(--color-bone)'],
  ['--he-h2-color', 'var(--color-bone)'],
  ['--he-h3-color', 'var(--color-bone)'],
  ['--he-h4-color', 'var(--color-bone)'],
  ['--he-h5-color', 'var(--color-bone)'],
  ['--he-h6-color', 'var(--color-bone)'],
  ['--he-btn-primary-bg', 'var(--color-flare)'],
  ['--he-btn-primary-text', 'var(--color-bone)'],
  ['--he-btn-primary-hover-bg', 'var(--color-flare-hot)'],
  ['--he-btn-primary-hover-text', 'var(--color-ink)'],
  ['--he-btn-outline-text', 'var(--color-bone)'],
  ['--he-btn-outline-border', 'var(--color-rule)'],
  ['--he-btn-outline-hover-bg', 'var(--color-surface)'],
  ['--he-btn-outline-hover-text', 'var(--color-bone)'],
  ['--he-btn-outline-hover-border', 'var(--color-bone)'],
  ['--he-btn-ghost-text', 'var(--color-bone)'],
  ['--he-btn-ghost-hover-text', 'var(--color-flare-soft)'],
];

/* ── Typography ───────────────────────────────────────────────────────────── */

const TRANSFORMS = ['none', 'uppercase', 'lowercase', 'capitalize'];
const DECORATIONS = ['none', 'underline', 'line-through'];
const STYLES = ['normal', 'italic'];
const WEIGHTS = ['100', '200', '300', '400', '500', '600', '700', '800', '900'];

function typographyDecls(theme: Theme): Decl[] {
  const out: Decl[] = [];
  const typography = theme.typography ?? {};

  for (const role of TYPE_ROLES) {
    const base = typography[role]?.base;
    if (!base) continue;
    const v = roleVar(role);

    if (base.family && base.family in FONT_STACKS) {
      out.push([`--he-${v}-family`, FONT_STACKS[base.family]]);
    }
    push(out, `--he-${v}-size`, base.size, isLength);
    push(out, `--he-${v}-weight`, base.weight, isKeyword(WEIGHTS));
    push(out, `--he-${v}-style`, base.style, isKeyword(STYLES));
    push(out, `--he-${v}-color`, base.color, isColor);
    push(out, `--he-${v}-transform`, base.transform, isKeyword(TRANSFORMS));
    push(out, `--he-${v}-decoration`, base.decoration, isKeyword(DECORATIONS));
    push(out, `--he-${v}-line`, base.lineHeight, isLineHeight);
    push(out, `--he-${v}-tracking`, base.letterSpacing, isLength);
  }

  return out;
}

/** The responsive half: only size, line height and tracking vary per width. */
function adaptiveDecls(theme: Theme, breakpoint: BreakpointKey): Decl[] {
  const out: Decl[] = [];
  const typography = theme.typography ?? {};

  for (const role of TYPE_ROLES as readonly TypeRole[]) {
    const step = typography[role]?.[breakpoint];
    if (!step) continue;
    const v = roleVar(role);
    push(out, `--he-${v}-size`, step.size, isLength);
    push(out, `--he-${v}-line`, step.lineHeight, isLineHeight);
    push(out, `--he-${v}-tracking`, step.letterSpacing, isLength);
  }

  // 3.13 — block text sizes on phones.
  if (breakpoint === 'mobile') {
    push(out, '--he-block-lead', theme.blockTextMobile?.lead, isLength);
    push(out, '--he-block-text', theme.blockTextMobile?.text, isLength);
    push(out, '--he-block-small', theme.blockTextMobile?.small, isLength);
    push(out, '--he-block-body', theme.blockTextMobile?.body, isLength);
    push(out, '--he-block-card', theme.blockTextMobile?.card, isLength);
  }

  // 3.13 — the site's gap on this tier.
  if (breakpoint === 'tablet') push(out, '--he-gap', theme.gapTablet, isLength);
  if (breakpoint === 'mobile') push(out, '--he-gap', theme.gapMobile, isLength);

  // 3.13 — the buttons' padding and label size on this tier.
  const buttons = theme.buttons?.[breakpoint];
  push(out, '--he-btn-px', buttons?.paddingX, isLength);
  push(out, '--he-btn-py', buttons?.paddingY, isLength);
  push(out, '--he-btn-size', buttons?.fontSize, isLength);

  const brand = theme.brand ?? {};
  if (breakpoint === 'mobile') push(out, '--he-logo-height', brand.logoHeightMobile, isLength);

  // 3.22 — the content column's width on this tier.
  const layout = theme.layout ?? {};
  const container = { laptop: layout.containerWidthLaptop, tablet: layout.containerWidthTablet, mobile: layout.containerWidthMobile }[breakpoint];
  push(out, '--container-shell', container, isLength);

  return out;
}

/* ── Buttons ──────────────────────────────────────────────────────────────── */

function buttonDecls(theme: Theme): Decl[] {
  const out: Decl[] = [];
  const buttons = theme.buttons ?? {};

  push(out, '--he-btn-radius', buttons.radius, isLength);
  push(out, '--he-btn-px', buttons.paddingX, isLength);
  push(out, '--he-btn-py', buttons.paddingY, isLength);
  push(out, '--he-btn-size', buttons.fontSize, isLength);
  push(out, '--he-btn-tracking', buttons.letterSpacing, isLength);
  push(out, '--he-btn-transform', buttons.transform, isKeyword(TRANSFORMS));

  for (const variant of BUTTON_VARIANTS) {
    const style = buttons[variant];
    if (!style) continue;
    push(out, `--he-btn-${variant}-bg`, style.background, isColor);
    push(out, `--he-btn-${variant}-text`, style.text, isColor);
    push(out, `--he-btn-${variant}-border`, style.border, isColor);
    push(out, `--he-btn-${variant}-border-width`, style.borderWidth, isLength);
    push(out, `--he-btn-${variant}-hover-bg`, style.hoverBackground, isColor);
    push(out, `--he-btn-${variant}-hover-text`, style.hoverText, isColor);
    push(out, `--he-btn-${variant}-hover-border`, style.hoverBorder, isColor);
    push(out, `--he-btn-${variant}-arrow`, style.arrow, isColor);
  }

  return out;
}

/**
 * The typeface overrides for each language, as `:lang()` rules.
 *
 * `<html lang>` already follows the locale — it is what a screen reader
 * switches pronunciation on — so the language is already in the document and
 * CSS can read it. No JavaScript, no per-page branching, and a rule that
 * costs nothing on a site that speaks one language, because none is emitted.
 *
 * The locale is interpolated into a selector, so it is held to the shape a
 * locale actually has rather than trusted.
 */
const LOCALE_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

function localeFontCss(theme: Theme, selector: string): string {
  const byLocale = theme.localeFonts ?? {};
  const parts: string[] = [];

  for (const [locale, fonts] of Object.entries(byLocale)) {
    if (!LOCALE_PATTERN.test(locale)) continue;
    const decls: Decl[] = [];
    if (fonts?.display && fonts.display in FONT_STACKS) decls.push(['--font-display', FONT_STACKS[fonts.display]]);
    if (fonts?.sans && fonts.sans in FONT_STACKS) decls.push(['--font-sans', FONT_STACKS[fonts.sans]]);
    if (fonts?.mono && fonts.mono in FONT_STACKS) decls.push(['--font-mono', FONT_STACKS[fonts.mono]]);
    /* 3.35 — the whole language in one face. The roles, a block's own face,
       the nav, buttons and the rest name a face outright rather than read
       the three variables, so the face is set on every element, firmly
       enough to outbid them; code keeps its own. The variables follow too,
       for anything that reads them. */
    const all = fonts?.all && fonts.all in FONT_STACKS ? FONT_STACKS[fonts.all] : undefined;
    if (all) {
      if (!fonts?.display) decls.push(['--font-display', all]);
      if (!fonts?.sans) decls.push(['--font-sans', all]);
    }
    if (decls.length) parts.push(block(`${selector}:lang(${locale})`, decls));
    if (all) parts.push(`${selector}:lang(${locale}) :not(code,kbd,pre,samp,code *,kbd *,pre *,samp *){font-family:${all}!important}`);
  }

  return parts.join('');
}

/* 3.33 — a language's heading scale. `zoom` rather than a size, because a
   heading's size comes from the theme, a block's own style or a clamp; a
   factor on top reaches them all with one rule, and nothing can outbid it. */
function localeTypographyCss(theme: Theme, selector: string): string {
  const parts: string[] = [];
  const HEADS = ':is(h1,h2,h3,h4,h5,h6)';
  const scale = (n: unknown) => (typeof n === 'number' && n >= 0.4 && n <= 1.2 ? String(n) : undefined);
  for (const [locale, type] of Object.entries(theme.localeTypography ?? {})) {
    if (!LOCALE_PATTERN.test(locale)) continue;
    const root = `${selector}:lang(${locale})`;
    const all = scale(type?.headingScale);
    const phone = scale(type?.headingScaleMobile);
    if (all) parts.push(`${root} ${HEADS}{zoom:${all}}`);
    if (phone) parts.push(`@media (max-width:768px){${root} ${HEADS}{zoom:${phone}}}`);
    if (type?.hyphens) parts.push(`${root} ${HEADS}{hyphens:auto}`);
    if (type?.wholeWords === true && theme.wholeWords !== true) parts.push(wholeWordsCss(root));
  }
  // 3.39 — whole words in every language.
  if (theme.wholeWords === true) parts.push(wholeWordsCss(selector));
  return parts.join('');
}

/* ── 2.21: corners, panels, button extras, eyebrow marker, header links ──── */

/** The fallback cut, per kind of element, when a size is not given — the pattern book's sizes. */
export const CUT_SIZES = { cards: 20, buttons: 10, inputs: 8, chips: 6, images: 24, panel: 28 } as const;

/** 3.29 — a leaf's radius when none is given, per kind. */
export const LEAF_SIZES = { cards: 48, buttons: 16, inputs: 20, chips: 12, images: 40, panel: 72 } as const;

/** Classes that wear the input shape: every text field the site draws. */
const INPUT_SELECTOR = ':is(input.he-fb__input:not([type=file]),textarea.he-fb__input,.he-nl__input,.he-srch__input,.he-field)';
/** …and the chip shape: choices, filters and category chips. */
const CHIP_SELECTOR = ':is(.he-fb__choice>span,.he-proj__chip,.he-chip)';
const BUTTON_SELECTOR = ':is(.he-btn,.he-cbtn:not(.is-text))';

/** The cut lines as background longhands, so the element's own background colour stays. */
function lineDecls(lines: ReturnType<typeof cutLines>): Decl[] {
  if (!lines) return [];
  return [
    ['background-image', lines.image],
    ['background-position', lines.position],
    ['background-size', lines.size],
    ['background-repeat', 'no-repeat'],
  ];
}

/**
 * 3.2 — field colours. Background *colour*, not the shorthand, so a cut
 * field keeps its drawn edge lines; chips only while unchosen, so a chosen
 * chip keeps the accent.
 */
function fieldCss(theme: Theme, scope: string): string {
  const f = theme.fields ?? {};
  const field: Decl[] = [];
  push(field, 'background-color', f.background, isColor);
  push(field, 'border-color', f.border, isColor);
  push(field, 'color', f.text, isColor);
  // 3.27 — the fields' size: one-line fields and drop-downs, then every field's corners and padding, then a text box.
  const box = `${scope}:is(input.he-fb__input:not([type=file]),select.he-fb__input,button.he-fb__input,textarea.he-fb__input,.he-nl__input,.he-field)`;
  const sized: string[] = [];
  if (f.height && isLength(f.height)) sized.push(block(`${scope}:is(input.he-fb__input:not([type=file]),select.he-fb__input,button.he-fb__input,.he-nl__input,input.he-field)`, [['height', f.height], ['padding-block', '0']]));
  const shape: Decl[] = [];
  push(shape, 'border-radius', f.radius, isLength);
  push(shape, 'padding-inline', f.paddingInline, isLength);
  if (shape.length) sized.push(block(box, shape));
  if (f.textareaHeight && isLength(f.textareaHeight)) sized.push(block(`${scope}textarea.he-fb__input`, [['min-height', f.textareaHeight], ['height', f.textareaHeight]]));
  // 3.33 — frosted fields, and a shadow under them.
  const frost: Decl[] = [];
  if (typeof f.blur === 'number' && f.blur >= 0 && f.blur <= 40) frost.push(['backdrop-filter', `blur(${f.blur}px)`]);
  push(frost, 'box-shadow', f.shadow, isShadow);
  if (frost.length) sized.push(block(box, frost));
  // 3.37 — the placeholder, and a text box's own corners, top padding and grip.
  sized.push(fieldsExtraCss(f, scope));
  if (field.length === 0) return sized.join('');
  const chip = field.filter(([property]) => property !== 'color');
  return block(`${scope}${INPUT_SELECTOR}`, field) + (chip.length ? block(`${scope}.he-fb__choice input:not(:checked)+span`, chip) : '') + sized.join('');
}

function shapeCss(theme: Theme, scope: string): string {
  const parts: string[] = [];
  const shape = theme.shape ?? {};
  const at = (selector: string) => `${scope}${selector}`;

  // Cards clip through a variable every card rule already carries (`clip-path: var(--he-card-clip, none)`).
  const card = cutLegs(shape.cards, CUT_SIZES.cards);
  // 3.3 — boxes drawn like cards (the contained FAQ) square off with them.
  if (card) parts.push(block(scope ? scope.trim() : ':root', [['--he-card-radius', '0px'], ['--he-box-radius', '0px'], ['--he-card-clip', cutPolygon(card)]]));
  // 3.17 — a bordered box cut like a card (the contained FAQ) keeps its border along the cuts.
  if (card) parts.push(block(at('.he-faq.is-contained'), [['--he-cut-line', 'var(--color-hairline)'], ...lineDecls(cutLines(card, 0.67))]));

  /* 3.29 — a leaf: the radius goes through the variable every card rule
     reads, so a bordered card's edge follows the curve, and the clip as
     well, for the one rule that composes the radius with a value of its own
     (where a four-value variable is invalid and falls back to square). */
  const cardLeaf = leafRadii(shape.cards, LEAF_SIZES.cards);
  if (cardLeaf) parts.push(block(scope ? scope.trim() : ':root', [['--he-card-radius', cardLeaf], ['--he-box-radius', cardLeaf], ['--he-card-clip', leafClip(cardLeaf)]]));

  /* 3.38.2 — a clip cuts a card's own shadow away too. Where a card has a
     shadow, a leaf is drawn by the radius alone, the card clipping its
     contents to the same curve, so the shadow falls outside; cut corners
     cannot be a radius, so the careers list drops the shadow under its cut
     cards instead. Only the cards that carry the clip themselves. */
  const careersShadow = theme.careers?.cardShadow?.trim();
  const shadowed = [
    careersShadow && isShadow(careersShadow) ? '.he-jobcards>.he-jobc' : '',
    '.he-ucard.he-ch:is(.he-ch--lift,.he-ch--grow,.he-ch--shadow,.he-ch--tilt)',
    '.he-proj.has-body:not(.is-overlay,.is-metro) .he-proj__item.he-ch:is(.he-ch--lift,.he-ch--grow,.he-ch--shadow,.he-ch--tilt)',
    '.he-fgrid.has-lift.is-pos-floating>.he-fgrid__item',
  ].filter(Boolean);
  if (cardLeaf) parts.push(block(shadowed.map(at).join(','), [['clip-path', 'none'], ['overflow', 'clip'], ['border-radius', 'var(--he-card-radius)']]));
  // A hover shadow on a wrapper round a clipped card (a linked card, a post list's item) takes the card's curve.
  if (cardLeaf) parts.push(block([':is(a,li).he-ch:has(>.he-ucard)', 'li.he-ch:has(>.he-news__card)'].map(at).join(','), [['border-radius', 'var(--he-card-radius)']]));
  // A drop shadow has no spread: a shadow with one (four lengths before its colour) stays clipped.
  const lengths = careersShadow ? careersShadow.replace(/\([^)]*\)/g, '()').split(/\s+/).length - 1 : 0;
  if (card && careersShadow && isShadow(careersShadow) && lengths === 3) {
    parts.push(block(at('.he-jobcards'), [['filter', `drop-shadow(${careersShadow})`]]));
    parts.push(block(at('.he-jobcards>.he-jobc'), [['box-shadow', 'none']]));
  }

  const image = cutLegs(shape.images, CUT_SIZES.images);
  const imageLeaf = leafRadii(shape.images, LEAF_SIZES.images);
  if (imageLeaf) parts.push(block(scope ? scope.trim() : ':root', [['--he-image-clip', leafClip(imageLeaf)]]));
  if (image) parts.push(block(scope ? scope.trim() : ':root', [['--he-image-clip', cutPolygon(image)]]));

  const input = cutLegs(shape.inputs, CUT_SIZES.inputs);
  if (input) {
    const lines = cutLines(input);
    parts.push(block(at(INPUT_SELECTOR), [['clip-path', cutPolygon(input)], ['border-radius', '0'], ['--he-cut-line', 'color-mix(in srgb,currentColor 30%,transparent)'], ...lineDecls(lines)]));
  }

  const inputLeaf = leafRadii(shape.inputs, LEAF_SIZES.inputs);
  if (inputLeaf) parts.push(block(at(INPUT_SELECTOR), [['border-radius', inputLeaf]]));

  const chipLeaf = leafRadii(shape.chips, LEAF_SIZES.chips);
  if (chipLeaf) parts.push(block(at(CHIP_SELECTOR), [['border-radius', chipLeaf]]));

  const chip = cutLegs(shape.chips, CUT_SIZES.chips);
  if (chip) {
    const lines = cutLines(chip);
    parts.push(block(at(CHIP_SELECTOR), [['clip-path', cutPolygon(chip)], ['border-radius', '0'], ['--he-cut-line', 'color-mix(in srgb,currentColor 30%,transparent)'], ...lineDecls(lines)]));
    // The focus ring sat outside the chip, where the clip now cuts it off: draw it inside.
    parts.push(block(at('.he-fb__choice input:focus-visible+span'), [['outline-offset', '-4px']]));
  }

  // A leaf button is an ordinary radius, so its border and glow follow it.
  const buttonLeaf = leafRadii(shape.buttons, LEAF_SIZES.buttons);
  if (buttonLeaf) parts.push(block(at(BUTTON_SELECTOR), [['border-radius', buttonLeaf]]));

  // Buttons are painted, so the glow below follows the cut instead of being clipped by it.
  const button = cutLegs(shape.buttons, CUT_SIZES.buttons);
  if (button) {
    parts.push(
      block(at(BUTTON_SELECTOR), [
        ...cutVars(button),
        ['background', 'none'],
        ['border-color', 'transparent'],
        ['border-radius', '0'],
        // 3.15 — the edge is a ring behind the label (CUT_BUTTON_RING), as thick as the real border.
        ['position', 'relative'],
        ['isolation', 'isolate'],
        ['--he-bx', 'var(--he-bw,0px)'],
      ]),
    );
    // A library button's border is always 2px, whatever its variant's width says.
    parts.push(block(at('.he-cbtn:not(.is-text)'), [['--he-bx', '2px']]));
    parts.push(
      block(at(`${BUTTON_SELECTOR}::before`), [
        ['content', "''"],
        ['position', 'absolute'],
        ['inset', 'calc(-1 * var(--he-bx,0px))'],
        ['z-index', '-1'],
        ['background', 'var(--he-bl)'],
        ['clip-path', CUT_BUTTON_RING],
        ['pointer-events', 'none'],
      ]),
    );
    // 3.15.1 — the fill, one shape inside the edge.
    parts.push(
      block(at(`${BUTTON_SELECTOR}::after`), [
        ['content', "''"],
        ['position', 'absolute'],
        ['inset', '0'],
        ['z-index', '-1'],
        ['background', 'var(--he-bf)'],
        ['clip-path', CUT_BUTTON_FILL],
        ['pointer-events', 'none'],
      ]),
    );
    for (const [variant, classes] of [
      ['primary', ['.he-btn-primary', '.he-cbtn.is-primary']],
      ['outline', ['.he-btn-outline', '.he-cbtn.is-outline']],
      ['ghost', ['.he-btn-ghost']],
    ] as const) {
      const list = (suffix = '') => classes.map((c) => at(`${c}${suffix}`)).join(',');
      parts.push(
        block(list(), [
          ['--he-bf', `var(--he-btn-${variant}-bg)`],
          ['--he-bl', `var(--he-btn-${variant}-border)`],
          ['--he-bw', variant === 'outline' ? `var(--he-btn-outline-border-width,2px)` : `var(--he-btn-${variant}-border-width,0px)`],
        ]),
      );
      parts.push(block(list(':hover'), [['--he-bf', `var(--he-btn-${variant}-hover-bg)`], ['--he-bl', `var(--he-btn-${variant}-hover-border)`]]));
    }
    parts.push(block(at('.he-cbtn.is-soft'), [['--he-bf', 'color-mix(in srgb,currentColor 12%,transparent)'], ['--he-bl', 'transparent'], ['--he-bw', '0px']]));
    parts.push(block(at('.he-cbtn.is-soft:hover'), [['--he-bf', 'color-mix(in srgb,currentColor 22%,transparent)']]));
    // The contextual button on a flare band keeps its own colours.
    parts.push(block(at('.he-btn.bg-ink'), [['--he-bf', 'var(--color-ink)'], ['--he-bl', 'transparent']]));
    parts.push(block(at('.he-btn.bg-ink:hover'), [['--he-bf', 'var(--color-surface)']]));
  }

  const buttons = theme.buttons ?? {};
  const glow = buttons.glow;
  if (glow && (glow.size ?? 0) > 0) {
    const size = Math.max(0, Math.min(60, Math.round(glow.size ?? 0)));
    const colour = glow.color && isColor(glow.color) ? glow.color : 'color-mix(in srgb,var(--he-btn-primary-bg) 55%,transparent)';
    // 3.17 — a button with a fill of its own glows in it (`--he-btn-glow-c`).
    parts.push(block(at(':is(.he-btn-primary,.he-cbtn.is-primary)'), [['filter', `drop-shadow(0 0 ${size}px var(--he-btn-glow-c,${colour}))`]]));
  }
  if (buttons.font && buttons.font in FONT_STACKS) parts.push(block(scope ? scope.trim() : ':root', [['--he-btn-font', FONT_STACKS[buttons.font]!]]));
  if (buttons.icon === 'cell') {
    // The arrow in a compartment of its own: full height, a thin divider before it.
    parts.push(
      // `.he-btn`'s label is a text node, so its arrow is its only element; a library button's label is a span.
      block(`${at('.he-btn>svg:last-child')},${at('.he-cbtn:not(.is-text):not(.is-icon-only)>svg:last-child:not(:first-child)')}`, [
        ['box-sizing', 'content-box'],
        ['padding', 'var(--he-btn-py) 15px'],
        // 3.17 — the label centred between the edge and the divider: as much room after it as before (less its tracking).
        ['margin', 'calc(-1 * var(--he-btn-py)) calc(-1 * var(--he-btn-px)) calc(-1 * var(--he-btn-py)) max(4px, calc(var(--he-btn-px) - 10px - var(--he-btn-tracking, 0px)))'],
        ['border-left', buttons.divider === 'solid' ? '2px solid currentColor' : '1px solid color-mix(in srgb,currentColor 32%,transparent)'],
      ]),
    );
  }
  if (buttons.weight) parts.push(block(at(':is(.he-btn,.he-cbtn)'), [['font-weight', buttons.weight]]));

  // 3.9 — a variant's arrow in a colour of its own.
  for (const [variant, classes] of [
    ['primary', ['.he-btn-primary', '.he-cbtn.is-primary']],
    ['outline', ['.he-btn-outline', '.he-cbtn.is-outline']],
    ['ghost', ['.he-btn-ghost']],
  ] as const) {
    if (buttons[variant]?.arrow && isColor(buttons[variant]!.arrow!)) {
      parts.push(block(classes.map((c) => at(`${c}>svg:last-child`)).join(','), [['color', `var(--he-btn-${variant}-arrow)`]]));
    }
  }

  // 3.6 — the arrow turned to point up and right; only its drawing turns, so a cell's divider stays put.
  if (buttons.arrow === 'diagonal') {
    parts.push(
      block(`${at('.he-btn>svg:last-child>path')},${at('.he-cbtn:not(.is-text):not(.is-icon-only)>svg:last-child:not(:first-child)>path')}`, [
        ['transform-box', 'fill-box'],
        ['transform-origin', 'center'],
        // Turned, a horizontal arrow spans less; a little larger keeps it the size it was.
        ['transform', 'rotate(-45deg) scale(1.3)'],
      ]),
    );
  }
  // 3.28 — the arrow's drawing, size, place and motion.
  const arrows = `${at('.he-btn>svg:last-child')},${at('.he-cbtn:not(.is-text):not(.is-icon-only)>svg:last-child:not(:first-child)')}`;
  if (buttons.arrowStyle === 'filled') parts.push(block(`${at('.he-btn>svg:last-child>path')},${at('.he-cbtn>svg:last-child:not(:first-child)>path')}`, [['fill', 'currentColor'], ['stroke-linejoin', 'round']]));
  if (buttons.arrowSize && isLength(buttons.arrowSize)) {
    // Every button's arrow, the text buttons' too.
    // 3.37 — and the careers cards' button, whose arrow is its only drawing.
    parts.push(block(`${at('.he-btn>svg:last-child')},${at('.he-cbtn:not(.is-icon-only)>svg:last-child:not(:first-child)')},${at('.he-jobc__btn>svg:last-child')}`, [['width', buttons.arrowSize], ['height', buttons.arrowSize]]));
  }
  if (typeof buttons.arrowStroke === 'number' && Number.isFinite(buttons.arrowStroke) && buttons.arrowStroke >= 0.5 && buttons.arrowStroke <= 4) {
    parts.push(block(`${at('.he-btn>svg:last-child')},${at('.he-cbtn:not(.is-icon-only)>svg:last-child:not(:first-child)')},${at('.he-jobc__btn>svg:last-child')}`, [['stroke-width', String(buttons.arrowStroke)]]));
  }
  /* 3.38.2 — the line in screen pixels: a stroke in the drawing's own units
     thins as the arrow shrinks (2.4 of 24 units is 1px at 10px). The width is
     written on the shapes themselves, which `vector-effect` must be, as it is
     not inherited. */
  if (typeof buttons.arrowLine === 'number' && Number.isFinite(buttons.arrowLine) && buttons.arrowLine >= 0.5 && buttons.arrowLine <= 4) {
    const shapes = ['.he-btn>svg:last-child>*', '.he-cbtn:not(.is-icon-only)>svg:last-child:not(:first-child)>*', '.he-jobc__btn>svg:last-child>*'];
    parts.push(block(shapes.map(at).join(','), [['stroke-width', String(buttons.arrowLine)], ['vector-effect', 'non-scaling-stroke']]));
  }
  if (buttons.arrowGap && isLength(buttons.arrowGap)) parts.push(block(at(':is(.he-btn,.he-cbtn):has(>svg:last-child)'), [['gap', buttons.arrowGap]]));
  if (buttons.arrowHover === 'slide') {
    parts.push(
      `${at(':is(.he-btn,.he-cbtn):hover>svg:last-child:not(:first-child)')},${at('.he-btn:hover>svg:last-child')}{animation:he-arrow-slide calc(400ms * var(--he-motion,1)) cubic-bezier(0.645,0.045,0.355,1)}`,
      '@keyframes he-arrow-slide{0%{translate:0;opacity:1}45%{translate:60%;opacity:0}55%{translate:-60%;opacity:0}100%{translate:0;opacity:1}}',
      `@media (prefers-reduced-motion:reduce){${arrows}{animation:none!important}}`,
    );
  }
  /* 3.38.4 — a diagonal arrow turns to point right under the pointer and on
     keyboard focus: the buttons' arrow is drawn pointing right and turned by
     the diagonal rule above, so it goes back to its drawing; the careers
     card's is drawn diagonal, so it turns a quarter. The turned arrow keeps
     the diagonal's 1.3 unless a scale is set. Only the turn moves;
     with less motion it is there at once. */
  if (buttons.arrowHover === 'turn') {
    const turned = ['.he-btn:is(:hover,:focus-visible)>svg:last-child>path', '.he-cbtn:not(.is-text):not(.is-icon-only):is(:hover,:focus-visible)>svg:last-child:not(:first-child)>path'];
    const card = '.he-jobc:is(:hover,:focus-within) .he-jobc__btn>svg:last-child>path';
    const moving = ['.he-btn>svg:last-child>path', '.he-cbtn:not(.is-text):not(.is-icon-only)>svg:last-child:not(:first-child)>path', '.he-jobc__btn>svg:last-child>path'];
    parts.push(block(moving.map(at).join(','), [['transition', 'transform calc(200ms * var(--he-motion,1)) ease']]));
    const scale = typeof buttons.arrowTurnScale === 'number' && Number.isFinite(buttons.arrowTurnScale) && buttons.arrowTurnScale >= 0.5 && buttons.arrowTurnScale <= 3 ? buttons.arrowTurnScale : 1.3;
    if (buttons.arrow === 'diagonal') parts.push(block(turned.map(at).join(','), [['transform', `rotate(0deg) scale(${scale})`]]));
    parts.push(block(at('.he-jobc__btn>svg:last-child>path'), [['transform-box', 'fill-box'], ['transform-origin', 'center']]));
    parts.push(block(at(card), [['transform', 'rotate(45deg)']]));
    parts.push(`@media (prefers-reduced-motion:reduce){${moving.map(at).join(',')}{transition:none}}`, `${moving.map((s) => at(`.he-reduce-motion ${s}`)).join(',')}{transition:none}`);
  }
  // 3.28 — "Text" buttons under the pointer.
  if ((buttons.textHoverColor && isColor(buttons.textHoverColor)) || buttons.textUnderline === false) {
    parts.push(
      block(at('.he-cbtn.is-text:hover'), [
        ...(buttons.textHoverColor && isColor(buttons.textHoverColor) ? ([['color', buttons.textHoverColor]] as Decl[]) : []),
        ...(buttons.textUnderline === false ? ([['border-color', 'transparent']] as Decl[]) : []),
      ]),
    );
  }
  // 3.28 — a true large size.
  const large = buttons.large;
  if (large && ((large.height && isLength(large.height)) || (large.paddingX && isLength(large.paddingX)) || (large.fontSize && isLength(large.fontSize)))) {
    parts.push(
      block(at('.he-cbtn.is-large:not(.is-icon-only,.is-text)'), [
        ...(large.height && isLength(large.height) ? ([['height', large.height], ['padding-block', '0']] as Decl[]) : []),
        ...(large.paddingX && isLength(large.paddingX) ? ([['padding-inline', large.paddingX]] as Decl[]) : []),
        ...(large.fontSize && isLength(large.fontSize) ? ([['font-size', large.fontSize]] as Decl[]) : []),
      ]),
    );
  }

  // 3.6 — "Read more" as words alone.
  if (buttons.more === 'none') parts.push(block(at('.he-more__icon'), [['display', 'none']]));
  // 3.17.1 — the "Read more" links' own weight.
  if (buttons.moreWeight && ['400', '500', '600', '700', '800'].includes(buttons.moreWeight)) parts.push(block(at('.he-more'), [['font-weight', buttons.moreWeight]]));

  // 2.22 — every "Read more" arrow (`.he-more__icon`, an svg or a text arrow) on a small tinted circle.
  if (buttons.more === 'circle') {
    parts.push(
      block(at('.he-more__icon'), [
        ['display', 'inline-grid'],
        ['place-items', 'center'],
        ['box-sizing', 'content-box'],
        ['width', '14px'],
        ['height', '14px'],
        ['padding', '7px'],
        ['border-radius', '50%'],
        ['background', 'color-mix(in srgb,currentColor 14%,transparent)'],
        ['line-height', '1'],
        ['font-size', '12px'],
      ]),
    );
    parts.push(block(at('.he-more'), [['gap', '10px']]));
  }

  const eyebrow = theme.eyebrow ?? {};
  if (eyebrow.marker === 'none') parts.push(block(at('.he-eyebrow__rule'), [['display', 'none']]));
  if (eyebrow.marker === 'dot') {
    parts.push(block(at('.he-eyebrow__rule'), [['width', '6px'], ['height', '6px'], ['border-radius', '50%'], ['animation', 'none']]));
    parts.push(block(at('.he-eyebrow'), [['gap', '10px']]));
  }
  if (eyebrow.markerColor && isColor(eyebrow.markerColor)) parts.push(block(at('.he-eyebrow__rule'), [['background-color', eyebrow.markerColor]]));

  const panel = theme.panel ?? {};
  const panelDecls: Decl[] = [];
  push(panelDecls, '--he-panel-inset', panel.inset, isLength);
  push(panelDecls, '--he-panel-gap', panel.gap, isLength);
  push(panelDecls, '--he-panel-bg', panel.background, isColor);
  const panelCut = cutLegs(panel.shape, CUT_SIZES.panel);
  if (panelCut) panelDecls.push(['--he-panel-clip', cutPolygon(panelCut)]);
  const panelLeaf = leafRadii(panel.shape, LEAF_SIZES.panel);
  if (panelLeaf) panelDecls.push(['--he-panel-clip', leafClip(panelLeaf)]);
  if (panelDecls.length) parts.push(block(scope ? scope.trim() : ':root', panelDecls));

  const nav = theme.nav ?? {};
  const navDecls: Decl[] = [];
  if (nav.font && nav.font in FONT_STACKS) navDecls.push(['--he-nav-family', FONT_STACKS[nav.font]!]);
  push(navDecls, '--he-nav-size', nav.size, isLength);
  push(navDecls, '--he-nav-weight', nav.weight, isKeyword(['300', '400', '500', '600', '700']));
  push(navDecls, '--he-nav-transform', nav.transform, isKeyword(TRANSFORMS));
  push(navDecls, '--he-nav-tracking', nav.letterSpacing, isLength);
  push(navDecls, '--he-nav-gap', nav.gap, isLength);
  push(navDecls, '--he-nav-color', nav.color, isColor);
  push(navDecls, '--he-nav-active', nav.activeColor, isColor);
  // Unlayered, after the stylesheet's own defaults, which live in the components layer.
  if (navDecls.length) parts.push(block(scope ? scope.trim() : ':root', navDecls));
  // 3.29 — the current page's link underlined: the header's, and the open menu's (which marks it while this is on).
  if (nav.activeUnderline === true) {
    const offset = nav.underlineOffset && isLength(nav.underlineOffset) ? nav.underlineOffset : '6px';
    const line: Decl[] = [['text-decoration-line', 'underline'], ['text-decoration-thickness', '1px'], ['text-underline-offset', offset]];
    parts.push(block(at('.he-hdr__link.is-active'), line));
    parts.push(block(at(':is(.he-menu__row,.he-menu__sub a,.he-menu a)[aria-current=page]'), [['color', 'var(--he-nav-active,var(--color-flare-soft))'], ...line]));
  }

  return parts.join('');
}

function brandDecls(theme: Theme): Decl[] {
  const out: Decl[] = [];
  push(out, '--he-logo-height', theme.brand?.logoHeight, isLength);
  // 3.23 — the numbered pages under a list.
  const pager = theme.pager ?? {};
  if (pager.shape === 'square') out.push(['--he-pager-radius', '8px']);
  push(out, '--he-pager-active-bg', pager.activeBackground, isColor);
  push(out, '--he-pager-active-text', pager.activeText, isColor);
  push(out, '--he-pager-border', pager.border, isColor);
  if (pager.font === 'body') out.push(['--he-pager-family', 'inherit']);
  return out;
}

/* ── Assembly ─────────────────────────────────────────────────────────────── */

function block(selector: string, decls: Decl[]): string {
  if (decls.length === 0) return '';
  const body = decls.map(([property, value]) => `${property}:${value}`).join(';');
  return `${selector}{${body}}`;
}

export type ThemeCssOptions = {
  /** Where the properties are declared. `:root` for the live site. */
  selector?: string;
  /**
   * Emit the per-breakpoint overrides. The admin preview turns this off: it is
   * a fixed-width panel, so a real media query there would report the width of
   * the browser rather than of the thing being previewed.
   */
  responsive?: boolean;
};

/**
 * Render a theme as a stylesheet. Returns an empty string when the theme sets
 * nothing, so an untouched site ships no extra bytes at all.
 */
export function themeToCss(theme: Theme, options: ThemeCssOptions = {}): string {
  const selector = options.selector ?? ':root';
  const responsive = options.responsive ?? true;

  // A caller-supplied selector still ends up in a <style> element.
  const safeSelector = /^[a-zA-Z0-9_.#:\[\]="'-]+$/.test(selector) ? selector : ':root';

  const parts: string[] = [];

  const rootDecls: Decl[] = [
    ...colorDecls(theme),
    ...statusDecls(theme),
    ...layoutDecls(theme),
    ...typographyDecls(theme),
    ...buttonDecls(theme),
    ...brandDecls(theme),
  ];
  parts.push(block(safeSelector, rootDecls));

  if (responsive) {
    for (const { key, maxWidth } of BREAKPOINTS) {
      const decls = adaptiveDecls(theme, key);
      if (decls.length === 0) continue;
      parts.push(`@media (max-width:${maxWidth}px){${block(safeSelector, decls)}}`);
    }
  }

  // The visitor's alternate palette (GL6). The switch stamps data-scheme="alt"
  // on <html>; with the switch off nothing can stamp it, so these rules are
  // inert even when a palette is saved.
  if (theme.chrome?.themeToggle && safeSelector === ':root') {
    parts.push(block(':root[data-scheme="alt"]', colorDecls(theme, 'colorsAlt')));
  }

  /* 2.19 (T31) — the same palette on one section or one page: a section
     marked "alternate colours" in the Design panel carries this class. The
     tokens inherit, so everything inside it follows; emitted only once an
     alternate palette has been saved. */
  /* 3.22 — the properties that name a palette colour (a heading's colour is
     `var(--color-bone)`) were resolved once, at the root, so a section in
     another palette kept the page's heading, link and button colours. The
     section re-points each one the site has not set outright. */
  const own = new Set(rootDecls.map(([property]) => property));
  const followers: Decl[] = PALETTE_FOLLOWERS.filter(([property]) => !own.has(property));
  const alt = colorDecls(theme, 'colorsAlt');
  if (alt.length > 0 && safeSelector === ':root') {
    parts.push(block('.he-scheme-alt', [...alt, ['color', 'var(--color-bone)'], ...followers]));
  }
  // 3.22 — the second alternate palette, the same way.
  const alt2 = colorDecls(theme, 'colorsAlt2');
  if (alt2.length > 0 && safeSelector === ':root') {
    parts.push(block('.he-scheme-alt2', [...alt2, ['color', 'var(--color-bone)'], ...followers]));
  }

  parts.push(localeFontCss(theme, safeSelector));
  parts.push(localeTypographyCss(theme, safeSelector));
  parts.push(shapeCss(theme, safeSelector === ':root' ? '' : `${safeSelector} `));
  parts.push(fieldCss(theme, safeSelector === ':root' ? '' : `${safeSelector} `));

  /* 3.3 — a panel's content lines up with the content outside panels: its
     shell gives back the panel's inset at every width. */
  if (theme.panel?.alignContent === true && safeSelector === ':root') {
    const shells = '.he-panel>.shell,.he-panel>*>.shell,.he-ftr.is-panel>.shell';
    const inset = 'min(var(--he-panel-inset,24px),3vw)';
    parts.push(`${shells}{padding-inline:max(12px,calc(var(--he-gutter-m,20px) - ${inset}))}`);
    parts.push(`@media (width>=48rem){${shells}{padding-inline:calc(32px - ${inset})}}`);
    parts.push(`@media (width>=64rem){${shells}{padding-inline:max(16px,calc(var(--spacing-gutter) - ${inset}))}}`);
  }

  if (safeSelector === ':root') parts.push(phoneLayoutCss(theme));

  /* 3.1 — no line under each section or above the footer. A section is a
     child of main, or the first thing inside its styled wrapper or row. */
  // 3.8 — headings fill each line before wrapping.
  if (theme.layout?.titleWrap === 'wrap') parts.push(`${safeSelector === ':root' ? '' : `${safeSelector} `}:is(h1,h2,h3,h4){text-wrap:wrap}`);

  /* 3.23 — a library block inside a column: no band padding of its own. Zero
     specificity, so a Design panel spacing (one class) still wins. */
  if (theme.layout?.nestedFlush === true && safeSelector === ':root') {
    parts.push(':where(.he-nested section){padding-block:0}');
    // 3.27 — and a slider in a column starts at the column's edge, as the blocks beside it do, not a page gutter in.
    parts.push(':where(.he-nested) .he-car__viewport:not(.is-edge) .he-car__track{--pad:0px}');
  }
  // 3.28 — the Text block's words start at the top when there is no heading above them.
  if (theme.layout?.proseTop === 'heading' && safeSelector === ':root') {
    parts.push('.he-prose-bare>div:first-child>:first-child{margin-top:0}');
  }
  // 3.23 — the space under an eyebrow, before its heading.
  if (theme.layout?.eyebrowGap && isLength(theme.layout.eyebrowGap) && safeSelector === ':root') {
    parts.push(`.he-site .he-eyebrow{margin-bottom:${theme.layout.eyebrowGap}}`);
  }

  // 3.38 — a face's missing alphabets drawn from another face.
  if (safeSelector === ':root') {
    const fill = fontFillCss(theme.fontFill);
    if (fill) parts.push(fill);
  }

  // 3.37 — the bands' and cards' paragraphs at the theme's sizes, where set; in the details layer, so a block's own type still wins.
  if (safeSelector === ':root') {
    const sizes = blockBodyCss(theme);
    if (sizes) parts.push(sizes);
  }

  // 3.36 — at least this much between a heading and the text after it, on the tiers asked for.
  if (safeSelector === ':root') {
    const floor = headingSpaceCss(theme.layout?.headingSpace, theme.careers?.cardPartGap);
    if (floor) parts.push(floor);
  }

  // 3.26 — rich text, set from the theme; unlayered, so it beats the `prose-edge` utility.
  if (safeSelector === ':root') {
    const rich = richTextCss(theme.richText);
    if (rich) parts.push(rich);
  }

  // 3.28 — how the entrances move.
  if (safeSelector === ':root') {
    const entrance = entranceCss(theme.entrance);
    if (entrance) parts.push(entrance);
  }

  // 3.28 — the blog's details.
  if (safeSelector === ':root') {
    const blog = blogCss(theme.blog);
    if (blog) parts.push(blog);
  }

  // 3.30 — the careers pages' own type.
  if (safeSelector === ':root') {
    const careers = careersCss(theme.careers);
    if (careers) parts.push(careers);
  }

  // 3.28 — the header's, menus' and footer's details.
  if (safeSelector === ':root') {
    const chrome = chromeCss(theme.chrome);
    if (chrome) parts.push(chrome);
  }

  // 3.24 — text links under the pointer: an underline, or a line that sweeps out to the left and back in from the right.
  if (safeSelector === ':root') {
    const links = linkHoverCss(theme.links);
    if (links) parts.push(links);
  }

  if (theme.layout?.sectionRules === false && safeSelector === ':root') {
    // 3.23 — and the sections inside a project's or a post's article, which sit one level deeper.
    parts.push('#main>*,#main>[class*="he-b-"]>*,#main>article>*,#main>article>[class*="he-b-"]>*,.he-ftr{border-bottom-width:0}.he-ftr{border-top-width:0}');
  }

  // Link underline is a rule rather than a variable: there is no sensible
  // "unset" value for text-decoration that inherits correctly.
  if (theme.linkUnderline === true) {
    parts.push('.prose-edge a,.he-link{text-decoration:underline;text-underline-offset:2px}');
  }

  return parts.filter(Boolean).join('');
}

/**
 * 3.38 — for each face given a fill, its own family name declared again over
 * the fill face's files for each alphabet the face does not carry, each with
 * that alphabet's unicode-range: the browser then takes those letters from
 * the fill, wherever the face is named, and the face's own letters as before.
 */
const FILE = /^[a-z0-9-]+\.woff2$/;
function fontFillCss(fill: Theme['fontFill']): string {
  if (!fill) return '';
  const out: string[] = [];
  const centre = (weight: string) => {
    const [a, b] = weight.split(' ').map(Number);
    return b === undefined ? a! : (a! + b) / 2;
  };
  for (const [key, fillKey] of Object.entries(fill)) {
    const face = FONT_CATALOGUE.find((f) => f.key === key);
    const from = FONT_CATALOGUE.find((f) => f.key === fillKey);
    if (!face || !from || face === from) continue;
    const files = FILL_FACES[from.family] ?? [];
    /* 3.38.1 — one copy for each style and weight the face itself has, under
       its own weight range: a copy at the fill's narrower range is the closer
       match for ordinary text, and with no Latin in it the browser then drew
       every Latin letter from the next face in the stack. No italic copy for
       a face without an italic. Of a static fill, the file nearest each weight. */
    for (const [style, weight] of OWN_FACES[face.family] ?? []) {
      if (!/^(normal|italic)$/.test(style) || !/^\d{3}( \d{3})?$/.test(weight)) continue;
      for (const subset of Object.keys(SUBSET_RANGES)) {
        if (face.scripts.includes(subset)) continue;
        const candidates = files.filter(([st, , sub, file]) => st === style && sub === subset && FILE.test(file));
        if (!candidates.length) continue;
        const best = candidates.reduce((a, b) => (Math.abs(centre(b[1]) - centre(weight)) < Math.abs(centre(a[1]) - centre(weight)) ? b : a));
        out.push(`@font-face{font-family:'${face.family.replace(/'/g, '')}';font-style:${style};font-weight:${weight};font-display:swap;src:url('/fonts/google/${best[3]}') format('woff2');unicode-range:${SUBSET_RANGES[subset]}}`);
      }
    }
  }
  return out.join('');
}

/** 3.37 — the drawn paragraph sizes replaced by the theme's: everywhere when set, on phones only when only the phone size is. */
const BODY_TEXT = '.he-lbody';
const CARD_TEXT = ':is(.he-ocard__body,.he-ocard__points li,.he-plst__excerpt,.he-ucard__body)';
function blockBodyCss(theme: Theme): string {
  const out: string[] = [];
  for (const [key, selector] of [['body', BODY_TEXT], ['card', CARD_TEXT]] as const) {
    const wide = theme.blockText?.[key];
    const phone = theme.blockTextMobile?.[key];
    const rule = `@layer he-details{${selector}{font-size:var(--he-block-${key})}}`;
    if (wide && isLength(wide)) out.push(rule);
    else if (phone && isLength(phone)) out.push(`@media (max-width:768px){${rule}}`);
  }
  return out.join('');
}

/**
 * 3.15 — the phone layout rules from Appearance → Layout. Each is written
 * only when set, and each loses to a section's own spacing in its Design tab:
 * the rules that could clash are `:where()` (no weight) or custom properties.
 *
 * - The side padding is `--he-gutter-m`, read by every shell (and, with
 *   aligned panels, by a panel's shell less the panel's inset), so all
 *   content lines up.
 * - The space between sections is a margin on every section after the
 *   first; the sections' own padding above and below goes, except a panel's,
 *   which is the room inside its box. A panel takes the space through
 *   `--he-panel-mt`/`--he-panel-mb`, which its margins read.
 * - The space between a section's parts is the gap under its heading, the
 *   intro's gap and `--he-gap`.
 */
function phoneLayoutCss(theme: Theme): string {
  const layout = theme.layout ?? {};
  const rules: string[] = [];
  const gutter = layout.gutterMobile;
  if (gutter && isLength(gutter)) rules.push(`:root{--he-gutter-m:${gutter}}`);
  const gap = layout.sectionGapMobile;
  if (gap && isLength(gap)) {
    rules.push(
      `:where(#main>*+*){margin-top:${gap}}`,
      // The band's padding sits on the section or, in the classic blocks, on its inner shell.
      ':where(#main>:not(.he-panel)),:where(#main>:not(.he-panel)>section),:where(#main>:not(.he-panel)>.shell),:where(#main>:not(.he-panel)>section>.shell){padding-block:0}',
      `#main>*{--he-panel-mt:${gap};--he-panel-mb:0px}`,
      '#main>:first-child{--he-panel-mt:initial}#main>:last-child{--he-panel-mb:initial}#main>* *{--he-panel-mt:initial;--he-panel-mb:initial}',
    );
  }
  // 3.17 — the space under the first section (the hero), after the rule above.
  const first = layout.firstGapMobile;
  if (first && isLength(first)) rules.push(`:where(#main>:first-child+*){margin-top:${first}}`, `#main>:first-child+*{--he-panel-mt:${first}}`);
  const item = layout.itemGapMobile;
  if (item && isLength(item)) {
    // A gap set for phones on its own (3.13) keeps the cards' gap.
    rules.push(`:root{${theme.gapMobile ? '' : `--he-gap:${item};`}--he-intro-gap:${item}}`, `.he-head{margin-bottom:0}.he-head+*{margin-top:${item}}`,
      // A heading that shares a grid with its content (the FAQ) has only the space above; two columns and several lists stack this far apart.
      ':is(div,section):has(>.he-head+*){row-gap:0}',
      `:is(.he-cols2,.he-lists){row-gap:${item}}`,
      // 3.15.1 — the heading column's last line keeps no margin of its own, so the gap is exactly the setting.
      '.he-cols2>:first-child>:last-child{margin-bottom:0}',
      // 3.16 — a list's small title is a heading too: the same space under it.
      `.he-ilist__title{margin-bottom:${item}}`,
    );
  }
  return rules.length ? `@media (max-width:768px){${rules.join('')}}` : '';
}

const EASINGS = { soft: 'cubic-bezier(0.2,0.7,0.2,1)', ease: 'ease', easeOut: 'ease-out', easeInOut: 'ease-in-out', linear: 'linear' } as const;

/* 3.28 — the entrances' distance, length and easing, over the drawn ones; the
   slow fade keeps its own length. Nothing when unset. */
export function entranceCss(entrance: Theme['entrance']): string {
  if (!entrance) return '';
  const out: string[] = [];
  const ms = typeof entrance.duration === 'number' && entrance.duration >= 0 && entrance.duration <= 3000 ? entrance.duration : undefined;
  const ease = entrance.easing ? EASINGS[entrance.easing] : undefined;
  if (ms !== undefined || ease) {
    const d = (own: number) => `calc(${ms ?? own}ms * var(--he-motion,1))`;
    const e = (own: string) => ease ?? own;
    const soft = EASINGS.soft;
    out.push(
      `.he-reveal:not(.he-reveal--fadeSlow,.he-reveal--blur){transition:opacity ${d(700)} ${e('ease-out')},transform ${d(800)} ${e(soft)}}`,
      `.he-reveal.he-reveal--blur{transition:opacity ${d(700)} ${e('ease-out')},filter ${d(900)} ${e('ease-out')},transform ${d(800)} ${e(soft)}}`,
      `.he-reveal:is(.he-reveal--left,.he-reveal--right) .shell{transition:transform ${d(800)} ${e(soft)}}`,
      `.he-ri.is-anim:not(.he-ri--fadeSlow){animation-duration:${d(700)};animation-timing-function:${e(soft)}}`,
    );
  }
  const distance = entrance.distance && isLength(entrance.distance) ? entrance.distance : undefined;
  if (distance) {
    out.push(
      `.he-reveal-on .he-reveal--rise:not(.is-in){transform:translateY(${distance})}`,
      `.he-ri--rise.is-anim{animation-name:he-ri-rise-own}@keyframes he-ri-rise-own{from{opacity:0;translate:0 ${distance}}}`,
    );
  }
  const slow = entrance.slowDuration;
  if (typeof slow === 'number' && slow >= 0 && slow <= 5000) out.push(`:root{--he-rv-slow:${slow}ms}`);
  return out.join('');
}

/* 3.24 — the text links a "link hover" reaches, each with what counts as pointing at it: a card's
   link line answers the whole card, which is the link. (3.28) Each belongs to an area, which can
   choose its own hover; the footer's contact links are reached only when theirs is chosen. */
type LinkArea = 'header' | 'menu' | 'footer' | 'contacts' | 'body';
const LINK_TARGETS: readonly [target: string, hover: string, area: LinkArea][] = [
  ['.he-hdr__link', '.he-hdr__link:hover', 'header'],
  ['.he-ftr__links a', '.he-ftr__links a:hover', 'footer'],
  ['.he-ftr__legal a', '.he-ftr__legal a:hover', 'footer'],
  ['.he-menu__sub a', '.he-menu__sub a:hover', 'menu'],
  ['.he-more', 'a:hover .he-more,.he-more:hover', 'body'],
  // 3.28 — a card whose "Learn more" is a link of its own answers only that link.
  ['.he-fgrid__more', '.he-fgrid:not(.is-links-own) .he-fgrid__item:hover .he-fgrid__more,a.he-fgrid__more:hover', 'body'],
  ['.he-card__more', 'a.he-card:hover .he-card__more', 'body'],
  ['.he-ftr__contacts a>span', '.he-ftr__contacts a:hover>span', 'contacts'],
];

export function linkHoverCss(links: Theme['links']): string {
  const all = links?.hover === 'underline' || links?.hover === 'sweep' ? links.hover : undefined;
  const areas = links?.areas ?? {};
  const styleOf = (area: LinkArea) => {
    const own = areas[area];
    if (own) return own;
    return area === 'contacts' ? undefined : all;
  };
  const underline = LINK_TARGETS.filter(([, , area]) => styleOf(area) === 'underline');
  const sweep = LINK_TARGETS.filter(([, , area]) => styleOf(area) === 'sweep');
  if (underline.length === 0 && sweep.length === 0) return '';
  const width = links?.lineWidth && isLength(links.lineWidth) ? links.lineWidth : 'max(1px,0.08em)';
  const out: string[] = [];
  if (underline.length) {
    out.push(`${underline.map(([, on]) => on).join(',')}{text-decoration:underline;text-decoration-thickness:${width};text-underline-offset:0.25em}`);
  }
  if (sweep.length) {
    const targets = sweep.map(([target]) => target).join(',');
    const hovers = sweep.map(([, on]) => on).join(',');
    const still = hovers
      .split(',')
      .map((on) => `.he-reduce-motion ${on}`)
      .join(',');
    out.push(
      `:root{--he-sweep-w:${width}}` +
        `${targets}{background-image:linear-gradient(currentColor,currentColor);background-repeat:no-repeat;background-origin:content-box;background-position:0 100%;background-size:0% var(--he-sweep-w)}` +
        `${hovers}{animation:he-link-sweep calc(400ms * var(--he-motion,1)) cubic-bezier(0.58,0.3,0.005,1) forwards}` +
        '@keyframes he-link-sweep{0%{background-size:100% var(--he-sweep-w);background-position:0 100%}50%{background-size:0% var(--he-sweep-w);background-position:0 100%}50.01%{background-size:0% var(--he-sweep-w);background-position:100% 100%}100%{background-size:100% var(--he-sweep-w);background-position:100% 100%}}' +
        `@media (prefers-reduced-motion:reduce){${hovers}{animation:none;background-size:100% var(--he-sweep-w)}}` +
        `${still}{animation:none;background-size:100% var(--he-sweep-w)}`,
    );
  }
  return out.join('');
}

/* 3.26 — rich text from the theme. Each rule only when its value is set; the
   heading's space after it is written before the space above one, so a
   heading straight after another takes the space above. */
export function richTextCss(rich: Theme['richText']): string {
  if (!rich) return '';
  const len = (v: string | undefined) => (v && isLength(v) ? v : undefined);
  const out: string[] = [];
  if (rich.text === 'body') out.push('.prose-edge{font-size:var(--he-body-size);line-height:var(--he-body-line)}');
  const scale = rich.headingScale;
  if (typeof scale === 'number' && scale >= 0.5 && scale <= 1.5) {
    out.push(`.prose-edge h2{font-size:calc(var(--he-h2-size) * ${scale})}.prose-edge h3{font-size:calc(var(--he-h3-size) * ${scale})}`);
  }
  // 3.30 — the headings' own type, after the scale so a size of their own wins.
  const headingFace = rich.headingFont === 'body' ? 'var(--he-body-family)' : rich.headingFont === 'display' ? 'var(--font-display)' : undefined;
  const heading = [
    ['font-family', headingFace],
    ['font-size', len(rich.headingSize)],
    ['font-weight', rich.headingWeight && /^[3-8]00$/.test(rich.headingWeight) ? rich.headingWeight : undefined],
    ['line-height', rich.headingLine && isLineHeight(rich.headingLine) ? rich.headingLine : undefined],
    ['letter-spacing', len(rich.headingTracking)],
    ['color', rich.headingColor && isColor(rich.headingColor) ? rich.headingColor : undefined],
  ].filter(([, v]) => v !== undefined);
  if (heading.length) out.push(`.prose-edge :is(h2,h3){${heading.map(([p, v]) => `${p}:${v}`).join(';')}}`);
  const gap = len(rich.paragraphGap);
  if (gap) out.push(`.prose-edge>*+*{margin-top:${gap}}`);
  const after = len(rich.headingBottom);
  if (after) out.push(`.prose-edge :is(h2,h3,h4)+*{margin-top:${after}}`);
  const top = len(rich.headingTop);
  if (top) out.push(`.prose-edge :is(h2,h3){margin-top:${top}}`);
  const subTop = len(rich.subheadingTop);
  if (subTop) out.push(`.prose-edge h4{margin-top:${subTop}}`);
  // 3.28 — and on phones.
  const topM = len(rich.headingTopMobile);
  const subTopM = len(rich.subheadingTopMobile);
  if (topM || subTopM) out.push(`@media (max-width:768px){${topM ? `.prose-edge :is(h2,h3){margin-top:${topM}}` : ''}${subTopM ? `.prose-edge h4{margin-top:${subTopM}}` : ''}}`);
  const indent = len(rich.listIndent);
  if (rich.listMarker === 'disc' || rich.listMarker === 'none') {
    out.push(`.prose-edge ul{list-style:${rich.listMarker === 'disc' ? 'disc' : 'none'};padding-left:${indent ?? (rich.listMarker === 'disc' ? '1.2em' : '0')}}.prose-edge ul>li{padding-left:0}.prose-edge ul>li::before{content:none}`);
  } else if (indent) {
    out.push(`.prose-edge ul>li{padding-left:${indent}}`);
  }
  if (indent) out.push(`.prose-edge ol{padding-left:${indent}}`);
  // 3.38.2 — the marker's size and colour.
  const markSize = len(rich.listMarkerSize);
  const markColor = rich.listMarkerColor && isColor(rich.listMarkerColor) ? rich.listMarkerColor.trim() : undefined;
  if (rich.listMarker === 'disc') {
    if (markSize) {
      // Drawn, so its size is exact: a dot in the middle of the indent, level with the first line's middle.
      const pad = indent ?? '1.2em';
      out.push(`.prose-edge ul{list-style:none}.prose-edge ul>li{position:relative}.prose-edge ul>li::before{content:'';position:absolute;left:calc(${pad} / -2 - ${markSize} / 2);top:calc(0.5lh - ${markSize} / 2);width:${markSize};height:${markSize};border-radius:50%;background:${markColor ?? 'currentColor'}}`);
    } else if (markColor) out.push(`.prose-edge ul>li::marker{color:${markColor}}`);
  } else if (rich.listMarker !== 'none' && (markSize || markColor)) {
    out.push(`.prose-edge ul>li::before{${markSize ? `width:${markSize};` : ''}${markColor ? `background:${markColor}` : ''}}`);
  }
  const listGap = len(rich.listGap);
  if (listGap) out.push(`.prose-edge li+li{margin-top:${listGap}}`);
  return out.join('');
}
