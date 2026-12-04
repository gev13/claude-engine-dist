'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
// Types only from lib/chat.ts (see ChatShell); lib/chatGuide.ts is pure and small.
import type { ChatPanelData } from '@/lib/chat';
import {
  type ChatIntent,
  type GuideForm,
  type GuideQuestion,
  generalQuestions,
  looksLikeEmail,
  rootChoices,
  serviceQuestions,
  topicQuestions,
  topicServices,
} from '@/lib/chatGuide';
import { cn } from '@/lib/utils';
import { useChallenge } from './Captcha';
import { ChatHome, type Content, ItemLink, QuestionItem } from './ChatParts';
import { afterSubmit, hiddenValues, noteFirstTouch } from './formActions';
import { Icon } from './icons';

/* ═══════════════════════════════════════════════════════════════════════════
   The guided conversation (3.41) — the browser half
   ───────────────────────────────────────────────────────────────────────────
   A conversation drawn from a short list of steps: the name and the email,
   then each choice the visitor made. The last step carries the buttons; Back
   takes the last step away. The steps are kept for the browser tab
   (sessionStorage), so following a service's link to its page and opening
   the chat there carries on where it was. Nothing is sent anywhere until the
   visitor sends their message (lib/chatGuide.ts).
   ═══════════════════════════════════════════════════════════════════════════ */

export type GuideWords = {
  askName: string;
  askEmail: string;
  badEmail: string;
  askTopic: string;
  servicesIn: string;
  otherTopic: string;
  otherService: string;
  notSure: string;
  quote: string;
  openPage: string;
  serviceFaq: string;
  pickQuestion: string;
  ownQuestion: string;
  askQuote: string;
  askQuestion: string;
  askOther: string;
  typeName: string;
  typeEmail: string;
  typeMessage: string;
  send: string;
  sending: string;
  sendFailed: string;
  required: string;
  captchaRequired: string;
  sent: string;
  again: string;
  startOver: string;
  back: string;
  you: string;
};

export type GuideProps = { form: GuideForm | null; greeting: string | null; words: GuideWords };

/** What the visitor's own bubble said, for a step that has no title of its own. */
type Said = 'otherTopic' | 'otherService' | 'notSure' | 'quote' | 'ownQuestion';

export type GuideStep =
  | { k: 'topic'; id: string }
  | { k: 'service'; id: string }
  | { k: 'general' }
  | { k: 'unsure'; topic: string }
  | { k: 'write'; intent: ChatIntent; topic?: string; service?: string; said: Said | null }
  | { k: 'sent'; text: string };

type Saved = { name: string; email: string; steps: GuideStep[] };

const STORE = 'he-chat-guide';
const EMPTY: ChatPanelData = { services: [], servicesHeading: '', groups: [], faqHeading: '', topics: [] };

/**
 * `{name}` and the others filled in. An empty value takes the comma or space
 * before it along, so "Thanks, {name} — …" without a name reads "Thanks — …".
 */
export function fillWords(text: string, values: Record<string, string>): string {
  return text.replace(/([,\s]*)\{([a-z]+)\}/gi, (whole, before: string, name: string) => {
    const value = values[name];
    if (value === undefined) return whole;
    return value === '' ? '' : `${before}${value}`;
  });
}

function readSaved(): Saved {
  const empty: Saved = { name: '', email: '', steps: [] };
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(STORE) ?? 'null') as Partial<Saved> | null;
    if (!raw || typeof raw !== 'object') return empty;
    return {
      name: typeof raw.name === 'string' ? raw.name.slice(0, 120) : '',
      email: typeof raw.email === 'string' ? raw.email.slice(0, 254) : '',
      steps: Array.isArray(raw.steps) ? raw.steps.filter((s): s is GuideStep => Boolean(s && typeof s === 'object' && 'k' in s)).slice(0, 20) : [],
    };
  } catch {
    return empty;
  }
}

/**
 * The steps that still make sense with the content as it is now: a step
 * naming a topic or a service the site no longer has ends the list there.
 */
export function liveSteps(steps: GuideStep[], data: ChatPanelData): GuideStep[] {
  const out: GuideStep[] = [];
  for (const step of steps) {
    if (step.k === 'topic' && !data.topics.some((t) => t.id === step.id)) break;
    if (step.k === 'unsure' && !data.topics.some((t) => t.id === step.topic)) break;
    if (step.k === 'service' && !data.services.some((s) => s.id === step.id)) break;
    out.push(step);
  }
  return out;
}

/** The questions picked out, still in their groups, for the list the help panel draws. */
function inGroups(data: ChatPanelData, questions: GuideQuestion[]): ChatPanelData {
  const keep = new Set(questions.map((q) => q.id));
  return {
    ...data,
    services: [],
    groups: data.groups.map((g) => ({ group: g.group, items: g.items.filter((q) => keep.has(q.id)) })).filter((g) => g.items.length > 0),
  };
}

function Bot({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('he-chat__msg is-bot', className)}>{children}</div>;
}

function Me({ children, who }: { children: React.ReactNode; who: string }) {
  return (
    <div className="he-chat__msg is-me">
      <span className="sr-only">{`${who}: `}</span>
      {children}
    </div>
  );
}

type Choice = { key: string; label: string; back?: boolean; run: () => void };

export function ChatGuide({
  guide,
  content,
  contentUrl,
  onRetry,
  words: panelWords,
  message,
  open,
}: {
  guide: GuideProps;
  content: Content;
  contentUrl: string | null;
  onRetry: () => void;
  words: { loading: string; failed: string; retry: string; search: string; noMatch: string };
  message: React.ReactNode | null;
  open: boolean;
}) {
  const { form, greeting, words } = guide;
  const path = usePathname() ?? '/';
  const [saved, setSaved] = useState<Saved>({ name: '', email: '', steps: [] });
  const [restored, setRestored] = useState(false);
  const [draft, setDraft] = useState('');
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const [moved, setMoved] = useState(false);
  const challenge = useChallenge('form', form?.captcha ?? 'off');
  const log = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const choicesBox = useRef<HTMLDivElement>(null);

  // Read once in the browser: the server draws the start of the conversation.
  useEffect(() => {
    setSaved(readSaved());
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      window.sessionStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      /* Private browsing: the conversation simply starts again next page. */
    }
  }, [saved, restored]);

  // The landing page is the visit's first page, so it is noted when the form has hidden fields (as the form block does).
  const hasHidden = (form?.hidden.length ?? 0) > 0;
  useEffect(() => {
    if (hasHidden) noteFirstTouch();
  }, [hasHidden]);

  const data = content.state === 'ready' ? content.data : contentUrl ? null : EMPTY;
  const canWrite = Boolean(form || message);
  const askName = Boolean(form?.name);
  const askEmail = Boolean(form?.email);
  const named = !askName || saved.name !== '';
  const reached = named && (!askEmail || saved.email !== '');

  const steps = useMemo(() => {
    if (!data) return saved.steps;
    const live = liveSteps(saved.steps, data);
    // Nothing to choose from and nothing general to read: straight to the message.
    if (live.length === 0 && reached && rootChoices(data).length === 0 && generalQuestions(data).length === 0 && canWrite) {
      return [{ k: 'write', intent: 'question', said: null } as GuideStep];
    }
    return live;
  }, [data, saved.steps, reached, canWrite]);

  const last = steps.at(-1);
  const mode: 'name' | 'email' | 'message' | null = !named
    ? 'name'
    : !reached
      ? 'email'
      : last?.k === 'write' && form?.complete
        ? 'message'
        : null;

  const push = (step: GuideStep) => {
    setMoved(true);
    setProblem('');
    setSaved((s) => ({ ...s, steps: [...liveStepsOrAll(s.steps), step] }));
  };
  const liveStepsOrAll = (list: GuideStep[]) => (data ? liveSteps(list, data) : list);
  const pop = () => {
    setMoved(true);
    setProblem('');
    setSaved((s) => ({ ...s, steps: liveStepsOrAll(s.steps).slice(0, -1) }));
  };

  // A new step: its start is scrolled to the top of the panel, and focus goes to what can be done next.
  useLayoutEffect(() => {
    if (!open) return;
    const body = log.current?.closest('.he-chat__body');
    const start = latest.current;
    if (body && start) {
      const offset = start.getBoundingClientRect().top - body.getBoundingClientRect().top - 12;
      if (offset > 0 || steps.length > 0) body.scrollTop += offset;
    }
    if (!moved) return;
    // Without scrolling: the buttons sit under the reply, and focusing them would scroll its start (a service's name and link) away.
    if (mode) input.current?.focus({ preventScroll: true });
    else choicesBox.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [steps.length, mode, open, moved]);

  function answer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = draft.trim();
    setMoved(true);
    if (mode === 'name') {
      if (!value) return setProblem(words.required);
      setSaved((s) => ({ ...s, name: value.slice(0, 120) }));
      setDraft('');
      setProblem('');
      return;
    }
    if (mode === 'email') {
      if (!looksLikeEmail(value)) return setProblem(words.badEmail);
      setSaved((s) => ({ ...s, email: value.slice(0, 254) }));
      setDraft('');
      setProblem('');
      return;
    }
    if (mode === 'message') void send(value);
  }

  async function send(text: string) {
    if (!form?.message || last?.k !== 'write') return;
    if (!text) return setProblem(words.required);
    if (form.consent?.required && !consent) return setProblem(words.required);
    const token = await challenge.token();
    if (token === false) return setProblem(words.captchaRequired);
    setSending(true);
    setProblem('');
    const answers: Record<string, string | boolean> = { [form.message]: text };
    if (form.name) answers[form.name] = saved.name;
    if (form.email) answers[form.email] = saved.email;
    if (form.consent) answers[form.consent.id] = consent;
    try {
      const res = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          formId: form.formId,
          source: path,
          answers,
          website: '',
          hidden: hiddenValues(form.hidden),
          chat: { intent: last.intent, ...(last.topic ? { topic: last.topic } : {}), ...(last.service ? { service: last.service } : {}) },
          ...(token ? { captcha: token } : {}),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? words.sendFailed);
      }
      setDraft('');
      setConsent(false);
      push({ k: 'sent', text: text.slice(0, 2000) });
      afterSubmit(form.after, form.formName);
    } catch (caught) {
      challenge.reset();
      setProblem(caught instanceof Error && caught.message ? caught.message : words.sendFailed);
    } finally {
      setSending(false);
    }
  }

  const back: Choice = { key: 'back', label: words.back, back: true, run: pop };
  const filled = { name: saved.name, email: saved.email };

  /* ── Each step: what the visitor said, what the conversation answers, and (the last step only) the buttons ── */
  function stepView(step: GuideStep, d: ChatPanelData): { said: string | null; reply: React.ReactNode; choices: Choice[] } {
    const ask = (said: Said, intent: ChatIntent, about: { topic?: string; service?: string } = {}) => () => push({ k: 'write', intent, said, ...about });
    switch (step.k) {
      case 'topic': {
        const topic = d.topics.find((t) => t.id === step.id)!;
        const services = topicServices(d, topic.id);
        const unsure = topicQuestions(d, topic.id).length > 0;
        return {
          said: topic.title,
          reply: <Bot>{topic.text || fillWords(words.servicesIn, { topic: topic.title })}</Bot>,
          choices: [
            ...services.map((s) => ({ key: s.id, label: s.title, run: () => push({ k: 'service', id: s.id }) })),
            ...(canWrite ? [{ key: 'other', label: words.otherService, run: ask('otherService', 'other', { topic: topic.id }) }] : []),
            ...(unsure
              ? [{ key: 'unsure', label: words.notSure, run: () => push({ k: 'unsure', topic: topic.id }) }]
              : canWrite
                ? [{ key: 'unsure', label: words.notSure, run: ask('notSure', 'question', { topic: topic.id }) }]
                : []),
            back,
          ],
        };
      }
      case 'service': {
        const service = d.services.find((s) => s.id === step.id)!;
        const questions = serviceQuestions(d, service.id);
        return {
          said: service.title,
          reply: (
            <Bot className="is-card">
              <p className="he-chat__card-title">{service.title}</p>
              {service.text && <p className="he-chat__card-text">{service.text}</p>}
              <ItemLink link={service.link ? { href: service.link.href, label: service.link.label || words.openPage } : null} />
              {questions.length > 0 && (
                <div className="he-chat__card-faq">
                  <p className="he-chat__heading">{words.serviceFaq}</p>
                  {questions.map((q) => (
                    <QuestionItem key={q.id} item={q} />
                  ))}
                </div>
              )}
            </Bot>
          ),
          choices: [...(canWrite ? [{ key: 'quote', label: words.quote, run: ask('quote', 'quote', { service: service.id }) }] : []), back],
        };
      }
      case 'general':
      case 'unsure': {
        const questions = step.k === 'general' ? generalQuestions(d) : topicQuestions(d, step.topic);
        return {
          said: step.k === 'general' ? words.otherTopic : words.notSure,
          reply: (
            <Bot className="is-card">
              <p className="he-chat__card-text">{words.pickQuestion}</p>
              <ChatHome data={{ ...inGroups(d, questions), faqHeading: '' }} words={panelWords} />
            </Bot>
          ),
          choices: [
            ...(canWrite ? [{ key: 'own', label: words.ownQuestion, run: ask('ownQuestion', 'question', step.k === 'unsure' ? { topic: step.topic } : {}) }] : []),
            back,
          ],
        };
      }
      case 'write':
        return {
          said: step.said ? words[step.said] : null,
          reply: (
            <>
              <Bot>{step.intent === 'quote' ? words.askQuote : step.intent === 'other' ? words.askOther : words.askQuestion}</Bot>
              {/* A form that asks more than the conversation can: the form itself, as the help panel shows it. */}
              {!form?.complete && message && <div className="he-chat__form he-nested">{message}</div>}
            </>
          ),
          choices: steps.length > 1 || step.said ? [back] : [],
        };
      case 'sent':
        return {
          said: step.text,
          reply: <Bot>{fillWords(words.sent, filled)}</Bot>,
          choices: [
            { key: 'again', label: words.again, run: () => (setMoved(true), setSaved((s) => ({ ...s, steps: [] }))) },
            { key: 'over', label: words.startOver, back: true, run: () => (setMoved(true), setDraft(''), setSaved({ name: '', email: '', steps: [] })) },
          ],
        };
    }
  }

  const rootView = (d: ChatPanelData): Choice[] => {
    const general = generalQuestions(d).length > 0;
    return [
      ...rootChoices(d).map((c) => ({ key: c.id, label: c.title, run: () => push(c.kind === 'topic' ? { k: 'topic', id: c.id } : { k: 'service', id: c.id }) })),
      ...(general
        ? [{ key: 'general', label: words.otherTopic, run: () => push({ k: 'general' }) }]
        : canWrite
          ? [{ key: 'general', label: words.otherTopic, run: () => push({ k: 'write', intent: 'question', said: 'otherTopic' }) }]
          : []),
    ];
  };

  const views = data && reached ? steps.map((step) => stepView(step, data)) : [];
  const choices: Choice[] = !reached || !data ? [] : steps.length === 0 ? rootView(data) : (views.at(-1)?.choices ?? []);
  const auto = steps.length === 1 && steps[0]?.k === 'write' && !steps[0].said;
  const rootAsk = reached && data && !auto && rootView(data).length > 0;

  return (
    <div className="he-chat__view is-guide">
      <div ref={log} className="he-chat__log" role="log" aria-live="polite" aria-relevant="additions">
        {greeting && <Bot>{greeting}</Bot>}
        {askName && <Bot>{words.askName}</Bot>}
        {askName && saved.name && <Me who={words.you}>{saved.name}</Me>}
        {askEmail && named && <Bot>{fillWords(words.askEmail, filled)}</Bot>}
        {askEmail && saved.email && <Me who={words.you}>{saved.email}</Me>}
        {rootAsk && (
          <div ref={steps.length === 0 ? latest : undefined}>
            <Bot>{words.askTopic}</Bot>
          </div>
        )}
        {views.map((view, i) => (
          <div key={i} ref={i === views.length - 1 ? latest : undefined} className="he-chat__exchange">
            {view.said && <Me who={words.you}>{view.said}</Me>}
            {view.reply}
          </div>
        ))}
        {reached && !data && (
          <div className="he-chat__status" role={content.state === 'failed' ? 'alert' : 'status'}>
            {content.state === 'failed' ? (
              <>
                <p>{panelWords.failed}</p>
                <button type="button" className="he-chat__retry" onClick={onRetry}>
                  {panelWords.retry}
                </button>
              </>
            ) : (
              <p>{panelWords.loading}</p>
            )}
          </div>
        )}
      </div>

      {choices.length > 0 && !mode && (
        <div ref={choicesBox} className="he-chat__choices">
          {choices.map((choice) => (
            <button key={choice.key} type="button" className={cn('he-chat__choice', choice.back && 'is-back')} onClick={choice.run}>
              {choice.back && choice.key === 'back' && <Icon.Chevron dir="left" size={14} />}
              <span>{choice.label}</span>
            </button>
          ))}
        </div>
      )}

      {mode && (
        <form className={cn('he-chat__composer', mode === 'message' && 'is-message')} onSubmit={answer} noValidate>
          {mode === 'message' && form?.consent && (
            <label className="he-chat__consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{form.consent.label}</span>
            </label>
          )}
          {mode === 'message' && challenge.field}
          {problem && (
            <p className="he-chat__problem" role="alert">
              {problem}
            </p>
          )}
          <div className="he-chat__compose-row">
            {mode === 'message' ? (
              <textarea
                ref={input}
                className="he-chat__input"
                rows={3}
                maxLength={4000}
                placeholder={words.typeMessage}
                aria-label={words.typeMessage}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                // Ctrl or ⌘ + Enter sends; Enter alone is a new line.
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
              />
            ) : (
              <input
                ref={input}
                className="he-chat__input"
                type={mode === 'email' ? 'email' : 'text'}
                autoComplete={mode === 'email' ? 'email' : 'name'}
                maxLength={mode === 'email' ? 254 : 120}
                placeholder={mode === 'email' ? words.typeEmail : words.typeName}
                aria-label={mode === 'email' ? words.typeEmail : words.typeName}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            )}
            <button type="submit" className="he-chat__send" disabled={sending} aria-label={sending ? words.sending : words.send}>
              <Icon.ArrowRight size={18} />
            </button>
          </div>
          {mode === 'message' && steps.length > 0 && (last?.k === 'write' && (steps.length > 1 || last.said)) && (
            <button type="button" className="he-chat__choice is-back is-small" onClick={pop}>
              <Icon.Chevron dir="left" size={14} />
              <span>{words.back}</span>
            </button>
          )}
        </form>
      )}
    </div>
  );
}
