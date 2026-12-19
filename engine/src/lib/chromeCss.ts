import { CHROME_GRAMMAR, type Chrome } from './chrome';
import { FONT_STACKS } from './theme';
import { typeRule } from './typeStyle';

/* ═══════════════════════════════════════════════════════════════════════════
   3.28 — the header's, menus' and footer's last details, as CSS
   ───────────────────────────────────────────────────────────────────────────
   Every rule is written only when its value is set, so an untouched site gets
   an empty string and the drawn look. The rules are unlayered (they go out
   with the theme), which beats the components layer whatever the selector;
   among themselves and the unlayered blocks of library.css they carry an
   extra class where they must win.

   Values land in a <style> element: each is checked again here against the
   grammar its schema used, and dropped when it fails.
   ═══════════════════════════════════════════════════════════════════════════ */

const { COLOR, LENGTH, LINE, BOX, SHADOW, FACE, CODE, GAP } = CHROME_GRAMMAR;
const ok = (re: RegExp, v: unknown): v is string => typeof v === 'string' && re.test(v.trim());
const len = (v: unknown) => (ok(LENGTH, v) ? v.trim() : undefined);
/** 3.38.1 — a footer gap, which may be fluid. */
const fluidGap = (v: unknown) => (ok(GAP, v) ? v.trim() : undefined);
const col = (v: unknown) => (ok(COLOR, v) ? v.trim() : undefined);
const box = (v: unknown) => (ok(BOX, v) ? v.trim().replace(/\s+/g, ' ') : undefined);
const line = (v: unknown) => (ok(LINE, v) ? v.trim() : undefined);
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined);
const weight = (v: unknown) => (typeof v === 'string' && /^[3-8]00$/.test(v) ? v : undefined);
const time = (ms: number) => `calc(${ms}ms * var(--he-motion,1))`;

function decls(list: [string, string | number | undefined][]): string {
  return list
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([p, v]) => `${p}:${v}`)
    .join(';');
}
function rule(selector: string, list: [string, string | number | undefined][]): string {
  const body = decls(list);
  return body ? `${selector}{${body}}` : '';
}

/** Tier media queries, widest first, as the rest of the theme writes them. */
const TIERS = [
  ['base', ''],
  ['laptop', '(max-width:1440px)'],
  ['tablet', '(max-width:1024px)'],
  ['mobile', '(max-width:768px)'],
] as const;

function headerCss(h: NonNullable<Chrome['header']>): string[] {
  const out: string[] = [];

  /* 2.1 — the compact dropdown. The panel's own transform centres it; the start alignment takes it off. */
  const d = h.dropdown;
  if (d) {
    const panel = '.he-hdr .he-mega--compact';
    const bg = col(d.background);
    const blur = num(d.blur, 0, 40);
    out.push(
      rule(panel, [
        ['top', len(d.top) ? `calc(100% + ${len(d.top)})` : undefined],
        ['width', len(d.width)],
        ['max-width', len(d.width) ? 'none' : undefined],
        ['background', bg],
        ['backdrop-filter', blur !== undefined ? `blur(${blur}px)` : undefined],
        ['border', d.border === false ? '0' : undefined],
        ['border-radius', len(d.radius)],
        ['padding', box(d.padding)],
      ]),
    );
    if (d.align === 'start') out.push(`${panel}{left:0;transform:none}`);
    if (len(d.width)) out.push(`${panel} .he-mega__links{display:grid;gap:0}`);
    const item = `${panel} .he-mega__group a`;
    const height = len(d.itemHeight);
    out.push(
      rule(item, [
        ['display', height ? 'flex' : undefined],
        ['align-items', height ? 'center' : undefined],
        ['min-height', height],
        // The words' own line no taller than the item, so the height is the item's.
        ['line-height', height ? '1.2' : undefined],
        ['font-size', len(d.itemSize)],
        ['padding', box(d.itemPadding)],
        ['color', col(d.itemColor)],
        ['border-radius', len(d.itemRadius)],
        ['transition', col(d.itemHoverColor) || col(d.itemHoverBackground) ? `color ${time(d.duration ?? 150)},background-color ${time(d.duration ?? 150)}` : undefined],
      ]),
    );
    if (height || box(d.itemPadding)) out.push(`${panel} .he-mega__group ul{gap:0}`);
    out.push(
      rule(`${item}:hover`, [
        ['color', col(d.itemHoverColor)],
        ['background-color', col(d.itemHoverBackground)],
      ]),
    );
    const ms = num(d.duration, 0, 3000);
    if (ms !== undefined) {
      // Kept in the page while closed (Header.tsx), so it can fade out as well as in.
      const rise = len(d.rise) ?? '8px';
      out.push(
        `${panel}{animation:none;opacity:0;visibility:hidden;translate:0 ${rise};transition:opacity ${time(ms)} ease,translate ${time(ms)} ease,visibility 0s linear ${time(ms)}}`,
        `${panel}.is-shown{opacity:1;visibility:visible;translate:0 0;transition:opacity ${time(ms)} ease,translate ${time(ms)} ease,visibility 0s}`,
        `.he-reduce-motion ${panel}{transition:none}`,
        `@media (prefers-reduced-motion:reduce){${panel}{transition:none}}`,
      );
    }
  }

  /* 2.1 — the other top links dim while one is pointed at or open. */
  if (h.dimSiblings) {
    const to = (num(h.dimOpacity, 0, 100) ?? 50) / 100;
    out.push(`.he-hdr__nav>ul:has(>li:is(:hover,:focus-within))>li:not(:hover,:focus-within)>.he-hdr__link{opacity:${to}}`);
    out.push(`.he-hdr__nav>ul>li>.he-hdr__link{transition:color ${time(h.linkDuration ?? 150)} ease,opacity ${time(h.linkDuration ?? 150)} ease}`);
  } else if (h.linkDuration !== undefined && num(h.linkDuration, 0, 3000) !== undefined) {
    out.push(`.he-hdr .he-hdr__link{transition:color ${time(h.linkDuration)} ease}`);
  }

  /* 2.2b — two bars for the menu icon (Header.tsx draws them). */
  if (h.menuIcon === 'bars') {
    out.push(
      rule(':root', [
        ['--he-mi-w', len(h.menuIconWidth)],
        ['--he-mi-s', len(h.menuIconShort)],
        ['--he-mi-t', len(h.menuIconThickness)],
        ['--he-mi-gap', len(h.menuIconGap)],
        ['--he-mi-c', col(h.menuIconColor)],
      ]),
    );
    if (h.menuIconHover === 'grow') out.push('.he-hdr__toggle:hover .he-hdr__bars{transform:scale(1.06);opacity:0.75}');
  }

  /* 2.2c — side padding per tier; (3.37) top and bottom too, inside the bar's height (its box is border-box). */
  if (h.padding) {
    for (const [tier, query] of TIERS) {
      const s = h.padding[tier];
      const r = rule('.he-hdr .he-hdr__inner', [
        ['padding-left', len(s?.left)],
        ['padding-right', len(s?.right)],
        ['padding-top', len(s?.top)],
        ['padding-bottom', len(s?.bottom)],
      ]);
      if (r) out.push(query ? `@media ${query}{${r}}` : r);
    }
  }

  const classic = (h.variant ?? 'classic') === 'classic';
  /* 3.37 — the classic header: the space from the last link's words to what follows the links, where the links show.
     Today that space is the bar's column gap (--he-gap, unset 24px) and the link's own end padding (12px); the
     actions take the difference as a margin. Above the collapse width only, and on desktops ≤1440 its own. */
  if (classic) {
    const from = { laptop: 1441, tablet: 1025, mobile: 769 }[h.collapseAt ?? 'tablet'];
    const gap = (value: string) => `.he-hdr--classic .he-hdr__actions{margin-inline-start:calc(${value} - var(--he-gap,24px) - 12px)}`;
    const base = len(h.actionsGap);
    const laptop = h.collapseAt === 'laptop' ? undefined : len(h.actionsGapLaptop);
    if (base) out.push(`@media (min-width:${from}px){${gap(base)}}`);
    if (laptop) out.push(`@media (min-width:${from}px) and (max-width:1440px){${gap(laptop)}}`);
  }
  /* 3.37 — no empty track for the part hidden at a width (the menu button above the collapse, the links below it):
     each item takes a column of its own, so the side padding is the distance to the last thing in the bar. And with
     no line under the bar, no edge either, so the bar is exactly its height. A centred phone logo places its own. */
  if (h.exactEdges && classic) {
    out.push('.he-hdr--classic:not(.is-logo-center) .he-hdr__inner{grid-template-columns:auto minmax(0,1fr);grid-auto-flow:column;grid-auto-columns:auto}');
    if (h.border === false) out.push('.he-hdr--classic .he-hdr__bar{border-bottom-width:0}');
  }

  /* 2.2d — the header button, the same on phones (the phones' own padding is in library.css). */
  const ctaMs = num(h.ctaDuration, 0, 3000);
  const cta = rule('.he-hdr .he-hdr__cta.he-btn', [
    ['display', len(h.ctaHeight) ? 'inline-flex' : undefined],
    ['align-items', len(h.ctaHeight) ? 'center' : undefined],
    ['height', len(h.ctaHeight)],
    ['min-height', len(h.ctaHeight) ? '0' : undefined],
    ['padding', box(h.ctaPadding)],
    ['padding-block', len(h.ctaHeight) && !box(h.ctaPadding) ? '0' : undefined],
    ['font-size', len(h.ctaSize)],
    ['font-weight', weight(h.ctaWeight)],
    ['transition-duration', ctaMs !== undefined ? time(ctaMs) : undefined],
  ]);
  if (cta) out.push(cta);

  /* 3.30 — the classic header's links at the right, beside the buttons. */
  if (h.navPlace === 'end' && (h.variant ?? 'classic') === 'classic') out.push('.he-hdr--classic .he-hdr__nav{justify-self:end}');

  /* 2.2e — no glass on phones. */
  if (h.glassPhones === false) out.push('@media (max-width:768px){.he-hdr .he-hdr__bar{backdrop-filter:none}}');

  /* 2.2f — the top links' colour on a project's page. */
  const project = col(h.projectLinkColor);
  if (project) out.push(`.he-site:has(article.he-prj) .he-hdr__link:not(:hover,.is-active,.is-open){color:${project}}`);
  return out;
}

function menuCss(m: NonNullable<Chrome['mobileMenu']>): string[] {
  const out: string[] = [];
  const fs = '.he-menu.is-fullscreen';

  /* 2.3a — sub-items as a second column (Header.tsx); the others dim, the open one moves right. */
  if (m.submenuLayout === 'beside') {
    const by = len(m.shiftBy) ?? '16px';
    out.push(
      `@media (min-width:769px){` +
        // A full-width menu: the list and the sub-items as two columns (centred up and down when the menu is).
        `${fs}.is-sub-beside:not(.has-column) .he-menu__body{display:grid;grid-template-columns:minmax(0,max-content) minmax(0,1fr);column-gap:clamp(40px,8vw,140px);align-items:start}` +
        `${fs}.is-sub-beside.is-v-center:not(.has-column) .he-menu__body{align-content:center}` +
        `${fs}.is-sub-beside:not(.has-column) .he-menu__body>:not(.he-menu__list,.he-menu__beside){grid-column:1/-1}` +
        // (3.28.1) A column menu keeps its list as it is; the sub-items open to the right of the column.
        `${fs}.is-sub-beside.has-column{overflow:visible}` +
        `${fs}.is-sub-beside.has-column .he-menu__list{position:relative}` +
        `${fs}.is-sub-beside.has-column .he-menu__beside{position:absolute;top:0;left:calc(100% + var(--he-menu-col-pad,clamp(20px,5vw,72px)) + clamp(40px,6vw,96px));width:max-content;max-width:40vw}` +
        `${fs}.is-sub-beside .he-menu__beside .he-menu__sub{padding:10px 0 0}` +
        `${fs}.is-sub-beside .he-menu__beside .he-menu__sub a{font:inherit;font-family:var(--font-display);font-size:var(--he-menu-size,clamp(32px,6vw,72px));font-weight:var(--he-menu-weight,700);line-height:var(--he-menu-line,1.05);letter-spacing:var(--he-menu-tracking,-0.03em);padding:var(--he-menu-pad,10px) 0;color:inherit}` +
        `${fs}.is-sub-beside .he-menu__list:has(.he-menu__row[aria-expanded=true])>li:not(.he-menu__beside,:has(>.he-menu__row[aria-expanded=true])){opacity:0.5}` +
        `${fs}.is-sub-beside .he-menu__list>li{transition:opacity ${time(m.duration ?? 350)} ease}` +
        `${fs}.is-sub-beside .he-menu__row[aria-expanded=true]{translate:${by} 0}}`,
    );
  }
  /* 2.3b — under the pointer the link keeps its colour and moves right. */
  if (m.itemHover === 'shift') {
    const by = len(m.shiftBy) ?? '16px';
    out.push(`${fs} .he-menu__row{transition:color ${time(350)} ease,translate ${time(350)} ease}${fs} .he-menu__row:hover{color:inherit;translate:${by} 0}`);
  }
  /* 2.3c — fading in and out (Header.tsx keeps it on screen while it leaves). */
  const ms = num(m.duration, 0, 3000);
  if (ms !== undefined) {
    out.push(
      `${fs}:not([class*='is-enter-']){animation:he-fade ${time(ms)} ease-in-out both}`,
      `.he-menu.is-leaving{animation:he-menu-out ${time(ms)} ease-in-out both;pointer-events:none}`,
      '@keyframes he-menu-out{from{opacity:1}to{opacity:0}}',
    );
  }
  /* 2.3d — the list's place, the contact text. */
  const top = len(m.listTop);
  if (top) out.push(`${fs}:not(.has-phone-top) .he-menu__body{padding-top:${top}}`);
  out.push(
    rule('.he-menu .he-menu__aside :is(.he-menu__email,.he-menu__address)', [
      ['font-size', len(m.contactSize)],
      ['color', col(m.contactColor)],
    ]),
  );

  /* 3.33.1 — a full-screen menu's links: their face, and capitals or as written. */
  const faces = { body: 'var(--he-body-family)', display: 'var(--font-display)' } as const;
  out.push(
    rule(`${fs} .he-menu__row`, [
      ['font-family', m.itemFont === 'body' || m.itemFont === 'display' ? faces[m.itemFont] : undefined],
      ['text-transform', m.itemTransform === 'none' || m.itemTransform === 'uppercase' ? m.itemTransform : undefined],
    ]),
  );
  /* 3.33 — the links' colour, no mark on the current one, the bar while open. */
  out.push(rule('.he-menu .he-menu__row', [['color', col(m.itemColor)]]));
  if (m.noCurrentMark) out.push(`.he-menu .he-menu__row[aria-current]{color:${col(m.itemColor) ?? 'inherit'};font-weight:inherit;text-decoration:none}.he-menu .he-menu__row[aria-current]::after,.he-menu .he-menu__row[aria-current]::before{content:none}`);
  if (col(m.barColor)) out.push(`html:has(#he-menu:not([hidden])) .he-hdr__bar{background-color:${col(m.barColor)}}`);

  /* 3.37 — the close X in two lines (Header.tsx draws them). */
  if (m.closeIcon) {
    out.push(
      rule('.he-menu .he-menu__x', [
        ['--he-x-s', len(m.closeIcon.size)],
        ['--he-x-t', len(m.closeIcon.thickness)],
        ['--he-x-c', col(m.closeIcon.color)],
      ]),
    );
  }

  /* 2.4 — the drawer. */
  const d = m.drawer;
  if (d) {
    const dr = '.he-menu:is(.he-menu--drawer,.he-menu--push)';
    out.push(rule(`${dr} :is(.he-menu__row,.he-menu__sub a)[aria-current=page]`, [['color', col(d.activeColor)]]));
    const open = col(d.openBackground);
    if (open || len(d.openRadius)) {
      out.push(
        rule(`${dr} .he-menu__list>li:has(>.he-menu__row[aria-expanded=true])`, [
          ['background', open],
          ['border-radius', len(d.openRadius)],
          ['margin-inline', '-12px'],
          ['padding-inline', '12px'],
        ]),
      );
    }
    out.push(
      rule(`${dr} .he-menu__sub a`, [
        ['font-size', len(d.subSize)],
        ['padding-left', len(d.subIndent)],
      ]),
    );
    const back = col(d.backdrop);
    const alpha = num(d.backdropOpacity, 0, 100);
    const blur = num(d.backdropBlur, 0, 30);
    out.push(
      rule('.he-menu-backdrop.is-drawer', [
        ['background', back ? `color-mix(in srgb, ${back} ${alpha ?? 100}%, transparent)` : alpha !== undefined ? `rgb(0 0 0 / ${alpha}%)` : undefined],
        ['backdrop-filter', blur !== undefined ? (blur === 0 ? 'none' : `blur(${blur}px)`) : undefined],
      ]),
    );
  }
  return out;
}

function footerCss(f: NonNullable<Chrome['footer']>): string[] {
  const out: string[] = [];
  /* 3a — the contact links' size and weight. */
  out.push(
    rule('.he-ftr .he-ftr__contacts a', [
      ['font-size', len(f.contactSize)],
      ['font-weight', weight(f.contactWeight)],
    ]),
  );
  /* 3b — every column the same width. */
  if (f.columns === 'equal') {
    out.push('@media (width>=64rem){.he-ftr .he-ftr__grid{grid-template-columns:repeat(calc(var(--he-footer-cols) + 1),minmax(0,1fr))}}');
  }
  /* 3c — the links' rhythm and the titles' spacing. */
  out.push(
    rule('.he-ftr .he-ftr__links a', [
      ['line-height', line(f.linkLineHeight)],
      ['padding-block', fluidGap(f.linkGap) ? '0' : undefined],
    ]),
  );
  out.push(rule('.he-ftr .he-ftr__links', [['row-gap', fluidGap(f.linkGap)]]));
  out.push(rule('.he-ftr .he-ftr__coltoggle', [['letter-spacing', len(f.titleTracking)]]));
  // 3.38.1 — the links' letter spacing.
  out.push(rule('.he-ftr .he-ftr__links a', [['letter-spacing', len(f.linkTracking)]]));
  /* 3d — the current page's link (FooterActive marks it). */
  out.push(
    rule('.he-ftr a[aria-current=page]', [
      ['font-weight', weight(f.activeWeight)],
      ['color', col(f.activeColor)],
    ]),
  );
  /* 3e — separators and the line above the bottom row. */
  const sep = col(f.separatorColor);
  const gap = len(f.separatorGap);
  out.push(rule('.he-ftr .he-ftr__sep', [['color', sep]]));
  out.push(
    rule('.he-ftr .he-ftr__legal.has-sep li+li::before', [
      ['color', sep],
      ['opacity', sep ? '1' : undefined],
    ]),
  );
  if (gap) out.push(`.he-ftr :is(.he-ftr__social.has-sep,.he-ftr__social.has-sep li,.he-ftr__legal.has-sep,.he-ftr__legal.has-sep li){column-gap:${gap}}`);
  out.push(rule('.he-ftr .he-ftr__bottom', [['border-top-color', col(f.dividerColor)]]));
  /* 3.33 — the sign-up's two parts, and the social icons. */
  const nl = '.he-ftr .he-ftr__nl';
  out.push(rule(`${nl}.is-split .he-ftr__nlrow`, [['gap', len(f.newsletterGap)]]));
  out.push(rule(`${nl} .he-ftr__nlinput.he-nl__input`, [['background-color', col(f.newsletterFieldFill)], ['color', col(f.newsletterFieldText)], ['border-radius', len(f.newsletterFieldRadius)]]));
  out.push(rule(`${nl} .he-ftr__nlsend`, [['background-color', col(f.newsletterSendFill)], ['color', col(f.newsletterSendText)], ['border-radius', typeof f.newsletterSendRadius === 'string' && BOX.test(f.newsletterSendRadius.trim()) ? f.newsletterSendRadius.trim() : undefined], ['width', len(f.newsletterSendWidth)]]));
  out.push(...typeRule(`${nl} .he-ftr__nltitle`, f.newsletterTitle));
  out.push(rule('.he-ftr .he-ftr__social a', [['color', col(f.socialColor)]]));
  /* 3.33.1 — the links' size, the footer's padding and rhythm, the icons, the sentence, the wordmark over what is above it. */
  out.push(rule('.he-ftr .he-ftr__links a', [['font-size', len(f.linkSize)]]));
  const padded = (value: unknown) => {
    const size = box(value);
    return size ? `.he-ftr>.shell{padding:${size}}.he-ftr .he-ftr__grid{padding-block:0}` : '';
  };
  out.push(padded(f.padding));
  const paddedPhone = padded(f.paddingMobile);
  if (paddedPhone) out.push(`@media (max-width:768px){${paddedPhone}}`);
  /* 3.34 — set, the space between the parts on phones is that alone: the head's and the middle's own padding and the menus' margin under them come off. */
  if (fluidGap(f.gapMobile))
    out.push(
      `@media (max-width:768px){.he-ftr .he-ftr__grid{row-gap:${fluidGap(f.gapMobile)}}` +
        '.he-ftr .he-ftr__grid>:is(.he-ftr__lead,.he-ftr__middle){padding-bottom:0}' +
        '.he-ftr.is-links-first .he-ftr__grid>:is(.he-ftr__col,.he-ftr__stack):is(:last-of-type,:has(+ .he-ftr__langrow)){margin-bottom:0}}',
    );
  const glyph = len(f.socialSize);
  if (glyph) out.push(`.he-ftr .he-ftr__social a svg{width:${glyph};height:${glyph}}`);
  out.push(rule('.he-ftr .he-ftr__social a', [['width', len(f.socialBox)], ['height', len(f.socialBox)]]));
  if (len(f.socialBox)) out.push(`.he-ftr.has-middle .he-ftr__middle .he-ftr__social a{width:${len(f.socialBox)};height:${len(f.socialBox)}}`);
  out.push(rule('.he-ftr .he-ftr__social', [['gap', fluidGap(f.socialGap)]]));
  out.push(...typeRule(`${nl} .he-ftr__nltext`, f.newsletterText));
  if (fluidGap(f.languagesGap)) out.push(`@media (min-width:1024px){.he-ftr.has-langrow .he-ftr__grid{row-gap:${fluidGap(f.languagesGap)}}}`);
  /* 3.34 — the sign-up's width, the links' and the languages' spacing on phones. */
  const nlWidth = (value: unknown) => (value === 'none' ? 'none' : len(value));
  out.push(rule('.he-ftr .he-ftr__nl', [['max-width', nlWidth(f.newsletterWidth)]]));
  if (nlWidth(f.newsletterWidthMobile)) out.push(`@media (max-width:768px){.he-ftr .he-ftr__nl{max-width:${nlWidth(f.newsletterWidthMobile)}}}`);
  if (fluidGap(f.linkGapMobile)) out.push(`@media (max-width:768px){.he-ftr .he-ftr__links{row-gap:${fluidGap(f.linkGapMobile)}}.he-ftr .he-ftr__links a{padding-block:0}}`);
  // 3.34.1 — the icons bare on every width (the middle column's own rule drops the ring from desktops up only).
  if (f.socialLook === 'plain') out.push('.he-ftr .he-ftr__social:not(.is-text) a{border:0;border-radius:0}');
  if (fluidGap(f.languagesGapMobile)) out.push(`@media (max-width:768px){.he-ftr .he-langs{gap:${fluidGap(f.languagesGapMobile)}}}`);
  const pull = (value: unknown) => (len(value) ? `.he-ftr .he-ftr__wm{margin-top:calc(-1 * ${len(value)});pointer-events:none}` : '');
  out.push(pull(f.wordmarkPull));
  if (pull(f.wordmarkPullMobile)) out.push(`@media (max-width:768px){${pull(f.wordmarkPullMobile)}}`);

  /* 3.37 — the wordmark: its own crop on phones (the share that shows), moved sideways from its place. */
  const cropMobile = num(f.wordmarkCropMobile, 0, 90);
  if (cropMobile !== undefined && Number.isInteger(cropMobile)) {
    const show = String(Math.round((100 - cropMobile)) / 100);
    out.push(`@media (max-width:768px){.he-ftr .he-ftr__wm.is-image .he-ftr__wmbox{aspect-ratio:calc(var(--he-wm-ratio) / ${show})}.he-ftr .he-ftr__wmname{height:calc(1em * ${show})}}`);
  }
  const offset = (value: unknown) => (len(value) ? `.he-ftr .he-ftr__wmbox{translate:${len(value)} 0}` : '');
  out.push(offset(f.wordmarkOffset));
  if (offset(f.wordmarkOffsetMobile)) out.push(`@media (max-width:768px){${offset(f.wordmarkOffsetMobile)}}`);

  /* 3.37 — wider than a tablet: the space between the columns, and the thirds. In thirds the head column and the
     middle one are each a third (P) and the menus sit at the end of the last third, M apart; the grid's own gap is M,
     so the first two tracks carry G − M more and their items give it back as a margin. The first menu is put after an
     empty track that takes up the rest of the last third. */
  const columnGap = fluidGap(f.columnGap);
  if (columnGap) out.push(`@media (width>=64rem){.he-ftr .he-ftr__grid{column-gap:${columnGap}}}`);
  if (f.layoutDesktop === 'thirds') {
    const g = columnGap ?? 'var(--he-gap,44px)';
    const m = fluidGap(f.menusGap) ?? g;
    const third = `calc((100% - 2 * ${g}) / 3 + ${g} - ${m})`;
    const back = `calc(${g} - ${m})`;
    const grid = '.he-ftr:is(.he-ftr--sitemap,.he-ftr--brand) .he-ftr__grid';
    out.push(
      `@media (width>=64rem){` +
        `${grid}{column-gap:${m};grid-template-columns:minmax(0,${third}) minmax(0,${third}) minmax(0,1fr) repeat(var(--he-footer-cols),max-content)}` +
        `${grid}>.he-ftr__lead{grid-column:1;margin-inline-end:${back}}` +
        `${grid}>.he-ftr__middle{grid-column:2;margin-inline-end:${back};justify-items:center}` +
        `${grid}>.he-ftr__lead+:not(.he-ftr__middle,.he-ftr__langrow),${grid}>.he-ftr__middle+:not(.he-ftr__langrow){grid-column:4}}`,
    );
  }
  if (fluidGap(f.menusGapMobile)) out.push(`@media (max-width:768px){.he-ftr.is-links-row .he-ftr__grid{column-gap:${fluidGap(f.menusGapMobile)}}}`);

  /* 3.37 — the space under the sign-up's heading (the sign-up's own grid gap is 6px), and its field's shadow. */
  if (fluidGap(f.newsletterTitleGap)) out.push(`${nl} .he-ftr__nltitle{margin-bottom:calc(${fluidGap(f.newsletterTitleGap)} - 6px)}`);
  const shadow = f.newsletterFieldShadow === 'none' ? 'none' : ok(SHADOW, f.newsletterFieldShadow) ? f.newsletterFieldShadow.trim().replace(/\s+/g, ' ') : undefined;
  if (shadow) out.push(`${nl} .he-ftr__nlinput.he-nl__input{box-shadow:${shadow}}`);
  return out;
}

/** 3.37 — the language codes: the colour of those that are not the current one, and a face per language for its own name. */
function languagesCss(l: NonNullable<Chrome['languages']>): string[] {
  const out: string[] = [];
  const colour = col(l.color);
  if (colour) out.push(`.he-langs .he-langs__item:not([aria-current='true'],:hover){color:${colour}}`);
  for (const [code, face] of Object.entries(l.faces ?? {})) {
    if (!CODE.test(code) || typeof face !== 'string' || !FACE.test(face) || !Object.prototype.hasOwnProperty.call(FONT_STACKS, face)) continue;
    // 3.38.1 — firmly, and heavier than a language's one face (`localeFonts.<locale>.all`), so a code keeps its own face on every page.
    out.push(`:root :is(.he-langs__item,.he-lang__item):lang(${code}){font-family:${FONT_STACKS[face]}!important}`);
    // 3.45 — and the pill's current code, only where the pill is drawn.
    if (l.menuStyle === 'pill') out.push(`:root .he-lang__code:lang(${code}){font-family:${FONT_STACKS[face]}!important}`);
  }
  if (l.menuStyle === 'pill') out.push(pillCss(l.pill ?? {}, col(l.color)));
  return out;
}

/** 3.45 — the language pill's values, as the custom properties library.css reads; nothing for an unset one. */
function pillCss(p: NonNullable<NonNullable<Chrome['languages']>['pill']>, rowColour: string | undefined): string {
  const pad = box(p.padding);
  const sides = pad?.split(' ');
  const shadow = p.shadow === 'none' ? 'none' : ok(SHADOW, p.shadow) ? p.shadow.trim().replace(/\s+/g, ' ') : undefined;
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  return rule('.he-lang--pill', [
    ['--he-lp-bg', col(p.background)],
    ['--he-lp-pad', pad],
    // The padding under the code: the third of four sizes, else the first.
    ['--he-lp-padb', sides ? (sides[2] ?? sides[0]) : undefined],
    ['--he-lp-radius', len(p.radius)],
    ['--he-lp-shadow', shadow],
    ['--he-lp-gap', len(p.gap)],
    ['--he-lp-code', col(p.codeColor)],
    ['--he-lp-line', line(p.line)],
    ['--he-lp-cw', px(num(p.chevronWidth, 4, 40))],
    ['--he-lp-chev', col(p.chevronColor)],
    ['--he-lp-item', col(p.itemColor) ?? rowColour],
    ['--he-lp-iline', line(p.itemLine)],
    ['--he-lp-igap', len(p.itemGap)],
    ['--he-lp-lgap', len(p.listGap)],
    ['--he-lp-end', len(p.listEnd)],
  ]);
}

/** The stylesheet for the 3.28 chrome details; empty when none is set. */
export function chromeCss(chrome: Chrome | undefined): string {
  if (!chrome) return '';
  const parts = [...(chrome.header ? headerCss(chrome.header) : []), ...(chrome.mobileMenu ? menuCss(chrome.mobileMenu) : []), ...(chrome.footer ? footerCss(chrome.footer) : [])];
  // 3.33 — the language row in the open menu.
  if (chrome.languages?.menuSize && len(chrome.languages.menuSize)) parts.push(`.he-menu .he-menu__langs :is(.he-langs__item,a,button){font-size:${len(chrome.languages.menuSize)}}`);
  // 3.38.3 — and the space between its codes.
  if (chrome.languages?.menuGap && len(chrome.languages.menuGap)) parts.push(`.he-menu .he-langs.he-menu__langs{gap:${len(chrome.languages.menuGap)}}`);
  if (chrome.languages) parts.push(...languagesCss(chrome.languages));
  return parts.filter(Boolean).join('');
}
