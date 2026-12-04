import type { ChatPanelData } from './chat';
import type { FormField, FormHidden } from './forms';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat's guided conversation (3.41)
   ───────────────────────────────────────────────────────────────────────────
   The visitor is asked their name and email, then picks a topic ("Studio
   services"), a service in it, and sees that service's text, its page and
   its questions, with a quote to ask for. Whatever they write at the end is
   sent through the widget's own message form — the same fields, checks,
   emails and webhooks as the help panel's form — with the route they took
   added to the submission (`chatIntent`, `chatTopic`, `chatService`).

   Nothing here runs a model or talks to a person: every line is the
   administrator's, and nothing leaves the browser until the visitor sends
   their message.

   This file is pure — no React, no database — so the browser and the server
   use the same rules for what belongs where.
   ═══════════════════════════════════════════════════════════════════════════ */

type Service = ChatPanelData['services'][number];
export type GuideQuestion = ChatPanelData['groups'][number]['items'][number];

/** Every question, in the panel's order. */
export function allQuestions(data: ChatPanelData): GuideQuestion[] {
  return data.groups.flatMap((g) => g.items);
}

function topicIds(data: ChatPanelData): Set<string> {
  return new Set(data.topics.map((t) => t.id));
}

/** A service's topic, when that topic still exists. */
function topicOf(data: ChatPanelData, service: Service): string {
  return service.topic && topicIds(data).has(service.topic) ? service.topic : '';
}

/** The services listed under a topic. */
export function topicServices(data: ChatPanelData, topic: string): Service[] {
  return data.services.filter((s) => topicOf(data, s) === topic);
}

/**
 * What the conversation offers first, after the name and email: the topics
 * that hold something, then any service that is in no topic — so a site with
 * no topics at all simply lists its services.
 */
export function rootChoices(data: ChatPanelData): ({ kind: 'topic'; id: string; title: string } | { kind: 'service'; id: string; title: string })[] {
  const topics = data.topics
    .filter((t) => topicServices(data, t.id).length > 0 || topicQuestions(data, t.id).length > 0)
    .map((t) => ({ kind: 'topic' as const, id: t.id, title: t.title }));
  const loose = topicServices(data, '').map((s) => ({ kind: 'service' as const, id: s.id, title: s.title }));
  return [...topics, ...loose];
}

/** A question shown with a service that still exists. */
function serviceOf(data: ChatPanelData, question: GuideQuestion): Service | null {
  return (question.service && data.services.find((s) => s.id === question.service)) || null;
}

/** A service's own questions. */
export function serviceQuestions(data: ChatPanelData, service: string): GuideQuestion[] {
  return allQuestions(data).filter((q) => serviceOf(data, q)?.id === service);
}

/**
 * "Not sure?" in a topic: the topic's own questions, or — when it has none —
 * every question of its services.
 */
export function topicQuestions(data: ChatPanelData, topic: string): GuideQuestion[] {
  if (!topicIds(data).has(topic)) return [];
  const own = allQuestions(data).filter((q) => !serviceOf(data, q) && q.topic === topic);
  if (own.length > 0) return own;
  const services = new Set(topicServices(data, topic).map((s) => s.id));
  return allQuestions(data).filter((q) => services.has(serviceOf(data, q)?.id ?? ''));
}

/** "Another question": the questions tied to no topic and no service — or every question, when none is tied to anything. */
export function generalQuestions(data: ChatPanelData): GuideQuestion[] {
  const topics = topicIds(data);
  const all = allQuestions(data);
  const loose = all.filter((q) => !serviceOf(data, q) && !(q.topic && topics.has(q.topic)));
  return loose.length > 0 ? loose : all;
}

/* ── The message form, as the conversation fills it ──────────────────────── */

export type GuideForm = {
  formId: string;
  formName: string;
  /** The questions the conversation fills: the name (asked first), the email (asked second), the message (written last). */
  name: string | null;
  email: string | null;
  message: string | null;
  /** A tick box shown above the message, when the form has one. */
  consent: { id: string; label: string; required: boolean } | null;
  hidden: FormHidden[];
  captcha: 'inherit' | 'on' | 'off';
  after: { redirect: string; track: boolean; event: string; adsConversion: string; yandexGoal: string; linkedinConversion: string };
  /**
   * Every question the form requires is one of the above. When it is not —
   * the form also requires a company, a choice, a file — the conversation
   * ends on the form itself instead of a message box, so nothing required is
   * skipped.
   */
  complete: boolean;
};

type FormLike = {
  formName: string;
  fields: FormField[];
  hidden: FormHidden[];
  captcha: 'inherit' | 'on' | 'off';
  after: GuideForm['after'];
};

/** Which of a form's questions the conversation asks. A question shown only on a condition is never one of them. */
export function guideForm(form: FormLike, formId: string): GuideForm {
  const plain = form.fields.filter((f) => !f.showIf && f.type !== 'step');
  const name = plain.find((f) => f.type === 'text' && f.id === 'name') ?? plain.find((f) => f.type === 'text') ?? null;
  const email = plain.find((f) => f.type === 'email') ?? null;
  const message = plain.find((f) => f.type === 'textarea') ?? null;
  const consent = plain.find((f) => f.type === 'consent') ?? null;
  const covered = new Set([name, email, message, consent].filter(Boolean).map((f) => f!.id));
  const complete = message !== null && form.fields.every((f) => f.type === 'step' || !f.required || covered.has(f.id));
  return {
    formId,
    formName: form.formName,
    name: name?.id ?? null,
    email: email?.id ?? null,
    message: message?.id ?? null,
    consent: consent ? { id: consent.id, label: consent.label, required: consent.required } : null,
    hidden: form.hidden,
    captcha: form.captcha,
    after: form.after,
    complete,
  };
}

/** Good enough to catch a slip of the keyboard; the form's own check runs again on the server. */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/* ── The route the visitor took, on the submission ───────────────────────── */

export const CHAT_INTENTS = ['quote', 'question', 'other'] as const;
export type ChatIntent = (typeof CHAT_INTENTS)[number];

/**
 * What a guided message adds to its submission, beside the form's own hidden
 * fields: why they wrote, and the topic and service they were looking at, by
 * name in the site's main language — so a webhook receives the same words
 * whatever language the visitor read. An id that is not the widget's is
 * dropped, so a script cannot write anything else here.
 */
export function routeMeta(
  chat: { topics: { id: string; title: string }[]; services: { id: string; title: string; topic: string }[] },
  sent: { intent: ChatIntent; topic?: string; service?: string },
): Record<string, string> {
  const out: Record<string, string> = { chatIntent: sent.intent };
  const service = sent.service ? chat.services.find((s) => s.id === sent.service) : undefined;
  const topicId = service?.topic || sent.topic;
  const topic = topicId ? chat.topics.find((t) => t.id === topicId) : undefined;
  if (topic) out.chatTopic = topic.title;
  if (service) out.chatService = service.title;
  return out;
}
