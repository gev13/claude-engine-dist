/* ═══════════════════════════════════════════════════════════════════════════
   3.39 — whole words (`theme.wholeWords`, `localeTypography.<locale>.wholeWords`).

   Headings, labels, titles, buttons and the header, menu and footer links
   never break inside a word. A word still wider than its box is not cut:
   the element is drawn smaller, by a factor on top of whatever size it
   already has (`zoom`, multiplied into a language's heading scale), just
   enough for that word, never below `FLOOR`. Only an element that overflows
   is touched; every other one is drawn as before. The footer's link columns
   on phones are never narrower than their longest word, and wrap only when
   even that does not fit.
   ═══════════════════════════════════════════════════════════════════════════ */

/** What keeps its words whole. */
export const WHOLE_WORD_TARGETS =
  ':is(h1,h2,h3,h4,h5,h6,.he-eyebrow,.type-eyebrow,.he-lbl,.label-mono,[class*="__label"],[class*="__title"],.he-btn,.he-cbtn,.he-hdr__link,.he-menu a,.he-ftr a)';

/** The least an element is scaled to. */
export const FLOOR = 0.6;

/** The rules, under `root` (`:root`, or `:root:lang(xx)` for one language). */
export function wholeWordsCss(root: string): string {
  const grid = `${root} .he-ftr.is-links-row .he-ftr__grid`;
  return (
    `${root} ${WHOLE_WORD_TARGETS}{overflow-wrap:normal!important;word-break:normal!important;hyphens:manual!important}` +
    `@media (max-width:768px){` +
    `${grid}{grid-template-columns:repeat(var(--he-footer-cols),minmax(min-content,1fr))}` +
    // Set by the script only when even the narrowest columns do not fit side by side.
    `${grid}.he-ww-wrap{display:flex;flex-wrap:wrap}` +
    `${grid}.he-ww-wrap>*{flex:1 1 0;min-width:min-content}` +
    `${grid}.he-ww-wrap>:is(.he-ftr__lead,.he-ftr__middle){flex-basis:100%}` +
    `}`
  );
}

const FITTED = 'data-he-fit';
const GROWN = 'data-he-fit-min';

/** A box's content edges in screen pixels: rects come in those, padding in the box's own, and the box's own scale turns one into the other. */
function contentBox(box: HTMLElement): { left: number; right: number } | null {
  const rect = box.getBoundingClientRect();
  if (!rect.width || !box.offsetWidth) return null;
  const k = rect.width / box.offsetWidth;
  const cs = getComputedStyle(box);
  return { left: rect.left + (parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)) * k, right: rect.right - (parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight)) * k };
}

/** How far past its box an element's text runs, as the factor that brings it back (1 when it fits). */
function needed(el: HTMLElement): number {
  // A link inside a line is measured against the block it sits in.
  let box: HTMLElement = el;
  while (box.parentElement && getComputedStyle(box).display === 'inline') box = box.parentElement;
  const edges = contentBox(box);
  if (!edges) return 1;
  const width = edges.right - edges.left;
  if (width <= 0) return 1;
  const range = document.createRange();
  range.selectNodeContents(el);
  let over = 0;
  for (const line of range.getClientRects()) {
    if (!line.width) continue;
    over = Math.max(over, line.right - edges.right + Math.max(0, edges.left - line.left));
  }
  return over > 0.5 ? width / (width + over) : 1;
}

const zoomOf = (base: number, factor: number) => String(Math.round(base * Math.max(FLOOR, Math.floor(factor * 1000) / 1000) * 1000) / 1000);

/**
 * One pass over the page: undo the last pass, measure every element that
 * keeps its words whole, and draw smaller the ones whose widest word runs
 * past their box. Reads, then writes, so the page lays out once each way.
 */
export function fitWholeWords(doc: Document = document): void {
  for (const el of doc.querySelectorAll<HTMLElement>(`[${FITTED}]`)) {
    el.style.zoom = el.getAttribute(FITTED) || '';
    el.removeAttribute(FITTED);
  }
  for (const el of doc.querySelectorAll<HTMLElement>(`[${GROWN}]`)) {
    el.style.minWidth = el.getAttribute(GROWN) || '';
    el.removeAttribute(GROWN);
  }
  const grids = [...doc.querySelectorAll<HTMLElement>('.he-ftr.is-links-row .he-ftr__grid')];
  for (const grid of grids) grid.classList.remove('he-ww-wrap');

  // The innermost only, so a title inside a matching wrapper is not scaled twice.
  const all = [...doc.querySelectorAll<HTMLElement>(WHOLE_WORD_TARGETS)].filter((el) => !el.querySelector(WHOLE_WORD_TARGETS));
  const wrap = grids.filter((grid) => grid.scrollWidth > grid.clientWidth + 1);
  const fits: { el: HTMLElement; factor: number; base: number; own: string }[] = [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    // A line meant to run on (a marquee, nowrap) or not drawn at all is left alone.
    if (cs.display === 'none' || /^(nowrap|pre)$/.test(cs.whiteSpace)) continue;
    const factor = needed(el);
    // On top of the element's own zoom (a language's heading scale), so the two multiply.
    if (factor < 1) fits.push({ el, factor, base: parseFloat(cs.zoom) || 1, own: el.style.zoom });
  }

  for (const grid of wrap) grid.classList.add('he-ww-wrap');
  for (const { el, factor, base, own } of fits) {
    el.setAttribute(FITTED, own);
    el.style.zoom = zoomOf(base, factor);
  }
  /* A box measured in the text's own units (a heading's width in `ch`) shrinks
     with its text, so this gains nothing. Such a box grows to its longest
     word instead, and is drawn smaller only if its column is narrower still. */
  const grown: { el: HTMLElement; base: number; own: string }[] = [];
  for (const { el, factor, base, own } of fits) {
    const after = needed(el);
    if (after < 1 && after <= factor + 0.01 && getComputedStyle(el).display !== 'inline') grown.push({ el, base, own });
  }
  for (const { el, own } of grown) {
    el.style.zoom = own;
    el.removeAttribute(FITTED);
    el.setAttribute(GROWN, el.style.minWidth);
    el.style.minWidth = 'min-content';
  }
  const narrow = grown.flatMap(({ el, base, own }) => {
    const column = el.parentElement && contentBox(el.parentElement);
    const rect = el.getBoundingClientRect();
    return column && rect.width && rect.right > column.right + 0.5 ? [{ el, base, own, factor: (column.right - rect.left) / rect.width }] : [];
  });
  for (const { el, base, own, factor } of narrow) {
    el.setAttribute(FITTED, own);
    el.style.zoom = zoomOf(base, factor);
  }
}
