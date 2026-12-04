import { z } from 'zod';
import { isSafeHref } from './navigation';
import { pagePathPattern } from './popups';
import { isColor } from './theme';
import { applyStrings, collectStrings, type TranslatableString } from './translate';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat widget (3.40)
   ───────────────────────────────────────────────────────────────────────────
   A button in a corner of the site that opens a small help panel: the site's
   services, its questions and answers, and "send us a message", which is an
   ordinary form block. Nothing here talks to a person or a model — it shows
   what the site's administrator typed, and the message goes through the
   forms the engine already has (fields, CAPTCHA, email, webhooks).

   One `chat` settings row, edited at /admin/chat, replaced whole on save like
   the popups. Translations are a second row per language, `chat:<locale>`,
   holding **only the translated words**, keyed by where they sit — so the
   colours, the pages and the list of questions are always the main
   language's, and a question added later shows in its original words until
   somebody translates it, rather than missing from that language.
   ═══════════════════════════════════════════════════════════════════════════ */

export const CHAT_SETTING_KEY = 'chat';

export const CHAT_POSITIONS = ['bottom-right', 'bottom-left'] as const;
/** The site's colours, or one of the theme's alternative schemes (`.he-scheme-alt`, `.he-scheme-alt2`). */
export const CHAT_SCHEMES = ['site', 'alt', 'alt2'] as const;
export const CHAT_ICONS = ['chat', 'question', 'mail'] as const;
/**
 * 3.41 — how the panel works: a help panel (services, questions, a message
 * button), or a guided conversation that asks the visitor's name and email,
 * then walks topic → service → that service's page, questions and a quote.
 */
export const CHAT_FLOWS = ['panel', 'guided'] as const;

export const CHAT_FLOW_LABELS: Record<(typeof CHAT_FLOWS)[number], string> = {
  panel: 'A help panel: services, questions and a message button',
  guided: 'A guided conversation: name and email, then topics → services → details',
};

export const CHAT_POSITION_LABELS: Record<(typeof CHAT_POSITIONS)[number], string> = {
  'bottom-right': 'Bottom-right corner',
  'bottom-left': 'Bottom-left corner',
};

export const CHAT_SCHEME_LABELS: Record<(typeof CHAT_SCHEMES)[number], string> = {
  site: 'The site’s colours',
  alt: 'The alternative colour scheme',
  alt2: 'The second alternative scheme',
};

export const CHAT_ICON_LABELS: Record<(typeof CHAT_ICONS)[number], string> = {
  chat: 'Speech bubble',
  question: 'Question mark',
  mail: 'Envelope',
};

const itemId = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);
/** Another item's id, or empty for none. A reference to an item since removed reads as none. */
const itemRef = z.string().regex(/^(|[A-Za-z0-9_-]{1,40})$/).default('');
const colour = z
  .string()
  .trim()
  .max(60)
  .refine((v) => v === '' || isColor(v), 'Not a valid colour')
  .default('');
const optionalHref = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || isSafeHref(v), 'Use a path like /about or a full https:// URL')
  .default('');

/** 3.41 — a topic the guided conversation offers first ("Studio services"), holding services. */
export const chatTopicSchema = z.object({
  id: itemId,
  title: z.string().trim().min(1, 'A topic needs a name').max(80),
  /** What the conversation says when the topic is chosen; empty is the engine's "Here is what we offer in …". */
  text: z.string().trim().max(400).default(''),
});

export const chatServiceSchema = z.object({
  id: itemId,
  /** 3.41 — the topic it is listed under in the guided conversation. */
  topic: itemRef,
  title: z.string().trim().min(1, 'A service needs a name').max(120),
  text: z.string().trim().max(600).default(''),
  /** Where "Learn more" goes; empty shows no link. */
  href: optionalHref,
  /** The link's words; empty uses the engine's "Learn more" (Site translations). */
  linkLabel: z.string().trim().max(60).default(''),
});

export const chatFaqSchema = z.object({
  id: itemId,
  /** Questions with the same group are shown together under it, in the order the groups first appear. */
  group: z.string().trim().max(80).default(''),
  /** 3.41 — in the guided conversation, shown with this service (or, without one, this topic); neither is a general question. */
  topic: itemRef,
  service: itemRef,
  question: z.string().trim().min(1, 'A question needs its words').max(300),
  answer: z.string().trim().max(4000).default(''),
  href: optionalHref,
  linkLabel: z.string().trim().max(60).default(''),
});

/** Every visible word the panel uses. Empty means the engine's own (lib/messages.ts, translated in Site translations). */
export const chatTextsSchema = z.object({
  /** The launcher's words beside its icon, and its name for screen readers. */
  launcher: z.string().trim().max(40).default(''),
  title: z.string().trim().max(80).default(''),
  /** A line or two under the title; nothing when empty. */
  greeting: z.string().trim().max(400).default(''),
  services: z.string().trim().max(80).default(''),
  faq: z.string().trim().max(80).default(''),
  messagePrompt: z.string().trim().max(160).default(''),
  messageButton: z.string().trim().max(60).default(''),
  /** The heading over the form. */
  messageTitle: z.string().trim().max(80).default(''),
  /* ── 3.41 — the guided conversation's own lines; `{name}`, `{topic}` are filled in ── */
  askName: z.string().trim().max(200).default(''),
  askEmail: z.string().trim().max(200).default(''),
  askTopic: z.string().trim().max(200).default(''),
  otherTopic: z.string().trim().max(60).default(''),
  otherService: z.string().trim().max(60).default(''),
  notSure: z.string().trim().max(60).default(''),
  quote: z.string().trim().max(60).default(''),
  askQuote: z.string().trim().max(300).default(''),
  askQuestion: z.string().trim().max(300).default(''),
  askOther: z.string().trim().max(300).default(''),
  sent: z.string().trim().max(300).default(''),
});

const chatBlock = z.object({ id: z.string(), type: z.string(), props: z.record(z.string(), z.unknown()), style: z.unknown().optional() }).passthrough();

export const chatSchema = z.object({
  enabled: z.boolean().default(false),
  /* ── Where ──────────────────────────────────────────────────────────── */
  pages: z.enum(['all', 'only', 'except']).default('all'),
  paths: z.array(pagePathPattern).max(30).default([]),
  devices: z.enum(['all', 'desktop', 'mobile']).default('all'),
  /* ── Look ───────────────────────────────────────────────────────────── */
  position: z.enum(CHAT_POSITIONS).default('bottom-right'),
  /** Pixels from the side and from the bottom of the window. */
  offsetX: z.number().int().min(0).max(120).default(20),
  offsetY: z.number().int().min(0).max(200).default(20),
  scheme: z.enum(CHAT_SCHEMES).default('site'),
  /** The launcher and the panel's top; empty is the site's accent. */
  accent: colour,
  /** Words and icons on the accent; empty is the site's text on the accent. */
  accentText: colour,
  /** The panel's own background and text; empty follows the scheme. */
  background: colour,
  text: colour,
  icon: z.enum(CHAT_ICONS).default('chat'),
  /** Show the launcher's words beside the icon (on screens wider than a phone). */
  showLabel: z.boolean().default(false),
  texts: chatTextsSchema.prefault({}),
  /* ── Content ────────────────────────────────────────────────────────── */
  flow: z.enum(CHAT_FLOWS).default('panel'),
  topics: z
    .array(chatTopicSchema)
    .max(12)
    .default([])
    .refine((list) => new Set(list.map((t) => t.id)).size === list.length, 'Two topics share an id'),
  showServices: z.boolean().default(true),
  showFaq: z.boolean().default(true),
  showMessage: z.boolean().default(true),
  services: z
    .array(chatServiceSchema)
    .max(40)
    .default([])
    .refine((list) => new Set(list.map((s) => s.id)).size === list.length, 'Two services share an id'),
  faq: z
    .array(chatFaqSchema)
    .max(150)
    .default([])
    .refine((list) => new Set(list.map((q) => q.id)).size === list.length, 'Two questions share an id'),
  /** "Send us a message": ordinary blocks, normally one form block (or a synced saved block holding one). */
  blocks: z.array(chatBlock).max(6).default([]),
});

export type Chat = z.infer<typeof chatSchema>;
export type ChatService = z.infer<typeof chatServiceSchema>;
export type ChatTopic = z.infer<typeof chatTopicSchema>;
export type ChatFaq = z.infer<typeof chatFaqSchema>;
export type ChatTexts = z.infer<typeof chatTextsSchema>;
/** What the browser half needs: no content, no words. */
export type ChatShellSettings = Pick<Chat, 'pages' | 'paths' | 'devices' | 'position'>;

/** A switched-off widget with nothing in it — what a site has until somebody saves one. */
export function defaultChat(): Chat {
  return chatSchema.parse({});
}

/** Read a stored row; a missing or malformed one is the switched-off default, never an error. */
export function resolveChat(value: unknown): Chat {
  const parsed = chatSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : defaultChat();
}

/** Whether the widget has anything to show at all — switched on with no content draws nothing. */
export function chatHasContent(chat: Chat): boolean {
  return (
    (chat.showServices && chat.services.length > 0) ||
    (chat.showFaq && chat.faq.length > 0) ||
    (chat.showMessage && chat.blocks.length > 0)
  );
}

/** The questions in their groups, groups in the order they first appear; an ungrouped question sits in a group with no heading. */
export function faqGroups(faq: ChatFaq[]): { group: string; items: ChatFaq[] }[] {
  const out: { group: string; items: ChatFaq[] }[] = [];
  for (const item of faq) {
    const found = out.find((g) => g.group === item.group);
    if (found) found.items.push(item);
    else out.push({ group: item.group, items: [item] });
  }
  return out;
}

/* ── Translation ──────────────────────────────────────────────────────────
   The words are found by the same walker as a page's (lib/translate.ts), over
   a view of the row in which the lists are keyed by each item's id: a path is
   `services.<id>.title`, not `services.3.title`, so reordering the services
   never moves a translation onto the wrong one. The blocks are a block tree
   and keep the walker's own paths. Settings (colours, pages) are never in the
   view, so they cannot be translated by accident. */

type Translatable = {
  texts: ChatTexts;
  topics: Record<string, Pick<ChatTopic, 'title' | 'text'>>;
  services: Record<string, Pick<ChatService, 'title' | 'text' | 'linkLabel'>>;
  faq: Record<string, Pick<ChatFaq, 'group' | 'question' | 'answer' | 'linkLabel'>>;
  blocks: Chat['blocks'];
};

function translatable(chat: Chat): Translatable {
  return {
    texts: chat.texts,
    topics: Object.fromEntries(chat.topics.map((t) => [t.id, { title: t.title, text: t.text }])),
    services: Object.fromEntries(chat.services.map((s) => [s.id, { title: s.title, text: s.text, linkLabel: s.linkLabel }])),
    faq: Object.fromEntries(chat.faq.map((q) => [q.id, { group: q.group, question: q.question, answer: q.answer, linkLabel: q.linkLabel }])),
    blocks: chat.blocks,
  };
}

/**
 * A form's name files its submissions and is what a webhook is chosen by
 * (Enquiries → Webhooks): translated, a Russian message would arrive under
 * another name and miss the webhook. It is never offered.
 */
const UNTRANSLATED = /^blocks\..*\.formName$/;

/** Every word a translator can reach, in the panel's order. */
export function chatStrings(chat: Chat): TranslatableString[] {
  return collectStrings(translatable(chat)).filter((entry) => !UNTRANSLATED.test(entry.path));
}

export const chatTranslationSchema = z.object({
  strings: z.record(z.string().max(300), z.string().max(4000)).default({}),
});

/**
 * The main language's widget with a language's words in it. A path nobody
 * translated keeps the original — the same rule as a half-translated page.
 */
export function translateChat(chat: Chat, translation: unknown): Chat {
  const parsed = chatTranslationSchema.safeParse(translation ?? {});
  if (!parsed.success || Object.keys(parsed.data.strings).length === 0) return chat;
  const strings = Object.fromEntries(Object.entries(parsed.data.strings).filter(([path]) => !UNTRANSLATED.test(path)));
  const words = applyStrings(translatable(chat), strings);
  return {
    ...chat,
    texts: { ...chat.texts, ...words.texts },
    topics: chat.topics.map((t) => ({ ...t, ...words.topics[t.id] })),
    services: chat.services.map((s) => ({ ...s, ...words.services[s.id] })),
    faq: chat.faq.map((q) => ({ ...q, ...words.faq[q.id] })),
    blocks: words.blocks,
  };
}

/** Keep only translations for words the widget still has, written differently from the original. */
export function cleanChatTranslation(chat: Chat, sent: Record<string, string>): Record<string, string> {
  const source = new Map(chatStrings(chat).map((entry) => [entry.path, entry.value]));
  const out: Record<string, string> = {};
  for (const [path, value] of Object.entries(sent)) {
    const original = source.get(path);
    if (original === undefined || typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed !== '' && trimmed !== original) out[path] = trimmed.slice(0, 4000);
  }
  return out;
}

const TEXT_LABELS: Record<keyof ChatTexts, string> = {
  launcher: 'Launcher',
  title: 'Title',
  greeting: 'Greeting',
  services: 'Services heading',
  faq: 'Questions heading',
  messagePrompt: 'Line above the message button',
  messageButton: 'Message button',
  messageTitle: 'Heading over the form',
  askName: 'Conversation · asking the name',
  askEmail: 'Conversation · asking the email',
  askTopic: 'Conversation · asking the topic',
  otherTopic: 'Conversation · another question',
  otherService: 'Conversation · something else',
  notSure: 'Conversation · not sure',
  quote: 'Conversation · request a quote',
  askQuote: 'Conversation · asking about the project',
  askQuestion: 'Conversation · asking the question',
  askOther: 'Conversation · asking what they need',
  sent: 'Conversation · thanks',
};
const ITEM_LABELS: Record<string, string> = {
  title: 'Service',
  text: 'Service text',
  linkLabel: 'Link words',
  group: 'Group',
  question: 'Question',
  answer: 'Answer',
};

/** What a translator is shown beside one of `chatStrings`' paths. */
export function chatLabel(path: string): string {
  const [section, id, field] = path.split('.');
  if (section === 'texts') return TEXT_LABELS[id as keyof ChatTexts] ?? id ?? path;
  if (section === 'topics') return field === 'text' ? 'Topic text' : 'Topic';
  if (section === 'services' || section === 'faq') return ITEM_LABELS[field ?? ''] ?? field ?? path;
  const parts = path.split('.');
  const last = parts.at(-1) ?? path;
  // `…fields.0.options.1` is an answer to choose, not "1".
  return `Message form · ${/^\d+$/.test(last) && parts.at(-2) === 'options' ? 'option' : last}`;
}

/* ── What the panel loads when it is first opened ─────────────────────────
   The services and the questions are not in every page's HTML: a help
   centre of a hundred-odd answers would be sent twice per page (the HTML and
   React's copy of it) to visitors who never open it, and read by search
   engines as hidden text on every page. The page carries the launcher, the
   title and the form; `/api/chat` sends this the first time somebody points
   at or opens the launcher. Words only — what the panel shows, nothing else. */

export type ChatPanelLink = { href: string; label: string } | null;
export type ChatPanelData = {
  services: { id: string; title: string; text: string; link: ChatPanelLink; topic: string }[];
  servicesHeading: string;
  groups: { group: string; items: { id: string; question: string; answer: string; link: ChatPanelLink; topic: string; service: string }[] }[];
  faqHeading: string;
  /** 3.41 — the guided conversation's topics; empty for the help panel. */
  topics: { id: string; title: string; text: string }[];
};

/** The panel's content for one language; `words` are the engine's own, already in that language. */
export function chatPanelData(chat: Chat, words: { services: string; faq: string; learnMore: string }): ChatPanelData {
  const link = (href: string, label: string): ChatPanelLink => (href ? { href, label: label || words.learnMore } : null);
  return {
    services: chat.showServices ? chat.services.map((s) => ({ id: s.id, title: s.title, text: s.text, link: link(s.href, s.linkLabel), topic: s.topic })) : [],
    servicesHeading: chat.texts.services || words.services,
    groups: chat.showFaq
      ? faqGroups(chat.faq).map(({ group, items }) => ({
          group,
          items: items.map((q) => ({ id: q.id, question: q.question, answer: q.answer, link: link(q.href, q.linkLabel), topic: q.topic, service: q.service })),
        }))
      : [],
    faqHeading: chat.texts.faq || words.faq,
    topics: chat.flow === 'guided' ? chat.topics.map((t) => ({ id: t.id, title: t.title, text: t.text })) : [],
  };
}

/** Whether the panel has anything to load besides the form. */
export function chatHasHome(chat: Chat): boolean {
  return (chat.showServices && chat.services.length > 0) || (chat.showFaq && chat.faq.length > 0);
}
