/* ═══════════════════════════════════════════════════════════════════════════
   3.39.0 — the page held still under a modal without changing its width.
   Locking the page (`overflow: hidden`) takes away a scrollbar that takes
   room (Windows, or "always show scroll bars"), and the body, whose own
   `overflow-x` stops passing to the page, drew a scrollbar of its own, so
   the page reflowed to another width while a lightbox was open and anything
   measuring it (a pinned row) reacted. The page is padded by the bar's width
   and the body's overflow let go (library-showcase.css), so its content keeps
   the width it had. Overlay scrollbars take no room: nothing changes there.
   ═══════════════════════════════════════════════════════════════════════════ */

/** The room the page's scrollbar takes right now (0 for overlay scrollbars, or none). */
export function scrollbarWidth(): number {
  return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
}

/** Before a modal dialog opens: the width the stylesheet pads the locked page by (`--he-sbw`). */
export function keepPageWidth(): void {
  document.documentElement.style.setProperty('--he-sbw', `${scrollbarWidth()}px`);
}
