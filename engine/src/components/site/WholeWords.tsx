'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { fitWholeWords } from '@/lib/wholeWords';

/**
 * 3.39 — whole words: a word wider than its box is drawn smaller rather than
 * cut. Measured once the page is drawn, again whenever a face finishes loading,
 * on every new page and whenever the window's width changes.
 */
export function WholeWords() {
  const pathname = usePathname();
  useEffect(() => {
    let frame = 0;
    let width = -1;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitWholeWords());
    };
    run();
    void document.fonts?.ready.then(run);
    // A face for another alphabet starts loading only when its letters are drawn, after `ready` may have settled.
    document.fonts?.addEventListener?.('loadingdone', run);
    // The width only: a pass changes heights, which must not start another.
    const observer = new ResizeObserver(() => {
      const now = document.documentElement.clientWidth;
      if (now !== width) {
        width = now;
        run();
      }
    });
    observer.observe(document.documentElement);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', run);
    };
  }, [pathname]);
  return null;
}
