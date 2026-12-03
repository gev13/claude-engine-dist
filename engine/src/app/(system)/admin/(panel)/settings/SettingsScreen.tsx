'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { PageHeader } from '@/components/admin/PageHeader';
import { AdminButton, Field, Input, Panel, Select, Spinner, Textarea } from '@/components/admin/ui';
import { ToastProvider, useToast } from '@/components/admin/useToast';
import { api, fetcher } from '@/lib/admin/client';
import { PLATFORM_CREATOR, PLATFORM_NAME } from '@/lib/credits';
import { SECURITY_TXT_PATH, securityTxt } from '@/lib/securityTxt';
import { ENGINE_VERSION } from '@/lib/version';
import { errorMessage } from '../_shared';

type SettingRow = { key: string; value: unknown; updatedById: string | null; updatedAt: string };
type ListResponse = { items: SettingRow[] };

type KnownField = {
  key: string;
  label: string;
  hint?: string;
  kind: 'text' | 'email' | 'boolean' | 'list' | 'choice' | 'page';
  options?: { value: string; label: string }[];
};

/**
 * The settings the site actually reads. Every field here has a consumer named
 * in `src/lib/siteSettings.ts`.
 *
 * Fields were removed from this list when it turned out nothing read them — a
 * setting that saves and changes nothing is worse than no setting at all.
 */
const KNOWN: KnownField[] = [
  { key: 'site.name', label: 'Site name', kind: 'text', hint: 'page titles, Open Graph and structured data' },
  { key: 'site.tagline', label: 'Tagline', kind: 'text', hint: 'the default homepage title' },
  { key: 'site.description', label: 'Description', kind: 'text', hint: 'the default meta description' },
  { key: 'site.contactEmail', label: 'Contact email', kind: 'email', hint: 'shown in the footer and structured data' },
  // 3.18 — the organization, for search engines. Each is left out of the structured data while empty.
  { key: 'site.legalName', label: 'Legal company name', kind: 'text', hint: 'search engines — when it differs from the site name' },
  { key: 'site.alternateName', label: 'Other name people search for', kind: 'text', hint: 'e.g. the name without its styling' },
  { key: 'site.foundingDate', label: 'Founded', kind: 'text', hint: 'a year, or a date as 2024-05-01' },
  { key: 'site.phone', label: 'Phone', kind: 'text', hint: 'with the country code, e.g. +44 20 1234 5678' },
  { key: 'site.addressStreet', label: 'Address — street', kind: 'text' },
  { key: 'site.addressLocality', label: 'Address — city', kind: 'text' },
  { key: 'site.addressRegion', label: 'Address — region or state', kind: 'text' },
  { key: 'site.addressPostalCode', label: 'Address — postcode', kind: 'text' },
  { key: 'site.addressCountry', label: 'Address — country', kind: 'text', hint: 'a name or its two-letter code' },
  { key: 'site.searchLogoUrl', label: 'Logo for search engines', kind: 'text', hint: 'a /media/… PNG, JPG or WebP, square, at least 112px — search engines do not take an SVG' },
  {
    key: 'site.dateFormat',
    label: 'Date format',
    kind: 'choice',
    hint: 'how dates render — on posts, and (3.28) on cards and archives too once one is chosen',
    options: [
      { value: 'd MMMM yyyy', label: '9 September 2026' },
      { value: 'MMMM d, yyyy', label: 'September 9, 2026' },
      { value: 'yyyy-MM-dd', label: '2026-09-09' },
      { value: 'dd/MM/yyyy', label: '09/09/2026' },
      { value: 'MM/dd/yyyy', label: '09/09/2026 (US)' },
      // 3.37
      { value: 'd MMM yyyy', label: '9 Sept 2026' },
      { value: 'MMM d, yyyy', label: 'Sep 9, 2026' },
    ],
  },
  { key: 'site.timeZone', label: 'Time zone', kind: 'text', hint: 'IANA name, e.g. Europe/London' },
  // 3.28
  { key: 'site.region', label: 'Main language’s region', kind: 'text', hint: 'two capitals, e.g. US — og:locale en_US and lang="en-US"; empty keeps the language’s own (en_GB for English)' },
  {
    key: 'seo.discourageSearchEngines',
    label: 'Discourage search engines',
    kind: 'boolean',
    hint: 'blocks indexing in robots.txt and the robots meta tag — for staging',
  },
  { key: 'seo.defaultRobots', label: 'Default robots directive', kind: 'text', hint: 'e.g. index,follow' },
  // 2.18
  {
    key: 'seo.titleFormat',
    label: 'Page titles',
    kind: 'choice',
    hint: 'a page can still ask for its exact title in its own SEO panel',
    options: [
      { value: 'site', label: 'Page — Site name' },
      { value: 'plain', label: 'The page’s title alone' },
    ],
  },
  {
    key: 'seo.titleSeparator',
    label: 'Between the title and the site name',
    kind: 'choice',
    options: [
      { value: '—', label: '— (em dash)' },
      { value: '|', label: '| (bar)' },
      { value: '-', label: '- (hyphen)' },
      { value: '–', label: '– (en dash)' },
      { value: '·', label: '· (middle dot)' },
    ],
  },
  { key: 'seo.ogImageUrl', label: 'Default share picture', kind: 'text', hint: 'a /media/… address — shared for pages with no picture of their own' },
  // 3.18
  { key: 'seo.twitterHandle', label: 'X (Twitter) account', kind: 'text', hint: 'e.g. @yourcompany — shown on shared cards' },
  { key: 'seo.googleVerification', label: 'Google Search Console code', kind: 'text', hint: 'the content="…" of its HTML tag' },
  { key: 'seo.bingVerification', label: 'Bing Webmaster code', kind: 'text', hint: 'the content="…" of its msvalidate.01 tag' },
  { key: 'seo.yandexVerification', label: 'Yandex Webmaster code', kind: 'text', hint: 'the content="…" of its tag' },
  // 3.21
  {
    key: 'seo.wwwRedirect',
    label: 'Redirect www to the bare domain',
    kind: 'boolean',
    hint: 'www.yoursite.com → yoursite.com, every page and file, permanently (301). Needs the www address to reach this server (a DNS record, and a certificate covering it); the site address must be the one without www. Set on each server — it is not exported',
  },
  // 3.28
  {
    key: 'seo.redirectsFirst',
    label: 'Redirects answer before pages',
    kind: 'boolean',
    hint: 'each redirect answers with its own status (301 or 302) — otherwise a page address can only answer 308. A redirect then wins over a live page at the same address',
  },
  {
    key: 'seo.lowercaseUrls',
    label: 'Addresses in capitals go to lowercase',
    kind: 'boolean',
    hint: '/About-Us/ answers with a 301 to /about-us/. Pictures and files keep their spelling',
  },
  // 3.19
  {
    key: 'seo.sitemapStyle',
    label: 'Readable sitemap in browsers',
    kind: 'boolean',
    hint: 'opened in a browser, /sitemap.xml shows as a table with links; search engines read the same XML. Its words are under Site translations',
  },
  {
    key: 'seo.sitemapImages',
    label: 'List pictures in the sitemap',
    kind: 'boolean',
    hint: 'each address names the pictures on it, which helps them appear in image search',
  },
  // 3.32
  {
    key: 'seo.platformCredits',
    label: 'Name the platform in each page’s source',
    kind: 'boolean',
    hint: `adds <meta name="generator"> and <meta name="creator"> naming ${PLATFORM_NAME} and ${PLATFORM_CREATOR}. Off by default: it tells a visitor which platform the site runs on`,
  },
  // 3.40 — features a site may not need. Off until switched on.
  {
    key: 'features.liveChat',
    label: 'Live chat',
    kind: 'boolean',
    hint: 'a help button in a corner of the site with your services, answers to common questions and a message form. On, it appears under Design → Live chat, where it is set up and shown; off, it leaves the menu and the site shows nothing for it',
  },
  // 3.32 — /.well-known/security.txt (RFC 9116)
  { key: 'securitytxt.contact', label: 'Security contact', kind: 'list', hint: 'where to report a vulnerability: an email address, an https:// page or tel:+…; several separated by commas' },
  { key: 'securitytxt.expires', label: 'Expires', kind: 'text', hint: 'a date, e.g. 2027-10-31 — less than a year ahead; after it the file is no longer served' },
  { key: 'securitytxt.languages', label: 'Preferred languages', kind: 'list', hint: 'language codes, e.g. en, hy' },
  { key: 'securitytxt.encryption', label: 'Encryption key', kind: 'text', hint: 'optional — an https:// address of your public key (or dns:… / openpgp4fpr:…)' },
  { key: 'securitytxt.policy', label: 'Disclosure policy', kind: 'text', hint: 'optional — an https:// address of your vulnerability disclosure policy' },
  { key: 'pages.notFoundPageId', label: 'Page shown for a missing address', kind: 'page', hint: 'any published page; it keeps the 404 status, is never indexed and is left out of the sitemap' },
  { key: 'pages.notFoundLinkLabel', label: 'Built-in 404: second button', kind: 'text', hint: 'e.g. Read the blog — with no page chosen above' },
  { key: 'pages.notFoundLinkHref', label: 'Built-in 404: second button link', kind: 'text', hint: 'a path such as /blog; empty links to the services index where there is one' },
];

const KNOWN_KEYS = new Set(KNOWN.map((field) => field.key));

/** Renders a stored value into the text box for its field kind. */
function toText(field: KnownField, value: unknown): string {
  if (value === undefined || value === null) return '';
  if (field.kind === 'list') {
    return Array.isArray(value) ? value.map(String).join(', ') : String(value);
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function fromText(field: KnownField, text: string): unknown {
  if (field.kind === 'list') {
    return text
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return text;
}

export function SettingsScreen() {
  return (
    <ToastProvider>
      <SettingsScreenInner />
    </ToastProvider>
  );
}

function SettingsScreenInner() {
  const { toast } = useToast();
  const router = useRouter();
  const { data, isLoading, mutate } = useSWR<ListResponse>('/api/admin/settings', fetcher);

  const [text, setText] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [custom, setCustom] = useState<Record<string, string>>({});
  /** key → JSON of the value as loaded, so only real changes are sent. */
  const [initial, setInitial] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;

    const stored = new Map(data.items.map((row) => [row.key, row.value]));
    const nextText: Record<string, string> = {};
    const nextFlags: Record<string, boolean> = {};
    const nextCustom: Record<string, string> = {};
    const snapshot: Record<string, string> = {};

    for (const field of KNOWN) {
      const value = stored.get(field.key);
      if (field.kind === 'boolean') nextFlags[field.key] = value === true;
      else nextText[field.key] = toText(field, value);
      snapshot[field.key] = JSON.stringify(value ?? (field.kind === 'boolean' ? false : field.kind === 'list' ? [] : ''));
    }

    for (const row of data.items) {
      if (KNOWN_KEYS.has(row.key)) continue;
      nextCustom[row.key] = JSON.stringify(row.value, null, 2);
      snapshot[row.key] = JSON.stringify(row.value);
    }

    setText(nextText);
    setFlags(nextFlags);
    setCustom(nextCustom);
    setInitial(snapshot);
  }, [data]);

  async function save(event: React.FormEvent) {
    event.preventDefault();

    const values: Record<string, unknown> = {};

    for (const field of KNOWN) {
      const value = field.kind === 'boolean' ? flags[field.key] === true : fromText(field, text[field.key] ?? '');
      if (JSON.stringify(value) !== initial[field.key]) values[field.key] = value;
    }

    for (const [key, raw] of Object.entries(custom)) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        toast(`"${key}" is not valid JSON. Nothing was saved.`, 'error');
        return;
      }
      if (JSON.stringify(parsed) !== initial[key]) values[key] = parsed;
    }

    if (Object.keys(values).length === 0) {
      toast('Nothing has changed.', 'info');
      return;
    }

    setSaving(true);
    try {
      await api('/api/admin/settings', { method: 'PATCH', json: { values } });
      toast(`Saved ${Object.keys(values).length} setting${Object.keys(values).length === 1 ? '' : 's'}.`, 'success');
      await mutate();
      // A feature switched on or off adds or removes its screen in the menu, which the server layout draws.
      if (Object.keys(values).some((key) => key.startsWith('features.'))) router.refresh();
    } catch (error) {
      toast(errorMessage(error, 'Could not save the settings.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  const customKeys = Object.keys(custom).sort();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Site-wide values the public pages read. Saving revalidates the cached site."
      />

      {isLoading && <Spinner label="Loading settings" />}

      {data && (
        <form onSubmit={save} className="space-y-6">
          <Panel title="Site">
            <div className="space-y-4">
              {KNOWN.filter((field) => field.key.startsWith('site.')).map((field) => (
                <KnownInput
                  key={field.key}
                  field={field}
                  text={text[field.key] ?? ''}
                  checked={flags[field.key] ?? false}
                  onText={(value) => setText((current) => ({ ...current, [field.key]: value }))}
                  onCheck={(value) => setFlags((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
            </div>
          </Panel>

          <Panel title="SEO">
            <div className="space-y-4">
              {KNOWN.filter((field) => field.key.startsWith('seo.')).map((field) => (
                <KnownInput
                  key={field.key}
                  field={field}
                  text={text[field.key] ?? ''}
                  checked={flags[field.key] ?? false}
                  onText={(value) => setText((current) => ({ ...current, [field.key]: value }))}
                  onCheck={(value) => setFlags((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
            </div>
          </Panel>

          <Panel title="Features">
            <div className="space-y-4">
              <p className="m-0 text-[13px] text-smoke">Parts of the engine a site may not need. Switch one on to give this site its screen in the menu.</p>
              {KNOWN.filter((field) => field.key.startsWith('features.')).map((field) => (
                <KnownInput
                  key={field.key}
                  field={field}
                  text={text[field.key] ?? ''}
                  checked={flags[field.key] ?? false}
                  onText={(value) => setText((current) => ({ ...current, [field.key]: value }))}
                  onCheck={(value) => setFlags((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
            </div>
          </Panel>

          <Panel title="security.txt">
            <div className="space-y-4">
              <p className="m-0 text-[13px] text-smoke">
                Tells security researchers where to report a vulnerability, at <code>{SECURITY_TXT_PATH}</code> (RFC 9116). Nothing is served until it has a
                contact and an expiry date; <code>Canonical</code> is filled in from the site’s address.
              </p>
              {KNOWN.filter((field) => field.key.startsWith('securitytxt.')).map((field) => (
                <KnownInput
                  key={field.key}
                  field={field}
                  text={text[field.key] ?? ''}
                  checked={flags[field.key] ?? false}
                  onText={(value) => setText((current) => ({ ...current, [field.key]: value }))}
                  onCheck={(value) => setFlags((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
              <SecurityTxtStatus text={text} />
            </div>
          </Panel>

          <Panel title="Pages">
            <div className="space-y-4">
              {KNOWN.filter((field) => field.key.startsWith('pages.')).map((field) => (
                <KnownInput
                  key={field.key}
                  field={field}
                  text={text[field.key] ?? ''}
                  checked={flags[field.key] ?? false}
                  onText={(value) => setText((current) => ({ ...current, [field.key]: value }))}
                  onCheck={(value) => setFlags((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
            </div>
          </Panel>

          <Panel title="Media">
            <div className="space-y-4">
              {KNOWN.filter((field) => field.key.startsWith('media.')).map((field) => (
                <KnownInput
                  key={field.key}
                  field={field}
                  text={text[field.key] ?? ''}
                  checked={flags[field.key] ?? false}
                  onText={(value) => setText((current) => ({ ...current, [field.key]: value }))}
                  onCheck={(value) => setFlags((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
            </div>
          </Panel>

          {customKeys.length > 0 && (
            <Panel title="Other settings">
              <p className="m-0 mb-4 text-[13px] text-smoke">
                Keys without a dedicated editor. Values are stored as JSON — a string needs its quotes.
              </p>
              <div className="space-y-4">
                {customKeys.map((key) => (
                  <Field key={key} label={key} htmlFor={`setting-${key}`}>
                    <Textarea
                      id={`setting-${key}`}
                      rows={3}
                      spellCheck={false}
                      className="font-mono text-[13px]"
                      value={custom[key] ?? ''}
                      onChange={(event) => setCustom((current) => ({ ...current, [key]: event.target.value }))}
                    />
                  </Field>
                ))}
              </div>
            </Panel>
          )}

          <AdminButton type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </AdminButton>
        </form>
      )}

      <PlatformCredits />
    </>
  );
}

/** Who made the platform — fixed, shown for reference, never a field. */
function PlatformCredits() {
  const rows: [string, string][] = [
    ['Platform', PLATFORM_NAME],
    ['Created by', PLATFORM_CREATOR],
    ['Version', ENGINE_VERSION],
  ];
  return (
    <Panel title="Platform" className="mt-6">
      <dl className="m-0 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-smoke">{label}</dt>
            <dd className="m-0 text-bone">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function KnownInput({
  field,
  text,
  checked,
  onText,
  onCheck,
}: {
  field: KnownField;
  text: string;
  checked: boolean;
  onText: (value: string) => void;
  onCheck: (value: boolean) => void;
}) {
  if (field.kind === 'boolean') {
    return (
      <label className="flex items-center gap-2.5 text-[14px] text-ash">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onCheck(event.target.checked)}
          className="h-4 w-4 accent-flare"
        />
        {field.label}
        {field.hint && <span className="text-smoke">({field.hint})</span>}
      </label>
    );
  }

  if (field.kind === 'page') return <PageChoice field={field} value={text} onChange={onText} />;

  if (field.kind === 'choice') {
    return (
      <Field label={field.label} hint={field.hint} htmlFor={`setting-${field.key}`}>
        <Select id={`setting-${field.key}`} value={text} onChange={(event) => onText(event.target.value)}>
          <option value="">Default</option>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
    );
  }

  return (
    <Field label={field.label} hint={field.hint} htmlFor={`setting-${field.key}`}>
      <Input
        id={`setting-${field.key}`}
        type={field.kind === 'email' ? 'email' : 'text'}
        value={text}
        onChange={(event) => onText(event.target.value)}
      />
    </Field>
  );
}

/** A published page, picked from a list (2.18). */
function PageChoice({ field, value, onChange }: { field: KnownField; value: string; onChange: (value: string) => void }) {
  const { data } = useSWR<{ items: { id: string; title: string; path: string; locale: string }[] }>('/api/admin/pages?status=published&perPage=100', fetcher);
  return (
    <Field label={field.label} hint={field.hint} htmlFor={`setting-${field.key}`}>
      <Select id={`setting-${field.key}`} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">The built-in page</option>
        {(data?.items ?? []).map((page) => (
          <option key={page.id} value={page.id}>
            {page.title} — {page.path}
            {page.locale !== 'en' ? ` (${page.locale})` : ''}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** What /.well-known/security.txt will say with the values as typed — or why it says nothing (3.32). */
function SecurityTxtStatus({ text }: { text: Record<string, string> }) {
  const list = (key: string) => (text[key] ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '') || (typeof window === 'undefined' ? '' : window.location.origin);
  const state = securityTxt(
    {
      contact: list('securitytxt.contact'),
      expires: text['securitytxt.expires'],
      languages: list('securitytxt.languages'),
      encryption: text['securitytxt.encryption'],
      policy: text['securitytxt.policy'],
    },
    siteUrl,
  );
  const touched = ['securitytxt.contact', 'securitytxt.expires'].some((key) => (text[key] ?? '').trim());
  return (
    <div className="space-y-2" data-testid="security-txt-status">
      {state.serving ? (
        <p className="m-0 text-[13px] text-bone">Served at {SECURITY_TXT_PATH} once saved:</p>
      ) : (
        <p className={`m-0 text-[13px] ${touched ? 'text-flare-soft' : 'text-smoke'}`}>{state.reason}</p>
      )}
      {state.notes.map((note) => (
        <p key={note} className="m-0 text-[13px] text-flare-soft">
          {note}
        </p>
      ))}
      {state.serving && <pre className="m-0 overflow-x-auto rounded border border-hairline bg-ink p-3 text-[12px] text-ash">{state.body}</pre>}
    </div>
  );
}
