// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: () => '/about/' }));

import { type GuideWords } from '@/components/site/ChatGuide';
import { ChatShell } from '@/components/site/ChatShell';
import { chatPanelData, chatSchema } from '@/lib/chat';
import type { GuideForm } from '@/lib/chatGuide';
import { MESSAGES } from '@/lib/messages';

/* ═══════════════════════════════════════════════════════════════════════════
   The guided conversation in the browser (3.41)
   ───────────────────────────────────────────────────────────────────────────
   Greeting, name, email, topic, service, its page and questions, a quote,
   and the message sent through the chat's form with the route on it — then
   back to the topics, or a fresh start.
   ═══════════════════════════════════════════════════════════════════════════ */

const chat = chatSchema.parse({
  enabled: true,
  flow: 'guided',
  topics: [
    { id: 'studio', title: 'Studio services' },
    { id: 'ops', title: 'Operation services' },
  ],
  services: [
    { id: 'brand', topic: 'studio', title: 'Branding', text: 'Logos and the rest.', href: '/branding', linkLabel: 'Open the branding page' },
    { id: 'uiux', topic: 'studio', title: 'UI/UX' },
    { id: 'crm', topic: 'ops', title: 'CRM' },
  ],
  faq: [
    { id: 'g1', question: 'Where are you based?', answer: 'Yerevan.' },
    { id: 'b1', service: 'brand', question: 'How long is a brand?', answer: 'About six weeks.' },
  ],
});
const panelData = chatPanelData(chat, { services: MESSAGES['chat.services'], faq: MESSAGES['chat.faq'], learnMore: MESSAGES['chat.learnMore'] });

const guideWords: GuideWords = {
  askName: MESSAGES['chat.askName'],
  askEmail: MESSAGES['chat.askEmail'],
  badEmail: MESSAGES['chat.badEmail'],
  askTopic: MESSAGES['chat.askTopic'],
  servicesIn: MESSAGES['chat.servicesIn'],
  otherTopic: MESSAGES['chat.otherTopic'],
  otherService: MESSAGES['chat.otherService'],
  notSure: MESSAGES['chat.notSure'],
  quote: MESSAGES['chat.quote'],
  openPage: MESSAGES['chat.openPage'],
  serviceFaq: MESSAGES['chat.serviceFaq'],
  pickQuestion: MESSAGES['chat.pickQuestion'],
  ownQuestion: MESSAGES['chat.ownQuestion'],
  askQuote: MESSAGES['chat.askQuote'],
  askQuestion: MESSAGES['chat.askQuestion'],
  askOther: MESSAGES['chat.askOther'],
  typeName: MESSAGES['chat.typeName'],
  typeEmail: MESSAGES['chat.typeEmail'],
  typeMessage: MESSAGES['chat.typeMessage'],
  send: MESSAGES['chat.send'],
  sending: MESSAGES['form.sending'],
  sendFailed: MESSAGES['form.error'],
  required: MESSAGES['form.required'],
  captchaRequired: MESSAGES['captcha.required'],
  sent: MESSAGES['chat.sent'],
  again: MESSAGES['chat.again'],
  startOver: MESSAGES['chat.startOver'],
  back: MESSAGES['chat.back'],
  you: MESSAGES['chat.you'],
};

const form: GuideForm = {
  formId: 'chatform1',
  formName: 'Live chat',
  name: 'name',
  email: 'email',
  message: 'message',
  consent: null,
  hidden: [{ name: 'channel', source: 'static', value: 'live-chat' }],
  captcha: 'inherit',
  after: { redirect: '', track: false, event: '', adsConversion: '', yandexGoal: '', linkedinConversion: '' },
  complete: true,
};

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  window.sessionStorage.clear();
  fetchMock = vi.fn(async (url: string) =>
    String(url).startsWith('/api/chat')
      ? new Response(JSON.stringify(panelData), { status: 200, headers: { 'content-type': 'application/json' } })
      : new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } }),
  );
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const words = {
  open: 'Ask us',
  close: 'Close',
  back: 'Back',
  title: 'How can we help?',
  messagePrompt: '',
  messageButton: '',
  messageTitle: '',
  loading: 'Loading…',
  failed: 'That did not load.',
  retry: 'Try again',
  search: 'Search',
  noMatch: 'Nothing matched.',
};

const mount = (guideForm: GuideForm | null = form) =>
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
      guide={{ form: guideForm, greeting: 'Hello from the studio.', words: guideWords }}
    />,
  );

function type(container: HTMLElement, value: string) {
  const input = container.querySelector<HTMLInputElement>('.he-chat__input')!;
  fireEvent.change(input, { target: { value } });
  fireEvent.submit(input.closest('form')!);
}
const choices = (container: HTMLElement) => [...container.querySelectorAll('.he-chat__choices .he-chat__choice')].map((b) => b.textContent);
const choose = (container: HTMLElement, label: string) => {
  const button = [...container.querySelectorAll<HTMLButtonElement>('.he-chat__choice')].find((b) => b.textContent === label);
  if (!button) throw new Error(`No “${label}” among ${choices(container).join(', ')}`);
  fireEvent.click(button);
};

describe('the guided conversation', () => {
  it('greets, asks the name and then the email, checking it', async () => {
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    const log = container.querySelector('.he-chat__log')!;
    expect(log.getAttribute('role')).toBe('log');
    expect(log.textContent).toContain('Hello from the studio.');
    expect(log.textContent).toContain(MESSAGES['chat.askName']);
    // No help-panel list and no message button in this mode.
    expect(container.querySelector('.he-chat__prompt')).toBeNull();
    expect(container.querySelector('.he-chat__view.is-message')).toBeNull();

    type(container, '   ');
    expect(container.querySelector('.he-chat__problem')!.textContent).toBe(MESSAGES['form.required']);
    type(container, 'Ada');
    expect(container.querySelector('.he-chat__msg.is-me')!.textContent).toContain('Ada');
    expect(log.textContent).toContain('Nice to meet you, Ada.');
    expect(container.querySelector<HTMLInputElement>('.he-chat__input')!.type).toBe('email');

    type(container, 'ada@example');
    expect(container.querySelector('.he-chat__problem')!.textContent).toBe(MESSAGES['chat.badEmail']);
    type(container, 'ada@example.com');
    await waitFor(() => expect(choices(container)).toEqual(['Studio services', 'Operation services', MESSAGES['chat.otherTopic']]));
    expect(log.textContent).toContain(MESSAGES['chat.askTopic']);
    expect(container.querySelector('.he-chat__composer')).toBeNull();
  });

  it('walks topic → service → its page and questions, and back', async () => {
    window.sessionStorage.setItem('he-chat-guide', JSON.stringify({ name: 'Ada', email: 'ada@example.com', steps: [] }));
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(choices(container)).toContain('Studio services'));

    choose(container, 'Studio services');
    expect(container.textContent).toContain('Here is what we offer in Studio services:');
    expect(choices(container)).toEqual(['Branding', 'UI/UX', MESSAGES['chat.otherService'], MESSAGES['chat.notSure'], MESSAGES['chat.back']]);

    choose(container, 'Branding');
    const card = container.querySelector('.he-chat__msg.is-card')!;
    expect(card.textContent).toContain('Logos and the rest.');
    expect(card.querySelector('a.he-chat__link')!.getAttribute('href')).toMatch(/^\/branding\/?$/);
    expect(card.querySelector('a.he-chat__link')!.textContent).toBe('Open the branding page');
    expect(card.textContent).toContain('How long is a brand?');
    expect(choices(container)).toEqual([MESSAGES['chat.quote'], MESSAGES['chat.back']]);

    choose(container, MESSAGES['chat.back']);
    expect(container.querySelector('.he-chat__msg.is-card')).toBeNull();
    expect(choices(container)).toContain('Branding');
    choose(container, MESSAGES['chat.back']);
    expect(choices(container)).toContain('Studio services');
  });

  it('answers “another question” with the general questions, then lets them ask their own', async () => {
    window.sessionStorage.setItem('he-chat-guide', JSON.stringify({ name: 'Ada', email: 'ada@example.com', steps: [] }));
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(choices(container)).toContain(MESSAGES['chat.otherTopic']));
    choose(container, MESSAGES['chat.otherTopic']);
    expect(container.textContent).toContain('Where are you based?');
    expect(container.textContent).not.toContain('How long is a brand?');
    choose(container, MESSAGES['chat.ownQuestion']);
    expect(container.textContent).toContain(MESSAGES['chat.askQuestion']);
    expect(container.querySelector('textarea.he-chat__input')).toBeTruthy();
  });

  it('sends the quote through the chat’s form with the route on it, then thanks them', async () => {
    window.sessionStorage.setItem('he-chat-guide', JSON.stringify({ name: 'Ada', email: 'ada@example.com', steps: [{ k: 'topic', id: 'studio' }, { k: 'service', id: 'brand' }] }));
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(choices(container)).toContain(MESSAGES['chat.quote']));
    choose(container, MESSAGES['chat.quote']);
    expect(container.textContent).toContain(MESSAGES['chat.askQuote']);

    type(container, 'A brand for a new casino, please.');
    await waitFor(() => expect(container.textContent).toContain('Thanks, Ada — that’s with us. We’ll reply to ada@example.com.'));
    const sent = fetchMock.mock.calls.find(([url]) => url === '/api/forms')!;
    const body = JSON.parse(String((sent[1] as RequestInit).body));
    expect(body).toMatchObject({
      formId: 'chatform1',
      source: '/about/',
      answers: { name: 'Ada', email: 'ada@example.com', message: 'A brand for a new casino, please.' },
      hidden: { channel: 'live-chat' },
      chat: { intent: 'quote', service: 'brand' },
    });
    expect(container.querySelector('.he-chat__composer')).toBeNull();
    expect(choices(container)).toEqual([MESSAGES['chat.again'], MESSAGES['chat.startOver']]);

    // Back to the topics keeps who they are.
    choose(container, MESSAGES['chat.again']);
    expect(choices(container)).toContain('Studio services');
    expect(JSON.parse(window.sessionStorage.getItem('he-chat-guide')!)).toMatchObject({ name: 'Ada', steps: [] });
  });

  it('starts over from the thanks, forgetting the name and email', async () => {
    window.sessionStorage.setItem('he-chat-guide', JSON.stringify({ name: 'Ada', email: 'ada@example.com', steps: [{ k: 'general' }, { k: 'sent', text: 'Hi' }] }));
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(choices(container)).toContain(MESSAGES['chat.startOver']));
    choose(container, MESSAGES['chat.startOver']);
    expect(container.querySelector('.he-chat__msg.is-me')).toBeNull();
    expect(container.querySelector<HTMLInputElement>('.he-chat__input')!.type).toBe('text');
    expect(JSON.parse(window.sessionStorage.getItem('he-chat-guide')!)).toMatchObject({ name: '', email: '', steps: [] });
  });

  it('shows the server’s reason when the message is refused, and keeps what was written', async () => {
    window.sessionStorage.setItem('he-chat-guide', JSON.stringify({ name: 'Ada', email: 'ada@example.com', steps: [{ k: 'write', intent: 'question', said: 'otherTopic' }] }));
    fetchMock.mockImplementation(async (url: string) =>
      String(url).startsWith('/api/chat')
        ? new Response(JSON.stringify(panelData), { status: 200 })
        : new Response(JSON.stringify({ error: 'Too many forms sent.' }), { status: 429 }),
    );
    const { container } = mount();
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(container.querySelector('textarea.he-chat__input')).toBeTruthy());
    type(container, 'Hello?');
    await waitFor(() => expect(container.querySelector('.he-chat__problem')?.textContent).toBe('Too many forms sent.'));
    expect(container.querySelector<HTMLTextAreaElement>('textarea.he-chat__input')!.value).toBe('Hello?');
  });

  it('without a form to send through, guides but never asks for a name or offers to write', async () => {
    const { container } = render(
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
        message={null}
        guide={{ form: null, greeting: null, words: guideWords }}
      />,
    );
    fireEvent.click(container.querySelector('.he-chat__launcher')!);
    await waitFor(() => expect(choices(container)).toContain('Studio services'));
    expect(container.textContent).not.toContain(MESSAGES['chat.askName']);
    choose(container, 'Studio services');
    choose(container, 'Branding');
    expect(choices(container)).toEqual([MESSAGES['chat.back']]);
  });
});
