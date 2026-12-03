'use client';

import { nanoid } from 'nanoid';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { BlockBuilder } from '@/components/admin/BlockBuilder';
import { PageHeader } from '@/components/admin/PageHeader';
import { AdminButton, Alert, Field, Input, Panel, Select, Spinner, Textarea } from '@/components/admin/ui';
import { useToast } from '@/components/admin/useToast';
import { api, fetcher } from '@/lib/admin/client';
import type { AnyBlock } from '@/lib/blocks';
import {
  CHAT_ICONS,
  CHAT_ICON_LABELS,
  CHAT_POSITIONS,
  CHAT_POSITION_LABELS,
  CHAT_SCHEMES,
  CHAT_SCHEME_LABELS,
  type Chat,
  type ChatFaq,
  type ChatService,
  type ChatTexts,
} from '@/lib/chat';
import { MESSAGES } from '@/lib/messages';
import { errorMessage, useUnsavedWarning } from '../_shared';

/* ═══════════════════════════════════════════════════════════════════════════
   Live chat (3.40)
   ───────────────────────────────────────────────────────────────────────────
   One screen for the whole widget: whether it shows and where, how it looks,
   its words, its services, its questions and its message form. The words are
   the main language's; every other language is translated in Site
   translations, where the widget has its own section.
   ═══════════════════════════════════════════════════════════════════════════ */

type Response = { chat: Chat };

/**
 * 3.40 — the screen on a site that has not been given the live chat
 * (Settings → Features). Nothing is drawn on the site and the menu leaves the
 * entry out; an administrator can switch it on from here.
 */
export function ChatSwitchedOff({ canSwitch }: { canSwitch: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function switchOn() {
    setBusy(true);
    setProblem(null);
    try {
      await api('/api/admin/settings', { method: 'PATCH', json: { values: { 'features.liveChat': true } } });
      router.refresh();
    } catch (caught) {
      setProblem(errorMessage(caught, 'The live chat could not be switched on.'));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Live chat" description="A button in a corner of the site that opens a small help panel: your services, answers to common questions, and a form to send you a message." />
      {problem && <Alert>{problem}</Alert>}
      <Panel title="Not used on this site">
        <div className="flex flex-col items-start gap-4">
          <p className="m-0 text-[14px] text-ash">
            The live chat is switched off for this site in Settings → Features, so the site shows nothing for it and its screen is left out of the menu.
          </p>
          {canSwitch ? (
            <div className="flex flex-wrap items-center gap-3">
              <AdminButton type="button" onClick={switchOn} disabled={busy}>
                {busy ? 'Switching on…' : 'Use the live chat on this site'}
              </AdminButton>
              <Link href="/admin/settings" className="text-[14px] text-ash underline">
                Settings
              </Link>
            </div>
          ) : (
            <p className="m-0 text-[13px] text-smoke">An administrator can switch it on in Settings → Features.</p>
          )}
          <p className="m-0 text-[13px] text-smoke">Switching it on does not show it to visitors yet: that is the first box on this screen once it opens.</p>
        </div>
      </Panel>
    </>
  );
}

/** The words a text box falls back to when left empty — shown as its placeholder, never stored. */
const TEXT_FIELDS: { key: keyof ChatTexts; label: string; fallback: keyof typeof MESSAGES | null; long?: boolean }[] = [
  { key: 'launcher', label: 'Launcher', fallback: 'chat.open' },
  { key: 'title', label: 'Title', fallback: 'chat.title' },
  { key: 'greeting', label: 'Greeting under the title', fallback: null, long: true },
  { key: 'services', label: 'Services heading', fallback: 'chat.services' },
  { key: 'faq', label: 'Questions heading', fallback: 'chat.faq' },
  { key: 'messagePrompt', label: 'Line above the message button', fallback: 'chat.messagePrompt' },
  { key: 'messageButton', label: 'Message button', fallback: 'chat.messageButton' },
  { key: 'messageTitle', label: 'Heading over the form', fallback: 'chat.messageTitle' },
];

/** A plain message form, built from the form block like any other: change it, or replace it with a saved one. */
function starterForm(): AnyBlock {
  return {
    id: nanoid(10),
    type: 'form',
    props: {
      formName: 'Live chat',
      layout: 'plain',
      fields: [
        { id: 'name', type: 'text', label: 'Name', required: true, options: [], width: 'full' },
        { id: 'email', type: 'email', label: 'Email', required: true, options: [], width: 'full' },
        { id: 'message', type: 'textarea', label: 'Message', required: true, options: [], width: 'full' },
      ],
    },
  } as unknown as AnyBlock;
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-[14px] text-ash">
      <input type="checkbox" className="h-4 w-4 accent-flare" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

/** Up, down and remove for one row of a list. */
function RowTools({ index, count, onMove, onRemove, name }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; name: string }) {
  return (
    <div className="flex shrink-0 gap-1">
      <AdminButton variant="ghost" type="button" aria-label={`Move “${name}” up`} disabled={index === 0} onClick={() => onMove(index - 1)}>
        ↑
      </AdminButton>
      <AdminButton variant="ghost" type="button" aria-label={`Move “${name}” down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}>
        ↓
      </AdminButton>
      <AdminButton variant="ghost" type="button" className="text-flare-soft" onClick={onRemove}>
        Remove
      </AdminButton>
    </div>
  );
}

function ColourField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label} hint={hint}>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`${label}: pick`}
          className="h-10 w-12 shrink-0 cursor-pointer border-2 border-hairline bg-transparent"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
        />
        <Input value={value} placeholder="the theme’s" spellCheck={false} maxLength={60} onChange={(e) => onChange(e.target.value.trim())} />
      </div>
    </Field>
  );
}

export function ChatScreen({ canWrite }: { canWrite: boolean }) {
  const { toast } = useToast();
  const { data, isLoading, mutate } = useSWR<Response>('/api/admin/chat', fetcher);
  const [chat, setChat] = useState<Chat | null>(null);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (!data) return;
    setChat(data.chat);
    setSaved(JSON.stringify(data.chat));
  }, [data]);

  const dirty = chat !== null && JSON.stringify(chat) !== saved;
  useUnsavedWarning(dirty);

  if (isLoading && !chat) return <Spinner />;
  if (!chat) return <Alert>The live chat settings could not be loaded.</Alert>;

  const update = (patch: Partial<Chat>) => setChat((current) => (current ? { ...current, ...patch } : current));
  const setText = (key: keyof ChatTexts, value: string) => update({ texts: { ...chat.texts, [key]: value } });
  const setService = (i: number, patch: Partial<ChatService>) => update({ services: chat.services.map((s, n) => (n === i ? { ...s, ...patch } : s)) });
  const setFaq = (i: number, patch: Partial<ChatFaq>) => update({ faq: chat.faq.map((q, n) => (n === i ? { ...q, ...patch } : q)) });
  const groups = [...new Set(chat.faq.map((q) => q.group).filter(Boolean))];

  async function save() {
    if (!chat) return;
    setBusy(true);
    setProblem('');
    try {
      const result = await api<Response>('/api/admin/chat', { method: 'PUT', json: { chat } });
      setChat(result.chat);
      setSaved(JSON.stringify(result.chat));
      await mutate(result, { revalidate: false });
      toast('Live chat saved. Every page has been revalidated.', 'success');
    } catch (caught) {
      const message = errorMessage(caught, 'The live chat could not be saved.');
      setProblem(message);
      toast(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Live chat"
        description="A button in a corner of the site that opens a small help panel: your services, answers to common questions, and a form to send you a message. It shows only what you write here — nobody has to be online."
        actions={
          canWrite ? (
            <AdminButton type="button" onClick={save} disabled={!dirty || busy}>
              {busy ? 'Saving…' : dirty ? 'Save live chat' : 'Saved'}
            </AdminButton>
          ) : null
        }
      />
      {problem && <Alert>{problem}</Alert>}

      <fieldset disabled={!canWrite} className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0">
        <Panel title="On the site">
          <div className="flex flex-col gap-4">
            <Check checked={chat.enabled} onChange={(enabled) => update({ enabled })}>
              Show the live chat on the site
            </Check>
            <p className="m-0 text-[13px] text-smoke">
              While it is off, the site loads nothing for it. It shows only once it has a service, a question or a message form. A link to <code>#chat</code> anywhere on the site opens it; <code>#chat-message</code> opens it on the form.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Pages">
                <Select value={chat.pages} onChange={(e) => update({ pages: e.target.value as Chat['pages'] })}>
                  <option value="all">Every page</option>
                  <option value="only">Only these pages</option>
                  <option value="except">Every page except these</option>
                </Select>
              </Field>
              <Field label="Devices">
                <Select value={chat.devices} onChange={(e) => update({ devices: e.target.value as Chat['devices'] })}>
                  <option value="all">Every screen</option>
                  <option value="desktop">Wider than a phone</option>
                  <option value="mobile">Phones only</option>
                </Select>
              </Field>
            </div>
            {chat.pages !== 'all' && (
              <Field label="Pages, one per line" hint="/pricing is one page; /blog/* is the blog and everything in it">
                <Textarea
                  rows={4}
                  spellCheck={false}
                  value={chat.paths.join('\n')}
                  onChange={(e) => update({ paths: e.target.value.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 30) })}
                />
              </Field>
            )}
          </div>
        </Panel>

        <Panel title="Look">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Corner">
              <Select value={chat.position} onChange={(e) => update({ position: e.target.value as Chat['position'] })}>
                {CHAT_POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {CHAT_POSITION_LABELS[p]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="From the side" hint="pixels">
              <Input type="number" min={0} max={120} value={chat.offsetX} onChange={(e) => update({ offsetX: Math.min(120, Math.max(0, Math.round(Number(e.target.value) || 0))) })} />
            </Field>
            <Field label="From the bottom" hint="pixels">
              <Input type="number" min={0} max={200} value={chat.offsetY} onChange={(e) => update({ offsetY: Math.min(200, Math.max(0, Math.round(Number(e.target.value) || 0))) })} />
            </Field>
            <Field label="Colours" hint="from Appearance">
              <Select value={chat.scheme} onChange={(e) => update({ scheme: e.target.value as Chat['scheme'] })}>
                {CHAT_SCHEMES.map((s) => (
                  <option key={s} value={s}>
                    {CHAT_SCHEME_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Launcher icon">
              <Select value={chat.icon} onChange={(e) => update({ icon: e.target.value as Chat['icon'] })}>
                {CHAT_ICONS.map((i) => (
                  <option key={i} value={i}>
                    {CHAT_ICON_LABELS[i]}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-end pb-3">
              <Check checked={chat.showLabel} onChange={(showLabel) => update({ showLabel })}>
                Words beside the icon (not on phones)
              </Check>
            </div>
            <ColourField label="Accent" hint="launcher and panel top" value={chat.accent} onChange={(accent) => update({ accent })} />
            <ColourField label="Text on the accent" hint="" value={chat.accentText} onChange={(accentText) => update({ accentText })} />
            <div />
            <ColourField label="Panel background" hint="" value={chat.background} onChange={(background) => update({ background })} />
            <ColourField label="Panel text" hint="" value={chat.text} onChange={(text) => update({ text })} />
          </div>
          <p className="m-0 mt-3 text-[12px] text-smoke">Leave a colour empty to use the site’s own. Any CSS colour works: #1a1a1a, rgb(…), a name.</p>
        </Panel>

        <Panel title="Words">
          <p className="m-0 mb-4 text-[13px] text-smoke">
            In the site’s main language. Empty boxes use the words shown greyed out, which you can also change for every page in Site translations. Other languages: Site translations → Live chat.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {TEXT_FIELDS.map((field) =>
              field.long ? (
                <Field key={field.key} label={field.label} className="sm:col-span-2">
                  <Textarea rows={2} maxLength={400} value={chat.texts[field.key]} onChange={(e) => setText(field.key, e.target.value)} />
                </Field>
              ) : (
                <Field key={field.key} label={field.label}>
                  <Input value={chat.texts[field.key]} maxLength={160} placeholder={field.fallback ? MESSAGES[field.fallback] : ''} onChange={(e) => setText(field.key, e.target.value)} />
                </Field>
              ),
            )}
          </div>
        </Panel>

        <Panel
          title={`Services (${chat.services.length})`}
          actions={
            <AdminButton
              variant="secondary"
              type="button"
              disabled={chat.services.length >= 40}
              onClick={() => update({ services: [...chat.services, { id: nanoid(10), title: 'New service', text: '', href: '', linkLabel: '' }] })}
            >
              Add service
            </AdminButton>
          }
        >
          <div className="flex flex-col gap-3">
            <Check checked={chat.showServices} onChange={(showServices) => update({ showServices })}>
              Show the services
            </Check>
            {chat.services.length === 0 && <p className="m-0 text-[13px] text-smoke">No services yet.</p>}
            {chat.services.map((service, i) => (
              <div key={service.id} className="border-2 border-hairline p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-smoke">Service {i + 1}</span>
                  <RowTools
                    index={i}
                    count={chat.services.length}
                    name={service.title}
                    onMove={(to) => update({ services: move(chat.services, i, to) })}
                    onRemove={() => update({ services: chat.services.filter((_, n) => n !== i) })}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Name">
                    <Input value={service.title} maxLength={120} onChange={(e) => setService(i, { title: e.target.value })} />
                  </Field>
                  <Field label="Link" hint="a page like /branding, or https://…; empty for none">
                    <Input value={service.href} maxLength={500} spellCheck={false} onChange={(e) => setService(i, { href: e.target.value.trim() })} />
                  </Field>
                  <Field label="Short text" className="sm:col-span-2">
                    <Textarea rows={2} maxLength={600} value={service.text} onChange={(e) => setService(i, { text: e.target.value })} />
                  </Field>
                  <Field label="Link words">
                    <Input value={service.linkLabel} maxLength={60} placeholder={MESSAGES['chat.learnMore']} onChange={(e) => setService(i, { linkLabel: e.target.value })} />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title={`Questions and answers (${chat.faq.length})`}
          actions={
            <AdminButton
              variant="secondary"
              type="button"
              disabled={chat.faq.length >= 150}
              onClick={() => update({ faq: [...chat.faq, { id: nanoid(10), group: chat.faq.at(-1)?.group ?? '', question: 'A new question?', answer: '', href: '', linkLabel: '' }] })}
            >
              Add question
            </AdminButton>
          }
        >
          <div className="flex flex-col gap-3">
            <Check checked={chat.showFaq} onChange={(showFaq) => update({ showFaq })}>
              Show the questions
            </Check>
            <p className="m-0 text-[13px] text-smoke">Questions with the same group are shown together under it, groups in the order they first appear. Leave the group empty for none.</p>
            {chat.faq.length === 0 && <p className="m-0 text-[13px] text-smoke">No questions yet.</p>}
            <datalist id="he-chat-groups">
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
            {chat.faq.map((item, i) => (
              <details key={item.id} className="border-2 border-hairline">
                <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-[14px] text-bone">
                  <span className="min-w-0 truncate">
                    {item.group && <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.1em] text-smoke">{item.group}</span>}
                    {item.question}
                  </span>
                </summary>
                <div className="border-t-2 border-hairline p-4">
                  <div className="mb-3 flex justify-end">
                    <RowTools
                      index={i}
                      count={chat.faq.length}
                      name={item.question}
                      onMove={(to) => update({ faq: move(chat.faq, i, to) })}
                      onRemove={() => update({ faq: chat.faq.filter((_, n) => n !== i) })}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Question" className="sm:col-span-2">
                      <Input value={item.question} maxLength={300} onChange={(e) => setFaq(i, { question: e.target.value })} />
                    </Field>
                    <Field label="Answer" className="sm:col-span-2">
                      <Textarea rows={4} maxLength={4000} value={item.answer} onChange={(e) => setFaq(i, { answer: e.target.value })} />
                    </Field>
                    <Field label="Group">
                      <Input value={item.group} maxLength={80} list="he-chat-groups" onChange={(e) => setFaq(i, { group: e.target.value })} />
                    </Field>
                    <Field label="Link" hint="optional">
                      <Input value={item.href} maxLength={500} spellCheck={false} onChange={(e) => setFaq(i, { href: e.target.value.trim() })} />
                    </Field>
                    {item.href && (
                      <Field label="Link words">
                        <Input value={item.linkLabel} maxLength={60} placeholder={MESSAGES['chat.learnMore']} onChange={(e) => setFaq(i, { linkLabel: e.target.value })} />
                      </Field>
                    )}
                  </div>
                </div>
              </details>
            ))}
          </div>
        </Panel>

        <Panel title="Send us a message">
          <div className="flex flex-col gap-3">
            <Check checked={chat.showMessage} onChange={(showMessage) => update({ showMessage })}>
              Offer a message form
            </Check>
            <p className="m-0 text-[13px] text-smoke">
              An ordinary form block, with everything a form has: its questions, bot protection, who is emailed, the reply to the sender, and webhooks (Enquiries → Webhooks, chosen by the form’s name). Answers arrive in Enquiries → Form submissions. To use a form you already have, add it here as a saved block.
            </p>
            {chat.blocks.length === 0 && (
              <div>
                <AdminButton variant="secondary" type="button" onClick={() => update({ blocks: [starterForm()] as unknown as Chat['blocks'] })}>
                  Add a message form
                </AdminButton>
              </div>
            )}
            <BlockBuilder value={chat.blocks as unknown as AnyBlock[]} onChange={(blocks) => update({ blocks: blocks as unknown as Chat['blocks'] })} />
          </div>
        </Panel>
      </fieldset>
    </>
  );
}
