'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import SiteLink from '@/components/ui/SiteLink';
// Types only from lib/chat.ts: the module itself pulls in the theme's grammar, which the browser does not need.
import type { ChatPanelData, ChatPanelLink, ChatShellSettings } from '@/lib/chat';
import { linkAttrs } from '@/lib/navigation';
import { popupOnPage } from '@/lib/popups';
import { cn } from '@/lib/utils';
import { Icon } from './icons';

type Words = {
  open: string;
  close: string;
  back: string;
  title: string;
  messagePrompt: string;
  messageButton: string;
  messageTitle: string;
  loading: string;
  failed: string;
  retry: string;
  search: string;
  noMatch: string;
};

/**
 * 3.40.1 — how far up the launcher must sit to clear a cookie notice along
 * the bottom of the screen, in px from the bottom edge; 0 when it is not in
 * the way. Only a notice in the launcher's own column and in the lower half
 * of the screen counts; a modal one (with its scrim) covers everything, and
 * is left alone. Horizontal overlap is judged on the widget's column, which
 * lifting never moves, so the answer cannot flip-flop.
 */
export function cookieClearance(
  notice: { top: number; bottom: number; left: number; right: number; height: number } | null,
  widget: { left: number; right: number },
  viewportHeight: number,
  modal = false,
): number {
  if (!notice || modal || notice.height <= 0) return 0;
  if (notice.right <= widget.left || notice.left >= widget.right) return 0;
  if (notice.top < viewportHeight / 2 || notice.bottom < viewportHeight - 160) return 0;
  return Math.ceil(viewportHeight - notice.top + 12);
}

/** Keeps `--he-chat-clear` on the widget in step with the cookie notice: it arrives after hydration and leaves once answered. */
function useCookieClearance(root: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!active || !el) return;
    let frame = 0;
    let watched: Element | null = null;
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => schedule());
    const measure = () => {
      frame = 0;
      const notice = document.querySelector('.he-cookie');
      if (notice !== watched) {
        if (watched) sizes?.unobserve(watched);
        if (notice) {
          sizes?.observe(notice);
          // It may slide in: measure again once it has settled.
          window.setTimeout(schedule, 450);
        }
        watched = notice;
      }
      const box = el.getBoundingClientRect();
      const px = cookieClearance(notice?.getBoundingClientRect() ?? null, box, window.innerHeight, Boolean(document.querySelector('.he-cookie__scrim')));
      if (px > 0) el.style.setProperty('--he-chat-clear', `${px}px`);
      else el.style.removeProperty('--he-chat-clear');
    };
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(measure);
    }
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    measure();
    return () => {
      changes.disconnect();
      sizes?.disconnect();
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
      el.style.removeProperty('--he-chat-clear');
    };
  }, [root, active]);
}

type Content = { state: 'idle' } | { state: 'loading' } | { state: 'failed' } | { state: 'ready'; data: ChatPanelData };

/** The page's path in the main language's terms, so "/pricing" also matches "/hy/pricing". */
export function pathInMainLanguage(path: string, prefix: string): string {
  if (!prefix) return path;
  if (path === prefix) return '/';
  return path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : path;
}

function ItemLink({ link }: { link: ChatPanelLink }) {
  if (!link) return null;
  const inner = (
    <>
      <span>{link.label}</span>
      <Icon.ArrowRight size={14} />
    </>
  );
  // A site path goes through SiteLink (language and trailing slash); anything else is a plain link.
  return link.href.startsWith('/') && !link.href.startsWith('//') ? (
    <SiteLink href={link.href} className="he-chat__link">
      {inner}
    </SiteLink>
  ) : (
    <a {...linkAttrs({ href: link.href })} className="he-chat__link">
      {inner}
    </a>
  );
}

type Question = ChatPanelData['groups'][number]['items'][number];

/** A search box appears once there are this many questions to look through. */
export const SEARCH_FROM = 8;

/** Lower case, accents and curly quotes folded, so "cafe" finds "Café" and "don't" finds "don’t". */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").toLowerCase();
}

/**
 * Questions whose question or answer has a word starting with each word
 * typed, in the panel's order — "nda" finds "NDA", not "standards".
 */
export function searchQuestions(groups: ChatPanelData['groups'], query: string): Question[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const starts = words.map((word) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u'));
  return groups.flatMap((g) => g.items).filter((item) => {
    const hay = foldText(`${item.question} ${item.answer}`);
    return starts.every((start) => start.test(hay));
  });
}

function QuestionItem({ item }: { item: Question }) {
  return (
    <details className="he-chat__qa">
      <summary>
        <span>{item.question}</span>
        <Icon.Chevron size={16} />
      </summary>
      <div className="he-chat__answer">
        {item.answer && <p>{item.answer}</p>}
        <ItemLink link={item.link} />
      </div>
    </details>
  );
}

/** The services and the questions, once they have arrived. */
export function ChatHome({ data, words }: { data: ChatPanelData; words: Pick<Words, 'search' | 'noMatch'> }) {
  const [query, setQuery] = useState('');
  const total = data.groups.reduce((n, g) => n + g.items.length, 0);
  const searching = query.trim().length > 0;
  const found = searching ? searchQuestions(data.groups, query) : [];
  // One group is a list; several are each a section that opens, so the panel starts as a short list of topics.
  const folded = data.groups.length > 1;
  return (
    <>
      {data.services.length > 0 && (
        <section className="he-chat__section" aria-labelledby="he-chat-services">
          <h3 id="he-chat-services" className="he-chat__heading">
            {data.servicesHeading}
          </h3>
          <ul className="he-chat__services">
            {data.services.map((service) => (
              <li key={service.id} className="he-chat__service">
                <p className="he-chat__service-title">{service.title}</p>
                {service.text && <p className="he-chat__service-text">{service.text}</p>}
                <ItemLink link={service.link} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.groups.length > 0 && (
        <section className="he-chat__section" aria-labelledby="he-chat-faq">
          <h3 id="he-chat-faq" className="he-chat__heading">
            {data.faqHeading}
          </h3>
          {total >= SEARCH_FROM && (
            <input
              type="search"
              className="he-chat__search"
              placeholder={words.search}
              aria-label={words.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          {searching ? (
            <div className="he-chat__group">
              {found.map((item) => (
                <QuestionItem key={item.id} item={item} />
              ))}
              <p className="he-chat__found" role="status">
                {found.length === 0 ? words.noMatch : ''}
              </p>
            </div>
          ) : (
            data.groups.map(({ group, items }) =>
              folded && group ? (
                <details key={group} className="he-chat__group is-folded">
                  <summary className="he-chat__group-title">
                    <span>{group}</span>
                    <span className="he-chat__count">{items.length}</span>
                    <Icon.Chevron size={16} />
                  </summary>
                  {items.map((item) => (
                    <QuestionItem key={item.id} item={item} />
                  ))}
                </details>
              ) : (
                <div key={group || '-'} className="he-chat__group">
                  {group && <p className="he-chat__group-title">{group}</p>}
                  {items.map((item) => (
                    <QuestionItem key={item.id} item={item} />
                  ))}
                </div>
              ),
            )
          )}
        </section>
      )}
    </>
  );
}

/**
 * The browser half of the live chat widget (3.40): the launcher, the panel,
 * its two views, and the services and questions, fetched once from
 * `contentUrl` when somebody first points at, focuses or presses the
 * launcher.
 *
 * Not a modal: the page stays usable behind it, focus is not trapped, and
 * Escape or the close button shuts it and hands focus back to the launcher.
 * Opening moves focus to the panel's title, so a screen reader starts at the
 * top of what just appeared. A link to `#chat` anywhere on the site opens it,
 * and `#chat-message` opens it on the form.
 */
export function ChatShell({
  settings,
  localePrefix,
  contentUrl,
  scheme,
  style,
  icon,
  showLabel,
  words,
  greeting,
  message,
}: {
  settings: ChatShellSettings;
  localePrefix: string;
  /** Where the services and questions come from; null when there are none. */
  contentUrl: string | null;
  scheme: 'site' | 'alt' | 'alt2';
  style: Record<string, string>;
  icon: React.ReactNode;
  showLabel: boolean;
  words: Words;
  greeting: string | null;
  message: React.ReactNode | null;
}) {
  const path = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'home' | 'message'>('home');
  const [content, setContent] = useState<Content>({ state: 'idle' });
  const root = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef<'title' | 'message' | null>(null);
  const loading = useRef(false);
  const onPage = popupOnPage(settings, pathInMainLanguage(path, localePrefix));

  /** Fetch the services and questions once; a failure can be tried again. */
  const load = useCallback(async () => {
    if (!contentUrl || loading.current) return;
    loading.current = true;
    setContent({ state: 'loading' });
    try {
      const response = await fetch(contentUrl, { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(String(response.status));
      setContent({ state: 'ready', data: (await response.json()) as ChatPanelData });
    } catch {
      loading.current = false;
      setContent({ state: 'failed' });
    }
  }, [contentUrl]);

  const warm = () => {
    if (content.state === 'idle') void load();
  };

  const show = useCallback(
    (asked: 'home' | 'message') => {
      // With nothing but the form, the form is the panel.
      const which = asked === 'home' && !contentUrl && message ? 'message' : asked;
      focusOnOpen.current = which === 'message' ? 'message' : 'title';
      setView(which);
      setOpen(true);
      if (which === 'home' && !loading.current) void load();
    },
    [load, contentUrl, message],
  );

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    setView('home');
    if (returnFocus) window.requestAnimationFrame(() => launcher.current?.focus());
  }, []);

  // Move focus once the panel is showing, to whichever heading the visitor asked for.
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    const target = focusOnOpen.current === 'message' ? '.he-chat__view.is-message .he-chat__heading' : '.he-chat__title';
    focusOnOpen.current = null;
    panel.current?.querySelector<HTMLElement>(target)?.focus();
  }, [open, view]);

  // A new page closes it: a service's link was followed, or the visitor moved on.
  useEffect(() => {
    setOpen(false);
    setView('home');
  }, [path]);

  // Links to #chat / #chat-message, anywhere on the page.
  useEffect(() => {
    if (!onPage) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest('a[href="#chat"], a[href="#chat-message"], [data-chat]') : null;
      if (!target) return;
      e.preventDefault();
      const asked = target.getAttribute('href') === '#chat-message' || target.getAttribute('data-chat') === 'message';
      show(asked && message ? 'message' : 'home');
    };
    // Capture: a site link's own handler must not get there first (see PageTransition).
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [onPage, show, message]);

  // Escape closes it from anywhere, as a popup in a corner does.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      close(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  useCookieClearance(root, onPage);

  if (!onPage) return null;

  return (
    <div
      ref={root}
      className={cn(
        'he-chat',
        `is-${settings.position}`,
        settings.devices !== 'all' && `is-${settings.devices}-only`,
        scheme === 'alt' && 'he-scheme-alt',
        scheme === 'alt2' && 'he-scheme-alt2',
        open && 'is-open',
        showLabel && 'has-label',
      )}
      style={style as React.CSSProperties}
    >
      <div ref={panel} id="he-chat-panel" className="he-chat__panel" role="dialog" aria-modal="false" aria-labelledby="he-chat-title" hidden={!open}>
        <div className="he-chat__head">
          {view === 'message' && contentUrl ? (
            <button type="button" className="he-chat__icon-btn" aria-label={words.back} onClick={() => show('home')}>
              <Icon.Chevron dir="left" size={18} />
            </button>
          ) : null}
          <div className="he-chat__head-text">
            <h2 id="he-chat-title" className="he-chat__title" tabIndex={-1}>
              {words.title}
            </h2>
            {view === 'home' && greeting && <p className="he-chat__greeting">{greeting}</p>}
          </div>
          <button type="button" className="he-chat__icon-btn" aria-label={words.close} onClick={() => close(true)}>
            <Icon.Close size={18} />
          </button>
        </div>

        <div className="he-chat__body">
          <div className="he-chat__view is-home" hidden={view !== 'home'} aria-busy={content.state === 'loading' || undefined}>
            {content.state === 'ready' && <ChatHome data={content.data} words={words} />}
            {(content.state === 'loading' || (content.state === 'idle' && contentUrl)) && (
              <p className="he-chat__status" role="status">
                {words.loading}
              </p>
            )}
            {content.state === 'failed' && (
              <div className="he-chat__status" role="alert">
                <p>{words.failed}</p>
                <button type="button" className="he-chat__retry" onClick={() => void load()}>
                  {words.retry}
                </button>
              </div>
            )}
            {message && (
              <div className="he-chat__prompt">
                {contentUrl && <p>{words.messagePrompt}</p>}
                <button type="button" className="he-chat__cta" onClick={() => show('message')}>
                  <Icon.Mail size={18} />
                  <span>{words.messageButton}</span>
                </button>
              </div>
            )}
          </div>
          {message && (
            <div className="he-chat__view is-message" hidden={view !== 'message'}>
              <h3 className="he-chat__heading" tabIndex={-1}>
                {words.messageTitle}
              </h3>
              <div className="he-chat__form he-nested">{message}</div>
            </div>
          )}
        </div>
      </div>

      <button
        ref={launcher}
        type="button"
        className="he-chat__launcher"
        aria-expanded={open}
        aria-controls="he-chat-panel"
        aria-label={showLabel ? undefined : words.open}
        onClick={() => (open ? close(false) : show('home'))}
        onPointerEnter={warm}
        onFocus={warm}
      >
        {open ? <Icon.Close size={22} /> : icon}
        {showLabel && <span className="he-chat__launcher-label">{words.open}</span>}
      </button>
    </div>
  );
}
