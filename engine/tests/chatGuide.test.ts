import { describe, expect, it } from 'vitest';
import { chatPanelData, chatSchema, chatStrings, chatLabel, translateChat } from '../src/lib/chat';
import { generalQuestions, guideForm, looksLikeEmail, rootChoices, routeMeta, serviceQuestions, topicQuestions, topicServices } from '../src/lib/chatGuide';
import { fillWords, liveSteps } from '../src/components/site/ChatGuide';
import { formFieldSchema } from '../src/lib/forms';
import { MESSAGES } from '../src/lib/messages';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat's guided conversation (3.41) — the rules
   ───────────────────────────────────────────────────────────────────────────
   Topics hold services, a question is shown with a service, a topic or
   neither; the conversation fills the message form's name, email and
   message; and the route the visitor took is added to the submission by
   name, never by anything a script made up.
   ═══════════════════════════════════════════════════════════════════════════ */

const words = { services: MESSAGES['chat.services'], faq: MESSAGES['chat.faq'], learnMore: MESSAGES['chat.learnMore'] };

const chat = chatSchema.parse({
  enabled: true,
  flow: 'guided',
  topics: [
    { id: 'studio', title: 'Studio services' },
    { id: 'ops', title: 'Operation services', text: 'We run it for you.' },
    { id: 'empty', title: 'Nothing here yet' },
  ],
  services: [
    { id: 'brand', topic: 'studio', title: 'Branding', text: 'Logos.', href: '/branding' },
    { id: 'uiux', topic: 'studio', title: 'UI/UX', href: '/ui-ux' },
    { id: 'crm', topic: 'ops', title: 'CRM' },
    { id: 'loose', title: 'Audits' },
    { id: 'gone', topic: 'deleted-topic', title: 'Orphan' },
  ],
  faq: [
    { id: 'g1', question: 'Where are you?', answer: 'Everywhere.' },
    { id: 's1', topic: 'studio', question: 'How does the studio work?', answer: '…' },
    { id: 'b1', service: 'brand', question: 'How long is a brand?', answer: 'Six weeks.' },
    { id: 'b2', service: 'brand', topic: 'ops', question: 'Do you name brands?', answer: 'Yes.' },
    { id: 'c1', service: 'crm', question: 'Which CRM?', answer: 'Yours.' },
    { id: 'x1', service: 'nope', question: 'Tied to nothing real', answer: '…' },
  ],
});
const data = chatPanelData(chat, words);

describe('settings', () => {
  it('is the help panel unless set, and an older row reads as before', () => {
    const old = chatSchema.parse({ services: [{ id: 'a', title: 'A' }], faq: [{ id: 'q', question: 'Q?' }] });
    expect(old.flow).toBe('panel');
    expect(old.topics).toEqual([]);
    expect(old.services[0]!.topic).toBe('');
    expect(old.faq[0]).toMatchObject({ topic: '', service: '' });
    expect(chatPanelData(old, words).topics).toEqual([]);
  });

  it('refuses two topics with one id, and a topic without a name', () => {
    expect(chatSchema.safeParse({ topics: [{ id: 'a', title: 'A' }, { id: 'a', title: 'B' }] }).success).toBe(false);
    expect(chatSchema.safeParse({ topics: [{ id: 'a', title: ' ' }] }).success).toBe(false);
  });

  it('sends the topics to the browser only for the guided conversation', () => {
    expect(data.topics.map((t) => t.id)).toEqual(['studio', 'ops', 'empty']);
    expect(chatPanelData({ ...chat, flow: 'panel' }, words).topics).toEqual([]);
  });
});

describe('what belongs where', () => {
  it('offers the topics that hold something, then the services in no topic', () => {
    expect(rootChoices(data).map((c) => `${c.kind}:${c.id}`)).toEqual(['topic:studio', 'topic:ops', 'service:loose', 'service:gone']);
  });

  it('lists a topic’s services in their order', () => {
    expect(topicServices(data, 'studio').map((s) => s.id)).toEqual(['brand', 'uiux']);
  });

  it('shows a service’s own questions, whatever topic they also name', () => {
    expect(serviceQuestions(data, 'brand').map((q) => q.id)).toEqual(['b1', 'b2']);
  });

  it('answers “not sure” with the topic’s own questions, or else its services’', () => {
    expect(topicQuestions(data, 'studio').map((q) => q.id)).toEqual(['s1']);
    expect(topicQuestions(data, 'ops').map((q) => q.id)).toEqual(['c1']);
    expect(topicQuestions(data, 'nope')).toEqual([]);
  });

  it('keeps general questions for “another question”, a question tied to nothing real among them', () => {
    expect(generalQuestions(data).map((q) => q.id)).toEqual(['g1', 'x1']);
  });

  it('shows every question as general when none is tied to anything', () => {
    const plain = chatPanelData(chatSchema.parse({ faq: [{ id: 'a', question: 'A?' }, { id: 'b', question: 'B?' }] }), words);
    expect(generalQuestions(plain).map((q) => q.id)).toEqual(['a', 'b']);
  });

  it('lists the services themselves on a site with no topics', () => {
    const flat = chatPanelData(chatSchema.parse({ flow: 'guided', services: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] }), words);
    expect(rootChoices(flat).map((c) => c.kind + c.id)).toEqual(['servicea', 'serviceb']);
  });

  it('ends a remembered conversation where it names something the site no longer has', () => {
    expect(liveSteps([{ k: 'topic', id: 'studio' }, { k: 'service', id: 'brand' }], data)).toHaveLength(2);
    expect(liveSteps([{ k: 'topic', id: 'studio' }, { k: 'service', id: 'deleted' }, { k: 'general' }], data)).toEqual([{ k: 'topic', id: 'studio' }]);
  });
});

describe('the message form, as the conversation fills it', () => {
  const field = (f: Record<string, unknown>) => formFieldSchema.parse({ options: [], ...f });
  const base = { formName: 'Live chat', hidden: [], captcha: 'inherit' as const, after: { redirect: '', track: true, event: 'generate_lead', adsConversion: '', yandexGoal: '', linkedinConversion: '' } };

  it('finds the name, the email and the message', () => {
    const form = guideForm(
      {
        ...base,
        fields: [
          field({ id: 'company', type: 'text', label: 'Company' }),
          field({ id: 'name', type: 'text', label: 'Name', required: true }),
          field({ id: 'mail', type: 'email', label: 'Email', required: true }),
          field({ id: 'msg', type: 'textarea', label: 'Message', required: true }),
        ],
      },
      'f1',
    );
    expect(form).toMatchObject({ formId: 'f1', name: 'name', email: 'mail', message: 'msg', consent: null, complete: true });
  });

  it('is not complete when the form requires something it cannot ask, or has no message box', () => {
    const company = guideForm({ ...base, fields: [field({ id: 'msg', type: 'textarea', label: 'M' }), field({ id: 'size', type: 'select', label: 'Size', options: ['1'], required: true })] }, 'f');
    expect(company.complete).toBe(false);
    expect(guideForm({ ...base, fields: [field({ id: 'name', type: 'text', label: 'N' })] }, 'f').complete).toBe(false);
  });

  it('asks a consent tick box, and never a question shown only on a condition', () => {
    const form = guideForm(
      {
        ...base,
        fields: [
          field({ id: 'other', type: 'text', label: 'Other', showIf: { field: 'x', equals: 'y' } }),
          field({ id: 'msg', type: 'textarea', label: 'M', required: true }),
          field({ id: 'ok', type: 'consent', label: 'I agree', required: true }),
        ],
      },
      'f',
    );
    expect(form).toMatchObject({ name: null, consent: { id: 'ok', label: 'I agree', required: true }, complete: true });
  });

  it('checks an email loosely', () => {
    expect(looksLikeEmail('ada@example.com')).toBe(true);
    expect(looksLikeEmail(' ada@example.co ')).toBe(true);
    expect(looksLikeEmail('ada@example')).toBe(false);
    expect(looksLikeEmail('ada example.com')).toBe(false);
  });
});

describe('the route on the submission', () => {
  it('names the topic and service in the main language, the topic from the service', () => {
    expect(routeMeta(chat, { intent: 'quote', service: 'brand' })).toEqual({ chatIntent: 'quote', chatTopic: 'Studio services', chatService: 'Branding' });
    expect(routeMeta(chat, { intent: 'other', topic: 'ops' })).toEqual({ chatIntent: 'other', chatTopic: 'Operation services' });
  });

  it('drops an id that is not the widget’s', () => {
    expect(routeMeta(chat, { intent: 'question', topic: 'made-up', service: 'also-made-up' })).toEqual({ chatIntent: 'question' });
  });
});

describe('words', () => {
  it('fills the visitor’s name, and reads well without one', () => {
    expect(fillWords(MESSAGES['chat.sent'], { name: 'Ada', email: 'a@b.co' })).toBe('Thanks, Ada — that’s with us. We’ll reply to a@b.co.');
    expect(fillWords(MESSAGES['chat.sent'], { name: '', email: 'a@b.co' })).toBe('Thanks — that’s with us. We’ll reply to a@b.co.');
    expect(fillWords(MESSAGES['chat.askEmail'], { name: '' })).toBe('Nice to meet you. What’s your email, so we can write back?');
    expect(fillWords('In {topic}: {unknown}', { topic: 'Studio' })).toBe('In Studio: {unknown}');
  });

  it('offers the topics and the conversation’s lines to translators, and lays a translation over them', () => {
    const guided = chatSchema.parse({ ...chat, texts: { askName: 'Your name?' } });
    const paths = chatStrings(guided).map((s) => s.path);
    expect(paths).toContain('topics.studio.title');
    expect(paths).toContain('topics.ops.text');
    expect(paths).toContain('texts.askName');
    expect(chatLabel('topics.ops.text')).toBe('Topic text');
    expect(chatLabel('texts.askName')).toBe('Conversation · asking the name');
    const ru = translateChat(guided, { strings: { 'topics.studio.title': 'Студия', 'texts.askName': 'Как вас зовут?' } });
    expect(ru.topics[0]!.title).toBe('Студия');
    expect(ru.topics[0]!.id).toBe('studio');
    expect(ru.texts.askName).toBe('Как вас зовут?');
    // The route keeps the main language's names whatever the visitor read.
    expect(routeMeta(guided, { intent: 'quote', service: 'brand' }).chatTopic).toBe('Studio services');
  });
});

describe('the forms endpoint', () => {
  it('adds the route only on the chat’s own form, and never over a hidden field the form defines', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('../src/app/api/forms/route.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/if \(body\.chat && \(await isChatForm\(body\.formId\)\)\)/);
    expect(source).toMatch(/routeMeta\(await getSiteChat\(\), body\.chat\)/);
    expect(source).toMatch(/if \(!\(key in meta\)\) meta\[key\] = value;/);
  });
});
