'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
// Types only from lib/chat.ts: the module itself pulls in the theme's grammar, which the browser does not need.
import type { ChatPanelData, ChatShellSettings } from '@/lib/chat';
import { popupOnPage } from '@/lib/popups';
import { cn } from '@/lib/utils';
import { ChatGuide, type GuideProps } from './ChatGuide';
import { ChatHome, type Content } from './ChatParts';
import { Icon } from './icons';

export { ChatHome, SEARCH_FROM, foldText, searchQuestions } from './ChatParts';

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

/** The page's path in the main language's terms, so "/pricing" also matches "/hy/pricing". */
export function pathInMainLanguage(path: string, prefix: string): string {
  if (!prefix) return path;
  if (path === prefix) return '/';
  return path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : path;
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
  guide = null,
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
  /** 3.41 — the guided conversation, in place of the help panel's list. */
  guide?: GuideProps | null;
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
      // The guided conversation has one view, which ends on the message itself.
      const which = guide ? 'home' : asked === 'home' && !contentUrl && message ? 'message' : asked;
      focusOnOpen.current = which === 'message' ? 'message' : 'title';
      setView(which);
      setOpen(true);
      if (which === 'home' && !loading.current) void load();
    },
    [load, contentUrl, message, guide],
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
          {guide ? (
            <ChatGuide guide={guide} content={content} contentUrl={contentUrl} onRetry={() => void load()} words={words} message={message} open={open} />
          ) : (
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
          )}
          {message && !guide && (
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
