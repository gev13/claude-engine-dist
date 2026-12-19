'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { LanguagePill } from '@/lib/chrome';
import { localeName } from '@/lib/locales';
import { cn } from '@/lib/utils';

/* ═══════════════════════════════════════════════════════════════════════════
   Language switcher
   ───────────────────────────────────────────────────────────────────────────
   Where each language's version of *this page* lives is already in the
   document: the `<link rel="alternate" hreflang>` tags the SEO layer emits.
   So the switcher reads them rather than asking the server again — no extra
   request per page view, and it cannot drift out of step with the hreflang
   tags, because it is the same data.

   A language with no translation of this page still appears, pointing at that
   language's home page. Hiding it would leave a reader who wants Armenian with
   nothing to press; sending them to an Armenian page they did not ask for
   would be a lie about what they clicked.
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * 3.30.3 — each language's address of the page in `doc`, from its hreflang
 * tags. An address on this site (the page's origin or its canonical's) is
 * given as a path, so a site reached at another host name stays on it.
 */
export function readAlternates(doc: Document): Record<string, string> {
  const found: Record<string, string> = {};
  let siteOrigin: string | undefined;
  try {
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    if (canonical) siteOrigin = new URL(canonical, doc.baseURI).origin;
  } catch {
    // No usable canonical: only the page's own origin counts as this site.
  }
  for (const link of doc.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')) {
    const code = link.getAttribute('hreflang');
    const raw = link.getAttribute('href');
    if (!code || code === 'x-default' || !raw) continue;
    let url: URL;
    try {
      url = new URL(raw, doc.baseURI);
    } catch {
      continue;
    }
    const own = url.origin === doc.location?.origin || url.origin === siteOrigin;
    found[code] = own ? `${url.pathname}${url.search}${url.hash}` : url.href;
  }
  return found;
}

/** 3.29 — how the switcher is drawn, from `chrome.languages`. */
export type LanguageLook = {
  look?: 'menu' | 'inline';
  labels?: Record<string, string>;
  order?: string[];
  mark?: 'underline' | 'colour';
  gap?: string;
  /** 3.45 — the menu drawn as a pill that grows down into a panel. */
  menuStyle?: 'pill';
  pill?: LanguagePill;
};

/** 3.45 — the pill's chevron: a thin open "v" filling its box, its line drawn on the edges (overflow shows the half that falls outside). */
function PillChevron({ pill }: { pill?: LanguagePill }) {
  const w = pill?.chevronWidth ?? 10;
  const h = pill?.chevronHeight ?? 6;
  const stroke = pill?.chevronStroke ?? 1.5;
  return (
    <svg className="he-lang__chev" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={`M0 0L${w / 2} ${h}L${w} 0`} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 3.45 — what the pill shows: an optional chevron-sized space, the code, the chevron. Drawn twice: once hidden, to size the pill in the header's flow, and once in the panel. */
function PillRow({ code, label, pill }: { code: string; label: string; pill?: LanguagePill }) {
  return (
    <>
      {pill?.chevronBalance && <span className="he-lang__balance" aria-hidden="true" />}
      <span className="he-lang__code" lang={code} aria-hidden="true">
        {label}
      </span>
      <PillChevron pill={pill} />
    </>
  );
}

export function LanguageSwitcher({
  locales,
  current,
  defaultLocale,
  look,
  keep = true,
  className,
}: {
  locales: string[];
  current: string;
  defaultLocale: string;
  look?: LanguageLook;
  /** Survives the breakpoint that folds the header's actions (as before); off when the open menu carries its own copy. */
  keep?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [alternates, setAlternates] = useState<Record<string, string>>({});
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const pathname = usePathname();

  /* Read again on every page: the header is not remounted by an in-app
     navigation, so reading once kept the first page's addresses and sent a
     reader to the home page (3.30.3). Next swaps the head's tags in after the
     route changes, sometimes a tick later, so the head is watched too. */
  useEffect(() => {
    const read = () => setAlternates(readAlternates(document));
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'hreflang'] });
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // 3.45 — closing from inside the list hands focus back to the button rather than to the page.
      if (box.current?.contains(document.activeElement)) button.current?.focus();
      setOpen(false);
    };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (locales.length < 2) return null;

  /** This page in that language if it exists; that language's home if not. */
  const hrefFor = (code: string) => alternates[code] ?? (code === defaultLocale ? '/' : `/${code}`);

  const label = (code: string) => look?.labels?.[code] || code.toUpperCase();

  /* 3.45 — the pill: the current code and a chevron in a rounded box, which
     grows down over the page into a panel listing the other languages. The
     panel is placed over a hidden copy of the closed pill, so the header keeps
     its height and the open panel takes the pill's width. */
  if (look?.menuStyle === 'pill' && look.look !== 'inline') {
    const others = (look.order?.length ? [...look.order.filter((code) => locales.includes(code)), ...locales.filter((code) => !look.order!.includes(code))] : locales).filter((code) => code !== current);
    return (
      <div className={cn('he-lang he-lang--pill', open && 'is-open', keep && 'he-keep', className)} ref={box}>
        <span className="he-lang__ghost" aria-hidden="true">
          <PillRow code={current} label={label(current)} pill={look.pill} />
        </span>
        <div className="he-lang__panel">
          <button
            ref={button}
            type="button"
            className="he-lang__button"
            aria-expanded={open}
            aria-haspopup="true"
            aria-label={`Language: ${localeName(current)}`}
            onClick={() => setOpen((was) => !was)}
          >
            <PillRow code={current} label={label(current)} pill={look.pill} />
          </button>
          {open && (
            <ul className="he-lang__list">
              {others.map((code) => (
                <li key={code}>
                  <a href={hrefFor(code)} className="he-lang__item" lang={code} hrefLang={code} aria-label={localeName(code)}>
                    {label(code)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  /* 3.29 — the codes in a row (РУ  ՀՅ  EN), the current one marked; each
     reads as its own language to a screen reader. */
  if (look?.look === 'inline') {
    const ordered = look.order?.length ? [...look.order.filter((code) => locales.includes(code)), ...locales.filter((code) => !look.order!.includes(code))] : locales;
    return (
      <ul
        className={cn('he-langs', keep && 'he-keep', look.mark === 'colour' && 'is-mark-colour', className)}
        style={look.gap ? ({ '--he-langs-gap': look.gap } as React.CSSProperties) : undefined}
      >
        {ordered.map((code) => (
          <li key={code}>
            <a href={hrefFor(code)} className="he-langs__item" lang={code} hrefLang={code} aria-label={localeName(code)} aria-current={code === current ? 'true' : undefined}>
              {label(code)}
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    // `he-keep` survives the breakpoint that collapses the header's actions.
    <div className={cn('he-lang', keep && 'he-keep', className)} ref={box}>
      <button
        ref={button}
        type="button"
        className="he-lang__button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Language: ${localeName(current)}`}
        onClick={() => setOpen((was) => !was)}
      >
        <span aria-hidden="true">{current.toUpperCase()}</span>
        <svg className="he-lang__chev" width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>

      {open && (
        <ul className="he-lang__list">
          {locales.map((code) => (
            <li key={code}>
              <a
                href={hrefFor(code)}
                className="he-lang__item"
                lang={code}
                hrefLang={code}
                aria-current={code === current ? 'true' : undefined}
              >
                {localeName(code)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
