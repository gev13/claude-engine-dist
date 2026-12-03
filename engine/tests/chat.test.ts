import { readFileSync } from 'node:fs';
import { PORTABLE_SEO_KEYS, SITE_SETTING_FIELDS, parseSiteSettings } from '@/lib/siteSettings';
import { describe, expect, it } from 'vitest';
import {
  chatHasContent,
  chatHasHome,
  chatPanelData,
  chatLabel,
  chatFaqSchema,
  chatSchema,
  chatServiceSchema,
  chatStrings,
  cleanChatTranslation,
  defaultChat,
  faqGroups,
  resolveChat,
  translateChat,
} from '../src/lib/chat';
import { MESSAGES } from '../src/lib/messages';
import { pathInMainLanguage, searchQuestions } from '../src/components/site/ChatShell';
import { checkSetting } from '../src/server/engine/importCheck';
import { isPortableSettingKey } from '../src/server/engine/transfer';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat widget (3.40)
   ───────────────────────────────────────────────────────────────────────────
   Off until somebody switches it on, nothing drawn without content, every
   link through the site's href allowlist, and translations that stay on the
   item they were written for when the list is reordered.
   ═══════════════════════════════════════════════════════════════════════════ */

const service = (id: string, title: string) => ({ id, title, text: `${title} text`, href: `/${id}` });
const question = (id: string, q: string, group = '') => ({ id, question: q, answer: `${q} answer`, group });

const form = {
  id: 'chatform1',
  type: 'form',
  props: { formName: 'Northwind chat', fields: [{ id: 'message', type: 'textarea', label: 'Message', required: true }] },
};

describe('settings', () => {
  it('is switched off, bottom-right, on every page and in the site’s colours by default', () => {
    expect(defaultChat()).toMatchObject({ enabled: false, position: 'bottom-right', pages: 'all', devices: 'all', scheme: 'site', accent: '', services: [], faq: [], blocks: [] });
  });

  it('reads a missing or broken row as the switched-off default, never an error', () => {
    expect(resolveChat(undefined).enabled).toBe(false);
    expect(resolveChat({ enabled: 'yes please' }).enabled).toBe(false);
    expect(resolveChat({ enabled: true }).enabled).toBe(true);
  });

  it('keeps links, colours and page patterns to safe grammars', () => {
    expect(chatSchema.safeParse({ services: [{ ...service('a', 'A'), href: 'javascript:alert(1)' }] }).success).toBe(false);
    expect(chatSchema.safeParse({ faq: [{ ...question('a', 'Q'), href: 'data:text/html,x' }] }).success).toBe(false);
    expect(chatSchema.safeParse({ services: [{ ...service('a', 'A'), href: 'https://example.com/x' }] }).success).toBe(true);
    expect(chatSchema.safeParse({ accent: 'red;}body{display:none' }).success).toBe(false);
    expect(chatSchema.safeParse({ accent: '#0a7cff', accentText: '#fff' }).success).toBe(true);
    expect(chatSchema.safeParse({ pages: 'only', paths: ['/blog/*'] }).success).toBe(true);
    expect(chatSchema.safeParse({ paths: ['javascript:x'] }).success).toBe(false);
  });

  it('refuses two items with one id, and an item id that could not be a path segment', () => {
    expect(chatSchema.safeParse({ services: [service('a', 'A'), service('a', 'B')] }).success).toBe(false);
    expect(chatSchema.safeParse({ faq: [question('a.b', 'Q')] }).success).toBe(false);
  });

  it('holds a whole real-sized help centre (well over a hundred questions)', () => {
    const faq = Array.from({ length: 150 }, (_, n) => question(`q${n}`, `Question ${n}?`, `Group ${n % 12}`));
    expect(chatSchema.safeParse({ faq }).success).toBe(true);
  });
});

describe('what it draws', () => {
  it('draws nothing while switched on with nothing to show', () => {
    const chat = chatSchema.parse({ enabled: true });
    expect(chatHasContent(chat)).toBe(false);
    expect(chatHasContent({ ...chat, services: [chatServiceSchema.parse(service('a', 'A'))] })).toBe(true);
    expect(chatHasContent({ ...chat, showServices: false, services: [chatServiceSchema.parse(service('a', 'A'))] })).toBe(false);
  });

  it('groups questions in the order the groups first appear', () => {
    const chat = chatSchema.parse({ faq: [question('1', 'A', 'Pricing'), question('2', 'B', ''), question('3', 'C', 'Pricing'), question('4', 'D', 'Studio')] });
    expect(faqGroups(chat.faq).map((g) => [g.group, g.items.map((i) => i.id)])).toEqual([
      ['Pricing', ['1', '3']],
      ['', ['2']],
      ['Studio', ['4']],
    ]);
  });

  it('has a built-in word for every text box left empty', () => {
    for (const key of ['chat.open', 'chat.close', 'chat.back', 'chat.title', 'chat.services', 'chat.faq', 'chat.messagePrompt', 'chat.messageButton', 'chat.messageTitle', 'chat.learnMore']) {
      expect(MESSAGES[key as keyof typeof MESSAGES], key).toBeTruthy();
    }
  });

  it('matches page patterns in the main language’s terms', () => {
    expect(pathInMainLanguage('/hy/pricing', '/hy')).toBe('/pricing');
    expect(pathInMainLanguage('/hy', '/hy')).toBe('/');
    expect(pathInMainLanguage('/hyper', '/hy')).toBe('/hyper');
    expect(pathInMainLanguage('/pricing', '')).toBe('/pricing');
  });
});

describe('translation', () => {
  const chat = chatSchema.parse({
    texts: { title: 'How can we help?', greeting: 'Hi there' },
    services: [service('brand', 'Branding'), service('ux', 'UX design')],
    faq: [question('price', 'How much?', 'Pricing')],
    blocks: [form],
  });

  it('offers words only — never links, colours, ids or settings', () => {
    const paths = chatStrings(chat).map((s) => s.path);
    expect(paths).toContain('texts.title');
    expect(paths).toContain('services.brand.title');
    expect(paths).toContain('faq.price.answer');
    expect(paths).toContain('faq.price.group');
    expect(paths.some((p) => p.startsWith('blocks.') && p.endsWith('label'))).toBe(true);
    expect(paths.some((p) => /href|accent|position|paths|\.id$/.test(p))).toBe(false);
  });

  it('keeps a translation on its own item when the list is reordered', () => {
    const strings = cleanChatTranslation(chat, { 'services.ux.title': 'UX դիզայն', 'texts.title': 'Ինչո՞վ օգնել' });
    const reordered = { ...chat, services: [...chat.services].reverse() };
    const out = translateChat(reordered, { strings });
    expect(out.services.map((s) => s.title)).toEqual(['UX դիզայն', 'Branding']);
    expect(out.texts.title).toBe('Ինչո՞վ օգնել');
    // Settings and links are always the main language's.
    expect(out.services[0]!.href).toBe('/ux');
  });

  it('shows a question added later in its original words', () => {
    const later = { ...chat, faq: [...chat.faq, chatFaqSchema.parse(question('new', 'New one?'))] };
    expect(translateChat(later, { strings: { 'faq.price.question': 'Որքա՞ն' } }).faq.map((q) => q.question)).toEqual(['Որքա՞ն', 'New one?']);
  });

  it('stores only translations for words the widget has, and only where they differ', () => {
    expect(cleanChatTranslation(chat, { 'texts.title': 'How can we help?', 'services.gone.title': 'X', 'texts.greeting': '  Բարև  ', accent: '#000' })).toEqual({
      'texts.greeting': 'Բարև',
    });
  });

  it('labels each word for the translator', () => {
    expect(chatLabel('texts.messageButton')).toBe('Message button');
    expect(chatLabel('faq.price.answer')).toBe('Answer');
    expect(chatLabel('blocks.0.props.fields.0.label')).toBe('Message form · label');
  });
});

describe('moving a site', () => {
  it('carries the widget and each language’s words in a content export', () => {
    expect(isPortableSettingKey('chat')).toBe(true);
    expect(isPortableSettingKey('chat:hy')).toBe(true);
    expect(isPortableSettingKey('chatter')).toBe(false);
  });

  it('checks an imported widget like the screen does, and a translation as words only', () => {
    expect(checkSetting('chat', { enabled: true, blocks: [form] }).ok).toBe(true);
    expect(checkSetting('chat', { blocks: [{ id: 'f', type: 'form', props: { formName: 'x', fields: [] } }] }).ok).toBe(false);
    expect(checkSetting('chat', { services: [{ id: 'a', title: 'A', href: 'javascript:x' }] }).ok).toBe(false);
    expect(checkSetting('chat:hy', { strings: { 'texts.title': 'Բարև' } }).ok).toBe(true);
    expect(checkSetting('chat:hy', { strings: 'nope' }).ok).toBe(false);
  });
});

describe('the message form', () => {
  it('is found by the forms endpoint only while the widget is on and offering it', () => {
    const source = readFileSync('src/server/content/forms.ts', 'utf8');
    expect(source).toMatch(/getSiteChat\(locale\)/);
    expect(source).toMatch(/chat\.enabled && chat\.showMessage/);
  });
});

describe('the site-wide switch (Settings → Features)', () => {
  it('is a site setting, off unless set, that travels with the content', () => {
    expect(SITE_SETTING_FIELDS['features.liveChat']).toBe('liveChat');
    expect(parseSiteSettings({}).liveChat).toBeUndefined();
    expect(parseSiteSettings({ liveChat: 'yes' }).liveChat).toBeUndefined();
    expect((PORTABLE_SEO_KEYS as readonly string[]).includes('features.liveChat')).toBe(true);
  });

  it('gates everything the public site reads, and nothing the admin saves', () => {
    for (const file of ['src/app/(site)/[locale]/layout.tsx', 'src/app/api/chat/route.ts', 'src/server/content/forms.ts']) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).toMatch(/getSiteChat\(/);
      expect(source, file).not.toMatch(/\bgetChat\(/);
    }
    // The admin edits the stored row as it is: reading it through the switch would save `enabled: false` over it.
    expect(readFileSync('src/app/api/admin/chat/route.ts', 'utf8')).toMatch(/\bgetChat\(\)/);
    expect(readFileSync('src/server/content/chat.ts', 'utf8')).toMatch(/if \(!\(await liveChatFeatureOn\(\)\)\) return resolveChat\(undefined\)/);
  });
});

describe('what the panel loads', () => {
  const chat = chatSchema.parse({
    services: [service('brand', 'Branding'), { id: 'plain', title: 'Plain', text: '' }],
    faq: [question('a', 'A?', 'G1'), question('b', 'B?', 'G1')],
    texts: { services: 'Our work' },
  });
  const words = { services: 'What we do', faq: 'Questions', learnMore: 'More' };

  it('carries words and links only, with the engine’s words where the widget has none', () => {
    const data = chatPanelData(chat, words);
    expect(data.servicesHeading).toBe('Our work');
    expect(data.faqHeading).toBe('Questions');
    expect(data.services[0]!.link).toEqual({ href: '/brand', label: 'More' });
    expect(data.services[1]!.link).toBeNull();
    expect(data.groups).toEqual([{ group: 'G1', items: [expect.objectContaining({ id: 'a' }), expect.objectContaining({ id: 'b' })] }]);
    expect(JSON.stringify(data)).not.toMatch(/enabled|accent|paths|blocks/);
  });

  it('leaves out a section that is switched off, and says when there is nothing to load', () => {
    expect(chatPanelData({ ...chat, showFaq: false }, words).groups).toEqual([]);
    expect(chatHasHome({ ...chat, showFaq: false, showServices: false })).toBe(false);
    expect(chatHasHome(chat)).toBe(true);
  });
});

describe('searching the answers', () => {
  const item = (id: string, question: string, answer = '') => ({ id, question, answer, link: null });
  const groups = [
    { group: 'G', items: [item('a', 'Do you sign an NDA?'), item('b', 'Which standards do you follow?'), item('c', 'Can you design a café logo?', 'We don’t charge extra.')] },
  ];
  const ids = (q: string) => searchQuestions(groups, q).map((i) => i.id);

  it('matches from the start of a word, every word typed', () => {
    expect(ids('nda')).toEqual(['a']);
    expect(ids('stand')).toEqual(['b']);
    expect(ids('design logo')).toEqual(['c']);
    expect(ids('design zebra')).toEqual([]);
  });

  it('ignores case, accents and curly quotes, and takes punctuation literally', () => {
    expect(ids('CAFE')).toEqual(['c']);
    expect(ids("don't")).toEqual(['c']);
    expect(() => ids('(*[')).not.toThrow();
    expect(ids('   ')).toEqual([]);
  });
});

describe('what a translation can never change', () => {
  const chat = chatSchema.parse({
    blocks: [{ id: 'f1', type: 'form', props: { formName: 'Northwind chat', fields: [{ id: 'topic', type: 'select', label: 'Topic', options: ['Sales'] }] } }],
  });

  it('keeps the form’s name, which files its messages and picks its webhook', () => {
    expect(chatStrings(chat).some((s) => s.path.endsWith('formName'))).toBe(false);
    expect(cleanChatTranslation(chat, { 'blocks.0.props.formName': 'Чат' })).toEqual({});
    const out = translateChat(chat, { strings: { 'blocks.0.props.formName': 'Чат', 'blocks.0.props.fields.0.label': 'Тема' } });
    expect((out.blocks[0]!.props as { formName: string }).formName).toBe('Northwind chat');
    expect(JSON.stringify(out.blocks[0])).toContain('Тема');
  });

  it('labels a choice’s answers as options', () => {
    expect(chatLabel('blocks.0.props.fields.0.options.0')).toBe('Message form · option');
  });
});
