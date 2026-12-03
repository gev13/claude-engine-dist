// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

import { Chat } from '@/components/site/Chat';
import { ChatShell, cookieClearance } from '@/components/site/ChatShell';
import { chatPanelData, chatSchema } from '@/lib/chat';
import { MESSAGES } from '@/lib/messages';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat widget in the browser (3.40)
   ───────────────────────────────────────────────────────────────────────────
   Nothing at all while off; a launcher that says what it does; a panel that
   is announced, takes focus to its title, closes on Escape and hands focus
   back; services and questions fetched once, when somebody reaches for it;
   a form view with a way back; and links to #chat that open it.
   ═══════════════════════════════════════════════════════════════════════════ */

const content = {
  enabled: true,
  services: [{ id: 'brand', title: 'Branding', text: 'Logos and the rest.', href: '/branding' }],
  faq: [
    { id: 'q1', question: 'How long does it take?', answer: 'About six weeks.', group: 'Timing' },
    { id: 'q2', question: 'Do you sign NDAs?', answer: 'Yes.' },
  ],
};
const panelData = chatPanelData(chatSchema.parse(content), { services: MESSAGES['chat.services'], faq: MESSAGES['chat.faq'], learnMore: MESSAGES['chat.learnMore'] });

// The browser half is its own chunk (next/dynamic): load it once, so every test below sees it drawn at once.
beforeAll(async () => {
  const { container, unmount } = render(<Chat chat={chatSchema.parse(content)} messages={MESSAGES} locale="en" defaultLocale="en" />);
  await waitFor(() => expect(container.querySelector('.he-chat')).toBeTruthy());
  unmount();
});

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn(async () => new Response(JSON.stringify(panelData), { status: 200, headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  pathname = '/';
});

const mount = (over: Record<string, unknown> = {}) =>
  render(<Chat chat={chatSchema.parse({ ...content, ...over })} messages={MESSAGES} locale="en" defaultLocale="en" />);

const words = {
  open: 'Ask us',
  close: 'Close',
  back: 'Back',
  title: 'How can we help?',
  messagePrompt: 'Didn’t find it?',
  messageButton: 'Write to us',
  messageTitle: 'Your message',
  loading: 'Loading…',
  failed: 'That did not load.',
  retry: 'Try again',
  search: 'Search',
  noMatch: 'Nothing matched.',
};
const shell = (over: Partial<React.ComponentProps<typeof ChatShell>> = {}) =>
  render(
    <ChatShell
      settings={{ pages: 'all', paths: [], devices: 'all', position: 'bottom-right' }}
      localePrefix=""
      contentUrl="/api/chat?locale=en"
      scheme="site"
      style={{}}
      icon={<svg />}
      showLabel={false}
      words={words}
      greeting={null}
      message={<form aria-label="The form" />}
      {...over}
    />,
  );

describe('switched off, or empty', () => {
  it('renders nothing at all, and fetches nothing', () => {
    expect(mount({ enabled: false }).container.innerHTML).toBe('');
    expect(mount({ services: [], faq: [] }).container.innerHTML).toBe('');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renders nothing on a page it is not meant for', async () => {
    pathname = '/pricing';
    // The browser half is its own chunk (next/dynamic): let it arrive before judging what it drew.
    const only = mount({ pages: 'only', paths: ['/pricing'] });
    await waitFor(() => expect(only.container.querySelector('.he-chat')).toBeTruthy());
    expect(mount({ pages: 'except', paths: ['/pricing'] }).container.innerHTML).toBe('');
  });
});

describe('the launcher and the panel', () => {
  it('starts closed, with a named launcher, and keeps the services and questions out of the page', () => {
    const { container } = mount();
    const launcher = container.querySelector<HTMLButtonElement>('.he-chat__launcher')!;
    expect(launcher.getAttribute('aria-label')).toBe(MESSAGES['chat.open']);
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(launcher.getAttribute('aria-controls')).toBe('he-chat-panel');
    expect(container.querySelector('#he-chat-panel')!.hasAttribute('hidden')).toBe(true);
    expect(container.textContent).not.toContain('About six weeks.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens as a labelled, non-modal dialog with focus on its title, and closes on Escape', async () => {
    const { container } = mount({ texts: { title: 'Need a hand?' } });
    const launcher = container.querySelector<HTMLButtonElement>('.he-chat__launcher')!;
    fireEvent.click(launcher);
    const panel = container.querySelector('#he-chat-panel')!;
    expect(panel.hasAttribute('hidden')).toBe(false);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-modal')).toBe('false');
    expect(container.querySelector(`#${panel.getAttribute('aria-labelledby')}`)!.textContent).toBe('Need a hand?');
    expect(document.activeElement).toBe(container.querySelector('.he-chat__title'));
    expect(launcher.getAttribute('aria-expanded')).toBe('true');
    await waitFor(() => expect(container.textContent).toContain('Branding'));

    vi.useFakeTimers();
    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => vi.runAllTimers());
    vi.useRealTimers();
    expect(panel.hasAttribute('hidden')).toBe(true);
  });

  it('fetches the services and questions once, in the page’s language, when somebody points at the launcher', async () => {
    const { container } = mount();
    const launcher = container.querySelector('.he-chat__launcher')!;
    fireEvent.pointerEnter(launcher);
    fireEvent.focus(launcher);
    fireEvent.click(launcher);
    await waitFor(() => expect(container.querySelectorAll('details.he-chat__qa')).toHaveLength(2));
    // Two groups (one named, one not): the named one folds under its name and count.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/chat?locale=en');
    expect(container.querySelector('a.he-chat__link')!.getAttribute('href')).toBe('/branding');
    expect(container.querySelector('.he-chat__group-title > span')!.textContent).toBe('Timing');
    // An empty heading box uses the engine's words.
    expect(container.textContent).toContain(MESSAGES['chat.services']);
  });

  it('says so when the content does not arrive, and tries again', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 500 }));
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(container.querySelector('[role="alert"]')).toBeTruthy());
    fireEvent.click(container.querySelector('.he-chat__retry')!);
    await waitFor(() => expect(container.textContent).toContain('Branding'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('leaves the message prompt out when there is no form', () => {
    expect(mount().container.querySelector('.he-chat__cta')).toBeNull();
  });
});

describe('the message view', () => {
  it('opens on the form, focuses its heading, and goes back', () => {
    const { container } = shell();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    fireEvent.click(container.querySelector('.he-chat__cta')!);
    const message = container.querySelector('.he-chat__view.is-message')!;
    expect(message.hasAttribute('hidden')).toBe(false);
    expect(container.querySelector('.he-chat__view.is-home')!.hasAttribute('hidden')).toBe(true);
    expect(document.activeElement).toBe(message.querySelector('.he-chat__heading'));
    fireEvent.click(container.querySelector('[aria-label="Back"]')!);
    expect(container.querySelector('.he-chat__view.is-home')!.hasAttribute('hidden')).toBe(false);
  });

  it('opens straight on the form when there is nothing else, and fetches nothing', () => {
    const { container } = shell({ contentUrl: null });
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    expect(container.querySelector('.he-chat__view.is-message')!.hasAttribute('hidden')).toBe(false);
    expect(container.querySelector('[aria-label="Back"]')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens from a link to #chat-message anywhere on the page', () => {
    const { container } = shell();
    const link = document.createElement('a');
    link.href = '#chat-message';
    document.body.append(link);
    fireEvent.click(link);
    expect(container.querySelector('#he-chat-panel')!.hasAttribute('hidden')).toBe(false);
    expect(container.querySelector('.he-chat__view.is-message')!.hasAttribute('hidden')).toBe(false);
    link.remove();
  });

  it('keeps the launcher’s words as its name when they are shown beside the icon', () => {
    const { container } = shell({ showLabel: true });
    const launcher = container.querySelector('.he-chat__launcher')!;
    expect(launcher.hasAttribute('aria-label')).toBe(false);
    expect(launcher.textContent).toBe('Ask us');
  });
});

describe('finding an answer', () => {
  const many = {
    ...content,
    faq: Array.from({ length: 9 }, (_, n) => ({ id: `q${n}`, question: `Question ${n}?`, answer: n === 4 ? 'We design the café’s logo.' : 'Something else.', group: n < 5 ? 'One' : 'Two' })),
  };

  it('starts as a list of topics, each opening on its questions', async () => {
    const data = chatPanelData(chatSchema.parse(many), { services: 'S', faq: 'F', learnMore: 'L' });
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(data), { status: 200 }));
    const { container } = mount(many);
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(container.querySelectorAll('details.he-chat__group')).toHaveLength(2));
    expect([...container.querySelectorAll('details.he-chat__group')].every((d) => !(d as HTMLDetailsElement).open)).toBe(true);
    expect(container.querySelector('.he-chat__count')!.textContent).toBe('5');
  });

  it('searches questions and answers, ignoring case and accents, and says when nothing matched', async () => {
    const data = chatPanelData(chatSchema.parse(many), { services: 'S', faq: 'F', learnMore: 'L' });
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(data), { status: 200 }));
    const { container } = mount(many);
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    const search = await waitFor(() => {
      const box = container.querySelector<HTMLInputElement>('input.he-chat__search');
      expect(box).toBeTruthy();
      return box!;
    });
    fireEvent.change(search, { target: { value: 'CAFE logo' } });
    expect(container.querySelectorAll('details.he-chat__qa')).toHaveLength(1);
    expect(container.textContent).toContain('Question 4?');
    fireEvent.change(search, { target: { value: 'zebra' } });
    expect(container.querySelectorAll('details.he-chat__qa')).toHaveLength(0);
    expect(container.querySelector('.he-chat__found')!.textContent).toBe(MESSAGES['chat.noMatch']);
  });

  it('offers no search box for a short list', async () => {
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(container.textContent).toContain('Branding'));
    expect(container.querySelector('input.he-chat__search')).toBeNull();
  });
});

/* 3.40.1 — a cookie notice along the bottom of a phone covered the launcher until it was answered. */
describe('a cookie notice in the way', () => {
  const launcher = { left: 314, right: 370 };
  const pill = { left: 16, right: 374, top: 749, bottom: 817, height: 68 };

  it('lifts the launcher just above a notice along the bottom in its column', () => {
    expect(cookieClearance(pill, launcher, 844)).toBe(844 - 749 + 12);
  });

  it('leaves it where it is otherwise', () => {
    expect(cookieClearance(null, launcher, 844)).toBe(0);
    // Desktop: a centred pill beside the launcher, not under it.
    expect(cookieClearance({ left: 468, right: 972, top: 817, bottom: 873, height: 56 }, { left: 1364, right: 1420 }, 900)).toBe(0);
    // A notice at the top of the screen, or one that is a modal over everything.
    expect(cookieClearance({ ...pill, top: 20, bottom: 88 }, launcher, 844)).toBe(0);
    expect(cookieClearance(pill, launcher, 844, true)).toBe(0);
    // Hidden (no height).
    expect(cookieClearance({ ...pill, height: 0 }, launcher, 844)).toBe(0);
  });

  it('writes nothing on the widget while there is no notice', () => {
    const { container } = shell();
    expect((container.querySelector('.he-chat') as HTMLElement).style.getPropertyValue('--he-chat-clear')).toBe('');
  });
});
