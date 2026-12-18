'use client';

import { useEffect, useRef } from 'react';

/* ═══════════════════════════════════════════════════════════════════════════
   Bullet columns that fill the box, a long point's column growing (3.44)
   ───────────────────────────────────────────────────────────────────────────
   Pictures with text over them → *Bullet columns: filling the width*. The
   wanted columns are `minmax(max-content, 1fr)`: equal shares, a column whose
   longest point does not fit its share growing to it. No CSS track does that
   and also gives way when the points cannot sit side by side whole — it
   overflows the card. So the list is drawn with equal columns (safe, and
   what shows without this), and this turns the growing columns on for each
   list (`is-fit`) and off again where they would overflow, on every change
   of width and once the fonts are in.
   ═══════════════════════════════════════════════════════════════════════════ */

export function PointsFit() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = ref.current?.parentElement;
    const lists = host ? [...host.querySelectorAll<HTMLElement>('.he-fgrid.is-points-fit .he-ocard__points')] : [];
    if (!lists.length) return;
    const widths = new WeakMap<HTMLElement, number>();
    const fit = (list: HTMLElement) => {
      list.classList.add('is-fit');
      if (list.scrollWidth > list.clientWidth + 0.5) list.classList.remove('is-fit');
    };
    const all = () => lists.forEach(fit);
    all();
    let gone = false;
    void document.fonts?.ready.then(() => {
      if (!gone) all();
    });
    // Only a change of width asks again: the answer changes the list's height, which must not ask again.
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver((entries) => {
            for (const entry of entries) {
              const list = entry.target as HTMLElement;
              const width = Math.round(entry.contentRect.width * 10);
              if (widths.get(list) === width) continue;
              widths.set(list, width);
              fit(list);
            }
          });
    lists.forEach((list) => observer?.observe(list));
    return () => {
      gone = true;
      observer?.disconnect();
      lists.forEach((list) => list.classList.remove('is-fit'));
    };
  }, []);

  return <span ref={ref} hidden />;
}
