'use client';

import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { PageHeader } from '@/components/admin/PageHeader';
import { AdminButton, Alert, Field, Input, Panel, Select, Spinner } from '@/components/admin/ui';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { FONT_CATALOGUE } from '@/lib/fontCatalogue';
import { ToastProvider, useToast } from '@/components/admin/useToast';
import { api, fetcher } from '@/lib/admin/client';
import {
  BREAKPOINTS,
  BUTTON_VARIANTS,
  BUTTON_VARIANT_LABELS,
  CHART_DEFAULTS,
  STATUS_DEFAULTS,
  LABEL_ROLES,
  TYPE_ROLES,
  TYPE_ROLE_LABELS,
  TIER_LABELS,
  emptyTheme,
  type BreakpointKey,
  type ButtonVariant,
  type FontKey,
  type Theme,
  type TypeRole,
} from '@/lib/theme';
import { themeToCss } from '@/lib/theme-css';
import { cn } from '@/lib/utils';
import { ChoiceField, ColorField, LengthField } from '@/components/admin/styleFields';
import { FieldsExtraFields } from './FieldsExtraFields';
import { FONT_GROUPS, SCRIPT_LABELS, fontWarning, scriptFor, warningText } from '@/lib/fonts';
import { localeConfig, localeName } from '@/lib/locales';
import { colorVar, typeVar, useThemeDefaults } from '@/components/admin/themeDefaults';
import {
  FOOTER_VARIANT_LABELS,
  HEADER_VARIANT_LABELS,
  MEGA_VARIANT_LABELS,
  MOBILE_MENU_LABELS,
  type FooterVariant,
  type HeaderVariant,
  type MegaVariant,
  type MobileMenuVariant,
} from '@/lib/chrome';
import { isSafeHref } from '@/lib/navigation';
import { ArchiveFeaturesPanel, PostFeaturesPanel } from './BlogFeaturePanels';
import { BlogDetailsPanel } from './BlogDetailsPanel';
import { CareersPanel } from './CareersPanel';
import { FooterExtrasPanel, HeaderExtrasPanel, LanguagesPanel, MenuExtrasPanel, MotionExtrasPanel, PhoneMenuPanel } from './ChromeExtrasPanels';
import { FooterDetailsPanel, HeaderDetailsPanel, MenuDetailsPanel, MotionDetailsPanel } from './ChromeDetailsPanels';
import { ButtonExtrasPanel, EyebrowMarkerPanel, NavTypePanel, PanelSettingsPanel, ShapePanel } from './ShapePanels';
import { BLOG_INDEX_LABELS, BLOG_POST_LABELS, type BlogIndexLayout, type BlogPostLayout, ARCHIVE_PAGERS, ARCHIVE_PAGER_LABELS, LEGACY_ARCHIVE_PER_PAGE, LEGACY_INDEX_PER_PAGE, MAX_ARCHIVE_PER_PAGE } from '@/lib/blog';
import { Wireframe } from '@/components/admin/Wireframe';
import {
  BLOG_INDEX_WIREFRAMES,
  BLOG_POST_WIREFRAMES,
  FOOTER_WIREFRAMES,
  HEADER_WIREFRAMES,
  MEGA_WIREFRAMES,
  MOBILE_MENU_WIREFRAMES,
  type Wire,
} from '@/lib/wireframes';

type ThemeResponse = { theme: Theme };

const TABS = ['Colours', 'Typography', 'Buttons', 'Shape', 'Layout', 'Brand', 'Header & menus', 'Footer', 'Blog', 'Careers', 'Motion', 'Site-wide'] as const;

/** A row of choice cards: the variant pickers for header, menus and footer. */
function VariantPicker<T extends string>({
  label,
  value,
  fallback,
  options,
  onChange,
  wireframes,
}: {
  label: string;
  value: T | undefined;
  fallback: T;
  options: Record<T, { label: string; hint: string }>;
  onChange: (next: T | undefined) => void;
  /** A thumbnail per option, from src/lib/wireframes.ts. */
  wireframes?: Record<T, Wire>;
}) {
  const current = value ?? fallback;
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-smoke">{label}</legend>
      <div className={cn('grid gap-2', wireframes ? 'grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2')}>
        {(Object.keys(options) as T[]).map((key) => {
          const wire = wireframes?.[key];
          return (
            <label
              key={key}
              className={cn(
                'flex cursor-pointer border-2 p-3 transition-colors',
                wire ? 'flex-col gap-2.5' : 'gap-3',
                current === key ? 'border-flare bg-ink' : 'border-hairline hover:border-rule',
              )}
            >
              {wire && (
                <Wireframe shapes={wire.shapes} width={wire.width} className={wire.width === 50 ? 'mx-auto max-w-[72px]' : undefined} />
              )}
              <span className="flex gap-3">
                <input
                  type="radio"
                  name={label}
                  checked={current === key}
                  onChange={() => onChange(key === fallback ? undefined : key)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-flare"
                />
                <span>
                  <span className="block text-[14px] text-bone">{options[key].label}</span>
                  <span className="block text-[12px] text-smoke">{options[key].hint}</span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A checkbox bound to an optional boolean, with the default the site ships with. */
function Toggle({
  label,
  value,
  fallback = false,
  onChange,
}: {
  label: string;
  value: boolean | undefined;
  fallback?: boolean;
  onChange: (next: boolean | undefined) => void;
}) {
  const checked = value ?? fallback;
  return (
    <label className="flex items-center gap-2.5 text-[14px] text-ash">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked === fallback ? undefined : e.target.checked)}
        className="h-4 w-4 accent-flare"
      />
      {label}
    </label>
  );
}
type Tab = (typeof TABS)[number];

/* ── Immutable edits ──────────────────────────────────────────────────────────
   The theme is a tree of optional objects, so every setter has to create the
   branches it writes into. Doing that once here keeps each field a one-liner.
   A field set back to undefined is deleted rather than stored as null, so the
   saved theme only ever contains what somebody actually chose.
   ──────────────────────────────────────────────────────────────────────────── */

type Path = readonly (string | number)[];

function setIn<T>(source: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  const base = (source ?? {}) as Record<string, unknown>;
  const child = setIn(base[head as string], rest, value);

  const next = { ...base };
  if (child === undefined || (typeof child === 'object' && child !== null && Object.keys(child).length === 0)) {
    delete next[head as string];
  } else {
    next[head as string] = child;
  }
  return next as T;
}

function getIn(source: unknown, path: Path): unknown {
  return path.reduce<unknown>(
    (acc, key) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key as string] : undefined),
    source,
  );
}

/* Sixty faces: grouped, or the picker stops being a menu. */
const FONT_OPTIONS = FONT_GROUPS;

const WEIGHT_OPTIONS = (['100', '200', '300', '400', '500', '600', '700', '800', '900'] as const).map((value) => ({
  value,
  label: value,
}));

const TRANSFORM_OPTIONS = (['none', 'uppercase', 'lowercase', 'capitalize'] as const).map((value) => ({
  value,
  label: value,
}));

const DECORATION_OPTIONS = (['none', 'underline', 'line-through'] as const).map((value) => ({ value, label: value }));

const STYLE_OPTIONS = (['normal', 'italic'] as const).map((value) => ({ value, label: value }));

export function AppearanceScreen() {
  return (
    <ToastProvider>
      <AppearanceScreenInner />
    </ToastProvider>
  );
}

function AppearanceScreenInner() {
  const { toast } = useToast();
  const { data, isLoading, mutate } = useSWR<ThemeResponse>('/api/admin/theme', fetcher);

  const [theme, setTheme] = useState<Theme>(emptyTheme);
  const [saved, setSaved] = useState('');
  const [tab, setTab] = useState<Tab>('Colours');
  const [role, setRole] = useState<TypeRole>('h1');
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState<null | 'logo' | 'logoMobile' | 'favicon'>(null);

  useEffect(() => {
    if (!data) return;
    setTheme(data.theme);
    setSaved(JSON.stringify(data.theme));
  }, [data]);

  const dirty = JSON.stringify(theme) !== saved;

  /* What every empty field is actually worth, read from the stylesheet the
     admin already loads rather than from a second copy of the defaults. */
  const defaults = useThemeDefaults();

  const set = (path: Path) => (value: unknown) => setTheme((current) => setIn(current, path, value));
  const get = (path: Path) => getIn(theme, path) as string | undefined;

  /* The preview is the same generator the site uses, pointed at a container
     rather than at :root — so what an editor sees is produced by the code that
     will render the page, not by a second implementation of it. */
  const previewCss = useMemo(
    () => themeToCss(theme, { selector: '.he-preview', responsive: false }),
    [theme],
  );

  async function save() {
    setSaving(true);
    try {
      const result = await api<ThemeResponse>('/api/admin/theme', { method: 'PUT', json: theme });
      setTheme(result.theme);
      setSaved(JSON.stringify(result.theme));
      await mutate(result, { revalidate: false });
      toast('Theme saved. Every page has been revalidated.', 'success');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save the theme.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!window.confirm('Reset every appearance setting to the built-in design? This cannot be undone.')) return;
    setSaving(true);
    try {
      const result = await api<ThemeResponse>('/api/admin/theme', { method: 'DELETE' });
      setTheme(result.theme);
      setSaved(JSON.stringify(result.theme));
      await mutate(result, { revalidate: false });
      toast('Theme reset to the built-in design.', 'success');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not reset the theme.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Appearance"
        description="The site's global design: colours, type, buttons, layout and brand. Changes apply to every public page."
        actions={
          <>
            <AdminButton variant="ghost" onClick={reset} disabled={saving}>
              Reset to default
            </AdminButton>
            <AdminButton onClick={save} disabled={!dirty || saving}>
              {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
            </AdminButton>
          </>
        }
      />

      {isLoading && <Spinner label="Loading the theme" />}

      <nav className="mb-6 flex flex-wrap gap-1 border-b-2 border-hairline">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              '-mb-0.5 border-b-2 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors',
              tab === item ? 'border-flare text-bone' : 'border-transparent text-smoke hover:text-bone',
            )}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {tab === 'Colours' && (
            <>
              <Panel title="Palette">
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label="Page background" hint="the base surface" value={get(['colors', 'background'])} inherited={defaults[colorVar('background')!]} onChange={set(['colors', 'background'])} />
                  <ColorField label="Raised surface" hint="cards and alternate bands" value={get(['colors', 'surface'])} inherited={defaults[colorVar('surface')!]} onChange={set(['colors', 'surface'])} />
                  <ColorField label="Third surface" hint="hover states" value={get(['colors', 'surfaceRaised'])} inherited={defaults[colorVar('surfaceRaised')!]} onChange={set(['colors', 'surfaceRaised'])} />
                  <ColorField label="Primary accent" value={get(['colors', 'primary'])} inherited={defaults[colorVar('primary')!]} onChange={set(['colors', 'primary'])} />
                  <ColorField label="Accent hover" value={get(['colors', 'primaryHover'])} inherited={defaults[colorVar('primaryHover')!]} onChange={set(['colors', 'primaryHover'])} />
                  <ColorField label="Accent soft" hint="link hover, numerals" value={get(['colors', 'primarySoft'])} inherited={defaults[colorVar('primarySoft')!]} onChange={set(['colors', 'primarySoft'])} />
                </div>
              </Panel>

              {/* 3.2 — every text field and every unchosen choice chip. */}
              <Panel title="Form fields">
                <div className="grid gap-4 sm:grid-cols-3">
                  <ColorField label="Field fill" placeholder="the page colour" value={get(['fields', 'background'])} onChange={set(['fields', 'background'])} />
                  <ColorField label="Field edge" placeholder="the hairline" value={get(['fields', 'border'])} onChange={set(['fields', 'border'])} />
                  <ColorField label="Field text" placeholder="the primary text" value={get(['fields', 'text'])} onChange={set(['fields', 'text'])} />
                  {/* 3.27 — the fields' size. */}
                  <LengthField label="One-line field height" placeholder="e.g. 44px" emptyLabel="as drawn (52px)" value={get(['fields', 'height'])} onChange={set(['fields', 'height'])} />
                  <LengthField label="Corners" placeholder="e.g. 8px" emptyLabel="as drawn" value={get(['fields', 'radius'])} onChange={set(['fields', 'radius'])} />
                  <LengthField label="Side padding" placeholder="e.g. 16px" emptyLabel="as drawn" value={get(['fields', 'paddingInline'])} onChange={set(['fields', 'paddingInline'])} />
                  <LengthField label="Text box height" placeholder="e.g. 160px" emptyLabel="as drawn" value={get(['fields', 'textareaHeight'])} onChange={set(['fields', 'textareaHeight'])} />
                  {/* 3.33 */}
                  <Field label="Blur behind the fields" hint="px — frosted fields">
                    <Input type="number" min={0} max={40} value={theme.fields?.blur ?? ''} onChange={(e) => set(['fields', 'blur'])(e.target.value === '' ? undefined : Math.min(40, Math.max(0, Math.round(Number(e.target.value) || 0))))} />
                  </Field>
                  <Field label="Shadow under the fields" hint="e.g. 0 4px 20px rgba(0,0,0,0.1)">
                    <Input value={theme.fields?.shadow ?? ''} placeholder="none" spellCheck={false} onChange={(e) => set(['fields', 'shadow'])(e.target.value.trim() || undefined)} />
                  </Field>
                  <FieldsExtraFields get={get} set={set} />
                </div>
              </Panel>

              <Panel title="Text and rules">
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label="Primary text" value={get(['colors', 'textPrimary'])} inherited={defaults[colorVar('textPrimary')!]} onChange={set(['colors', 'textPrimary'])} />
                  <ColorField label="Body text" value={get(['colors', 'textBody'])} inherited={defaults[colorVar('textBody')!]} onChange={set(['colors', 'textBody'])} />
                  <ColorField label="Muted text" hint="labels and meta" value={get(['colors', 'textMuted'])} inherited={defaults[colorVar('textMuted')!]} onChange={set(['colors', 'textMuted'])} />
                  <ColorField label="Hairline" hint="section dividers" value={get(['colors', 'hairline'])} inherited={defaults[colorVar('hairline')!]} onChange={set(['colors', 'hairline'])} />
                  <ColorField label="Rule" hint="stronger borders" value={get(['colors', 'rule'])} inherited={defaults[colorVar('rule')!]} onChange={set(['colors', 'rule'])} />
                  <ColorField label="Selection" hint="highlighted text" value={get(['colors', 'selection'])} inherited={defaults[colorVar('selection')!]} onChange={set(['colors', 'selection'])} />
                  <ColorField label="Link" value={get(['colors', 'link'])} inherited={defaults[colorVar('link')!]} onChange={set(['colors', 'link'])} />
                  <ColorField label="Link hover" value={get(['colors', 'linkHover'])} inherited={defaults[colorVar('linkHover')!]} onChange={set(['colors', 'linkHover'])} />
                </div>
                <label className="mt-5 flex items-center gap-2.5 text-[14px] text-ash">
                  <input
                    type="checkbox"
                    checked={theme.linkUnderline === true}
                    onChange={(e) => setTheme((c) => ({ ...c, linkUnderline: e.target.checked || undefined }))}
                    className="h-4 w-4 accent-flare"
                  />
                  Underline links in rich text
                </label>
                {/* 3.24 — the header, footer, card and menu links under the pointer. */}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <ChoiceField
                    label="Header, footer and card links, pointed at"
                    hint="the site’s own links, not the ones in rich text"
                    value={theme.links?.hover}
                    inherited="color"
                    options={[
                      { value: 'color', label: 'Their colour changes (as before)' },
                      { value: 'underline', label: 'An underline' },
                      { value: 'sweep', label: 'A line sweeping out and back in' },
                    ]}
                    onChange={set(['links', 'hover'])}
                  />
                  <LengthField label="That line’s thickness" placeholder="e.g. 0.18em" emptyLabel="a hairline" value={get(['links', 'lineWidth'])} onChange={set(['links', 'lineWidth'])} />
                </div>
                {/* 3.28 — each area its own; empty follows the choice above (the footer's contact links: no line). */}
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {(
                    [
                      ['header', 'Header links'],
                      ['menu', 'Menu sub-links'],
                      ['footer', 'Footer menus and legal links'],
                      ['contacts', 'Footer contact links'],
                      ['body', 'Card links (Learn more)'],
                    ] as const
                  ).map(([area, label]) => (
                    <ChoiceField
                      key={area}
                      label={label}
                      value={theme.links?.areas?.[area]}
                      inherited={area === 'contacts' ? 'none' : undefined}
                      options={[
                        { value: 'none', label: 'Colour only' },
                        { value: 'underline', label: 'An underline' },
                        { value: 'sweep', label: 'A sweeping line' },
                      ]}
                      onChange={set(['links', 'areas', area])}
                    />
                  ))}
                </div>
              </Panel>

              {/* Kept apart from the palette on purpose: these carry meaning
                  rather than brand, and wiring them to the accent would make a
                  "success" green stop meaning success. Empty follows the
                  shipped value, like every other field here. */}
              <Panel title="Status colours">
                <p className="m-0 mb-4 text-[13px] leading-relaxed text-ash">
                  Used where a colour says something rather than decorates: an open or closed sign, a
                  notice, the filled half of a star. They are deliberately not tied to your accent —
                  change them only if they clash with your palette.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label="Open · success" value={get(['status', 'success'])} inherited={STATUS_DEFAULTS.success} onChange={set(['status', 'success'])} />
                  <ColorField label="Warning" value={get(['status', 'warning'])} inherited={STATUS_DEFAULTS.warning} onChange={set(['status', 'warning'])} />
                  <ColorField label="Closed · danger" value={get(['status', 'danger'])} inherited={STATUS_DEFAULTS.danger} onChange={set(['status', 'danger'])} />
                  <ColorField label="Star rating" value={get(['status', 'rating'])} inherited={STATUS_DEFAULTS.rating} onChange={set(['status', 'rating'])} />
                </div>
              </Panel>

              <Panel title="Chart colours">
                <p className="m-0 mb-4 text-[13px] leading-relaxed text-ash">
                  The six a chart cycles through, in order. The first follows your accent unless you
                  change it here.
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  {CHART_DEFAULTS.map((fallback, i) => (
                    <ColorField
                      key={i}
                      label={`Series ${i + 1}`}
                      value={(theme.chart ?? [])[i]}
                      inherited={fallback}
                      onChange={(next) => {
                        /* Held as a dense array: a gap would shift every later
                           series when the theme is read back. */
                        const series = [...(theme.chart ?? [])];
                        while (series.length < CHART_DEFAULTS.length) series.push(CHART_DEFAULTS[series.length]!);
                        series[i] = next ?? CHART_DEFAULTS[i]!;
                        const untouched = series.every((c, n) => c === CHART_DEFAULTS[n]);
                        setTheme((c) => ({ ...c, chart: untouched ? undefined : series }));
                      }}
                    />
                  ))}
                </div>
              </Panel>
            </>
          )}

          {tab === 'Typography' && (
            <>
              <Panel title="Role">
                <Field label="Editing" hint="each role maps to a tag or a named style on the public site">
                  <Select value={role} onChange={(e) => setRole(e.target.value as TypeRole)}>
                    {TYPE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {TYPE_ROLE_LABELS[r]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </Panel>

              <Panel title={`${TYPE_ROLE_LABELS[role]} — base`}>
                {(LABEL_ROLES as readonly string[]).includes(role) && (
                  <p className="m-0 mb-4 text-[13px] leading-relaxed text-ash">
                    {role === 'label'
                      ? 'The small text around the content: category chips, dates and meta rows, card eyebrows, the post’s back link and contents title, captions, form labels, the footer’s bottom row, rails and badges. Section eyebrows follow it too until the Eyebrow label role is set. Each empty field keeps what every label was drawn with (mono, 10–12px, capitals).'
                      : role === 'footerTitle'
                        ? 'The heading over each footer column. Empty fields follow Labels, then the drawn style.'
                        : role === 'footerText'
                          ? 'The footer’s menu links, its contact links and its bottom row (copyright and legal links). Empty fields keep what each was drawn with — the bottom row follows Labels first.'
                          : role === 'footerSocial'
                            ? 'The footer’s social links when Menus shows them as names or short labels. Empty fields keep the drawn 14px.'
                            : role === 'footerBottom'
                              ? 'The footer’s bottom row only — copyright and legal links. Empty fields follow Footer text, then Labels.'
                              : 'The “Learn more” / “Read more” line at the foot of a card. Empty fields follow Labels (for the mono links), then each card’s own style.'}
                  </p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <ChoiceField label="Font family" value={get(['typography', role, 'base', 'family']) as FontKey | undefined} groups={FONT_OPTIONS} onChange={set(['typography', role, 'base', 'family'])} />
                  <LengthField label="Font size" placeholder="e.g. 66px or clamp(36px, 7vw, 66px)" value={get(['typography', role, 'base', 'size'])} inherited={defaults[typeVar(role, 'size')]} onChange={set(['typography', role, 'base', 'size'])} />
                  <ChoiceField label="Font weight" value={get(['typography', role, 'base', 'weight']) as never} inherited={defaults[typeVar(role, 'weight')]} options={WEIGHT_OPTIONS} onChange={set(['typography', role, 'base', 'weight'])} />
                  <ChoiceField label="Font style" value={get(['typography', role, 'base', 'style']) as never} inherited={defaults[typeVar(role, 'style')]} options={STYLE_OPTIONS} onChange={set(['typography', role, 'base', 'style'])} />
                  <LengthField label="Line height" kind="lineHeight" placeholder="e.g. 1.2" value={get(['typography', role, 'base', 'lineHeight'])} inherited={defaults[typeVar(role, 'lineHeight')]} onChange={set(['typography', role, 'base', 'lineHeight'])} />
                  <LengthField label="Letter spacing" placeholder="e.g. -0.03em" value={get(['typography', role, 'base', 'letterSpacing'])} inherited={defaults[typeVar(role, 'letterSpacing')]} onChange={set(['typography', role, 'base', 'letterSpacing'])} />
                  <ColorField label="Colour" value={get(['typography', role, 'base', 'color'])} inherited={defaults[typeVar(role, 'color')]} onChange={set(['typography', role, 'base', 'color'])} />
                  <ChoiceField label="Text transform" value={get(['typography', role, 'base', 'transform']) as never} inherited={defaults[typeVar(role, 'transform')]} options={TRANSFORM_OPTIONS} onChange={set(['typography', role, 'base', 'transform'])} />
                  <ChoiceField label="Text decoration" value={get(['typography', role, 'base', 'decoration']) as never} inherited={defaults[typeVar(role, 'decoration')]} options={DECORATION_OPTIONS} onChange={set(['typography', role, 'base', 'decoration'])} />
                </div>
              </Panel>

              <Panel title={`${TYPE_ROLE_LABELS[role]} — by screen size`}>
                <p className="m-0 mb-4 text-[13px] text-smoke">
                  Each row applies at that width and below, and overrides the base above. An empty field shows the
                  value it inherits, greyed out. A fluid <code className="font-mono text-flare-soft">clamp()</code> base
                  size often removes the need for these entirely.
                </p>
                <div className="space-y-4">
                  {BREAKPOINTS.map((bp) => (
                    <div key={bp.key} className="grid gap-3 border-t-2 border-hairline pt-4 sm:grid-cols-3">
                      <div className="sm:col-span-3">
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-smoke">
                          {bp.label} — {bp.maxWidth}px and below
                        </span>
                      </div>
                      <LengthField label="Font size" value={get(['typography', role, bp.key as BreakpointKey, 'size'])} inherited={get(['typography', role, 'base', 'size']) ?? defaults[typeVar(role, 'size')]} onChange={set(['typography', role, bp.key, 'size'])} />
                      <LengthField label="Line height" kind="lineHeight" value={get(['typography', role, bp.key as BreakpointKey, 'lineHeight'])} inherited={get(['typography', role, 'base', 'lineHeight']) ?? defaults[typeVar(role, 'lineHeight')]} onChange={set(['typography', role, bp.key, 'lineHeight'])} />
                      <LengthField label="Letter spacing" value={get(['typography', role, bp.key as BreakpointKey, 'letterSpacing'])} inherited={get(['typography', role, 'base', 'letterSpacing']) ?? defaults[typeVar(role, 'letterSpacing')]} onChange={set(['typography', role, bp.key, 'letterSpacing'])} />
                    </div>
                  ))}
                </div>
              </Panel>

              {/* Kept out of the roles above because these are not a role:
                  they are the sizes the block components were drawn with, and
                  pointing them at the body role would move every intro
                  paragraph on every existing site by a pixel. */}
              <Panel title="Text inside blocks">
                <p className="m-0 mb-4 text-[13px] leading-relaxed text-ash">
                  Paragraph sizes used by the blocks themselves — intros, card text, small print.
                  Empty keeps the size each block was drawn with.
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <LengthField label="Intro and lead text" inherited={defaults['--he-block-lead']} value={get(['blockText', 'lead'])} onChange={set(['blockText', 'lead'])} />
                  <LengthField label="Standard" inherited={defaults['--he-block-text']} value={get(['blockText', 'text'])} onChange={set(['blockText', 'text'])} />
                  <LengthField label="Secondary" inherited={defaults['--he-block-small']} value={get(['blockText', 'small'])} onChange={set(['blockText', 'small'])} />
                  <LengthField label="Intro and lead text — phones" value={get(['blockTextMobile', 'lead'])} emptyLabel="as above" onChange={set(['blockTextMobile', 'lead'])} />
                  <LengthField label="Standard — phones" value={get(['blockTextMobile', 'text'])} emptyLabel="as above" onChange={set(['blockTextMobile', 'text'])} />
                  <LengthField label="Secondary — phones" value={get(['blockTextMobile', 'small'])} emptyLabel="as above" onChange={set(['blockTextMobile', 'small'])} />
                  {/* 3.37 */}
                  <LengthField label="Band and panel paragraphs" hint="a band’s, a call to action’s, a panel’s text" emptyLabel="as drawn (17px, 16px on phones)" value={get(['blockText', 'body'])} onChange={set(['blockText', 'body'])} />
                  <LengthField label="Card text" hint="words over pictures, their points, post excerpts" emptyLabel="as drawn (15px)" value={get(['blockText', 'card'])} onChange={set(['blockText', 'card'])} />
                  <div />
                  <LengthField label="Band and panel paragraphs — phones" value={get(['blockTextMobile', 'body'])} emptyLabel="as above" onChange={set(['blockTextMobile', 'body'])} />
                  <LengthField label="Card text — phones" value={get(['blockTextMobile', 'card'])} emptyLabel="as above" onChange={set(['blockTextMobile', 'card'])} />
                </div>
              </Panel>

              {/* 3.26 — rich text (posts, rich-text blocks), as before until set. */}
              <Panel title="Rich text">
                <p className="m-0 mb-4 text-[13px] leading-relaxed text-ash">
                  Posts and every rich-text field. Empty draws it as it always was: 17px text, headings a little smaller than the theme’s, a short dash before each item.
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <ChoiceField
                    label="Text size and line height"
                    value={theme.richText?.text}
                    inherited="own"
                    options={[
                      { value: 'own', label: 'Its own — 17px / 1.72' },
                      { value: 'body', label: 'The Body role’s' },
                    ]}
                    onChange={set(['richText', 'text'])}
                  />
                  <Field label="Headings’ scale" hint="of the theme’s h2 and h3 — 1 is exactly theirs; empty is 0.85 / 0.9">
                    <Input
                      type="number"
                      min={0.5}
                      max={1.5}
                      step={0.05}
                      value={theme.richText?.headingScale ?? ''}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        set(['richText', 'headingScale'])(e.target.value === '' || Number.isNaN(n) ? undefined : Math.min(1.5, Math.max(0.5, n)));
                      }}
                    />
                  </Field>
                  {/* 3.30 — the headings in a type of their own. */}
                  <ChoiceField
                    label="Headings’ face"
                    value={theme.richText?.headingFont}
                    inherited="h2 and h3 roles’"
                    options={[
                      { value: 'body', label: 'The text’s' },
                      { value: 'display', label: 'The headings’' },
                    ]}
                    onChange={set(['richText', 'headingFont'])}
                  />
                  <LengthField label="Headings’ size" placeholder="e.g. 24px — over the scale" emptyLabel="by the scale" value={get(['richText', 'headingSize'])} onChange={set(['richText', 'headingSize'])} />
                  <ChoiceField
                    label="Headings’ weight"
                    value={theme.richText?.headingWeight}
                    inherited="h2 and h3 roles’"
                    options={(['300', '400', '500', '600', '700', '800'] as const).map((value) => ({ value, label: value }))}
                    onChange={set(['richText', 'headingWeight'])}
                  />
                  <LengthField label="Headings’ line height" kind="lineHeight" placeholder="e.g. 1.1" emptyLabel="the roles’" value={get(['richText', 'headingLine'])} onChange={set(['richText', 'headingLine'])} />
                  <LengthField label="Headings’ letter spacing" placeholder="e.g. -0.2px" emptyLabel="the roles’" value={get(['richText', 'headingTracking'])} onChange={set(['richText', 'headingTracking'])} />
                  <ColorField label="Headings’ colour" placeholder="the roles’" value={get(['richText', 'headingColor'])} onChange={set(['richText', 'headingColor'])} />
                  <LengthField label="Between paragraphs" placeholder="e.g. 1.35em" emptyLabel="1.1em" value={get(['richText', 'paragraphGap'])} onChange={set(['richText', 'paragraphGap'])} />
                  <LengthField label="Above an h2 or h3" placeholder="e.g. 48px" emptyLabel="2em / 1.7em" value={get(['richText', 'headingTop'])} onChange={set(['richText', 'headingTop'])} />
                  <LengthField label="Above an h4" placeholder="e.g. 40px" emptyLabel="1.5em" value={get(['richText', 'subheadingTop'])} onChange={set(['richText', 'subheadingTop'])} />
                  {/* 3.28 */}
                  <LengthField label="Above h2/h3 on phones" placeholder="e.g. 0" emptyLabel="as above" value={get(['richText', 'headingTopMobile'])} onChange={set(['richText', 'headingTopMobile'])} />
                  <LengthField label="Above an h4 on phones" placeholder="e.g. 0" emptyLabel="as above" value={get(['richText', 'subheadingTopMobile'])} onChange={set(['richText', 'subheadingTopMobile'])} />
                  <LengthField label="After a heading" placeholder="e.g. 16px" emptyLabel="as between paragraphs" value={get(['richText', 'headingBottom'])} onChange={set(['richText', 'headingBottom'])} />
                  <ChoiceField
                    label="Before each bullet item"
                    value={theme.richText?.listMarker}
                    inherited="dash"
                    options={[
                      { value: 'dash', label: 'A short dash' },
                      { value: 'disc', label: 'A disc' },
                      { value: 'none', label: 'Nothing' },
                    ]}
                    onChange={set(['richText', 'listMarker'])}
                  />
                  {/* 3.38.2 */}
                  <LengthField label="Bullet size" hint="a dash’s length, a disc’s width" placeholder="e.g. 4px" emptyLabel="as drawn" value={get(['richText', 'listMarkerSize'])} onChange={set(['richText', 'listMarkerSize'])} />
                  <ColorField label="Bullet colour" value={get(['richText', 'listMarkerColor'])} inherited="the accent" onChange={set(['richText', 'listMarkerColor'])} />
                  <LengthField label="List indent" placeholder="e.g. 32px" emptyLabel="as drawn" value={get(['richText', 'listIndent'])} onChange={set(['richText', 'listIndent'])} />
                  <LengthField label="Between list items" placeholder="e.g. 4px" emptyLabel="0.5em" value={get(['richText', 'listGap'])} onChange={set(['richText', 'listGap'])} />
                </div>
              </Panel>

              <EyebrowMarkerPanel theme={theme} set={set} />

              <LocaleFonts set={set} get={get} />
              {/* 3.38 */}
              <FontFill fill={theme.fontFill} onChange={(next) => setTheme((c) => setIn(c, ['fontFill'], next && Object.keys(next).length ? next : undefined))} />
            </>
          )}

          {tab === 'Buttons' && (
            <>
              <Panel title="Shared geometry">
                <div className="grid gap-4 sm:grid-cols-2">
                  <LengthField label="Corner radius" inherited={defaults['--he-btn-radius']} value={get(['buttons', 'radius'])} onChange={set(['buttons', 'radius'])} />
                  <LengthField label="Font size" inherited={defaults['--he-btn-size']} value={get(['buttons', 'fontSize'])} onChange={set(['buttons', 'fontSize'])} />
                  <LengthField label="Horizontal padding" inherited={defaults['--he-btn-px']} value={get(['buttons', 'paddingX'])} onChange={set(['buttons', 'paddingX'])} />
                  <LengthField label="Vertical padding" inherited={defaults['--he-btn-py']} value={get(['buttons', 'paddingY'])} onChange={set(['buttons', 'paddingY'])} />
                  <LengthField label="Letter spacing" inherited={defaults['--he-btn-tracking']} value={get(['buttons', 'letterSpacing'])} onChange={set(['buttons', 'letterSpacing'])} />
                  <ChoiceField label="Text transform" value={get(['buttons', 'transform']) as never} inherited={defaults['--he-btn-transform']} options={TRANSFORM_OPTIONS} onChange={set(['buttons', 'transform'])} />
                </div>
              </Panel>

              {/* 3.13 — the same three, per screen tier; each empty field keeps the wider tier's. */}
              <Panel title="On smaller screens">
                {(['laptop', 'tablet', 'mobile'] as const).map((tier) => (
                  <div key={tier} className="mb-4 grid gap-4 sm:grid-cols-3 last:mb-0">
                    <LengthField label={`${TIER_LABELS[tier]} — horizontal padding`} value={get(['buttons', tier, 'paddingX'])} emptyLabel="as above" onChange={set(['buttons', tier, 'paddingX'])} />
                    <LengthField label={`${TIER_LABELS[tier]} — vertical padding`} value={get(['buttons', tier, 'paddingY'])} emptyLabel="as above" onChange={set(['buttons', tier, 'paddingY'])} />
                    <LengthField label={`${TIER_LABELS[tier]} — font size`} value={get(['buttons', tier, 'fontSize'])} emptyLabel="as above" onChange={set(['buttons', tier, 'fontSize'])} />
                  </div>
                ))}
              </Panel>

              {BUTTON_VARIANTS.map((variant: ButtonVariant) => (
                <Panel key={variant} title={BUTTON_VARIANT_LABELS[variant]}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ColorField label="Background" value={get(['buttons', variant, 'background'])} onChange={set(['buttons', variant, 'background'])} />
                    <ColorField label="Text" value={get(['buttons', variant, 'text'])} onChange={set(['buttons', variant, 'text'])} />
                    <ColorField label="Border" value={get(['buttons', variant, 'border'])} onChange={set(['buttons', variant, 'border'])} />
                    <LengthField label="Border width" hint="separate from the colour so the size never shifts by surprise" placeholder={variant === 'outline' ? '2px' : '0px'} value={get(['buttons', variant, 'borderWidth'])} onChange={set(['buttons', variant, 'borderWidth'])} />
                    <ColorField label="Background (hover)" value={get(['buttons', variant, 'hoverBackground'])} onChange={set(['buttons', variant, 'hoverBackground'])} />
                    <ColorField label="Text (hover)" value={get(['buttons', variant, 'hoverText'])} onChange={set(['buttons', variant, 'hoverText'])} />
                    <ColorField label="Border (hover)" value={get(['buttons', variant, 'hoverBorder'])} onChange={set(['buttons', variant, 'hoverBorder'])} />
                    <ColorField label="Arrow" value={get(['buttons', variant, 'arrow'])} placeholder="the label’s colour" onChange={set(['buttons', variant, 'arrow'])} />
                  </div>
                </Panel>
              ))}

              <ButtonExtrasPanel theme={theme} set={set} />
            </>
          )}

          {tab === 'Shape' && (
            <>
              <ShapePanel theme={theme} set={set} />
              <PanelSettingsPanel theme={theme} set={set} />
            </>
          )}

          {tab === 'Layout' && (
            <>
            <Panel title="Page structure">
              <div className="grid gap-4 sm:grid-cols-2">
                <LengthField label="Container width" hint="the standard content column" placeholder="1200px" value={get(['layout', 'containerWidth'])} onChange={set(['layout', 'containerWidth'])} />
                <LengthField label="Container width — desktop" hint="1440px and below" emptyLabel="as above" value={get(['layout', 'containerWidthLaptop'])} onChange={set(['layout', 'containerWidthLaptop'])} />
                <LengthField label="Container width — tablet" hint="1024px and below" emptyLabel="as above" value={get(['layout', 'containerWidthTablet'])} onChange={set(['layout', 'containerWidthTablet'])} />
                <LengthField label="Container width — phones" hint="768px and below; 100% is the full screen less the phones’ side padding" emptyLabel="as above" value={get(['layout', 'containerWidthMobile'])} onChange={set(['layout', 'containerWidthMobile'])} />
                <LengthField label="Gutter" hint="side padding at the widest breakpoint" placeholder="48px" value={get(['layout', 'gutter'])} onChange={set(['layout', 'gutter'])} />
                <LengthField label="Corner radius" hint="cards, panels and media" placeholder="0px" value={get(['layout', 'radius'])} onChange={set(['layout', 'radius'])} />
                <LengthField label="Section heading width" hint="how far a section’s heading runs before it wraps" placeholder="each block’s own" value={get(['layout', 'titleWidth'])} onChange={set(['layout', 'titleWidth'])} />
                <Field label="Headings wrap">
                  <Select value={theme.layout?.titleWrap ?? ''} onChange={(e) => setTheme((c) => setIn(c, ['layout', 'titleWrap'], e.target.value || undefined))}>
                    <option value="">Balanced across their lines</option>
                    <option value="wrap">Filling each line first</option>
                  </Select>
                </Field>
                <LengthField label="Space above a section’s introduction" hint="under its heading" placeholder="16px" value={get(['layout', 'introGap'])} onChange={set(['layout', 'introGap'])} />
                <LengthField label="Introduction width" placeholder="62ch" value={get(['layout', 'introWidth'])} onChange={set(['layout', 'introWidth'])} />
                <LengthField label="Space under an eyebrow" hint="before its heading" emptyLabel="each block’s own (28px)" value={get(['layout', 'eyebrowGap'])} onChange={set(['layout', 'eyebrowGap'])} />
                {/* 3.36 */}
                <div>
                  <LengthField
                    label="Space under a heading, at least"
                    hint="before paragraph text right after it; a larger space stays"
                    emptyLabel="each part’s own"
                    value={theme.layout?.headingSpace?.min}
                    onChange={(value) => setTheme((c) => setIn(c, ['layout', 'headingSpace'], typeof value === 'string' && value.trim() ? { min: value.trim(), at: c.layout?.headingSpace?.at ?? ['base', 'laptop', 'tablet', 'mobile'] } : undefined))}
                  />
                  {theme.layout?.headingSpace?.min ? (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ash" role="group" aria-label="Screens the space under a heading applies to">
                      {(['base', 'laptop', 'tablet', 'mobile'] as const).map((tier) => (
                        <label key={tier} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-flare"
                            checked={theme.layout?.headingSpace?.at.includes(tier) ?? false}
                            onChange={(e) =>
                              setTheme((c) => {
                                const now = c.layout?.headingSpace;
                                if (!now) return c;
                                const at = e.target.checked ? [...new Set([...now.at, tier])] : now.at.filter((t) => t !== tier);
                                return setIn(c, ['layout', 'headingSpace'], { ...now, at: (['base', 'laptop', 'tablet', 'mobile'] as const).filter((t) => at.includes(t)) });
                              })
                            }
                          />
                          {{ base: 'Wide screens', laptop: 'Laptops', tablet: 'Tablets', mobile: 'Phones' }[tier]}
                        </label>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
              <label className="mt-4 flex items-center gap-2.5 text-[14px] text-ash">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-flare"
                  checked={theme.layout?.sectionRules !== false}
                  onChange={(e) => set(['layout', 'sectionRules'])(e.target.checked ? undefined : false)}
                />
                A thin line under each section and above the footer
              </label>
              <label className="flex items-center gap-2.5 text-[14px] text-ash">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-flare"
                  checked={theme.layout?.nestedFlush === true}
                  onChange={(e) => set(['layout', 'nestedFlush'])(e.target.checked || undefined)}
                />
                Blocks inside a row’s columns without their own space above and below (and sliders start at the column’s edge)
              </label>
              {/* 3.28 */}
              <label className="flex items-center gap-2.5 text-[14px] text-ash">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-flare"
                  checked={theme.layout?.proseTop === 'heading'}
                  onChange={(e) => set(['layout', 'proseTop'])(e.target.checked ? 'heading' : undefined)}
                />
                The Text block’s words start at the top when it has no heading (no space of its own above them)
              </label>
            </Panel>

            {/* 3.15 — the phone layout; a section's own spacing in its Design tab still wins. */}
            <Panel title="On phones (768px and below)">
              <div className="grid gap-4 sm:grid-cols-3">
                <LengthField label="Side padding" hint="from the screen’s edges to the content" placeholder="20px" value={get(['layout', 'gutterMobile'])} onChange={set(['layout', 'gutterMobile'])} />
                <LengthField label="Space between sections" hint="replaces the sections’ own; boxed sections keep the room inside" emptyLabel="each section’s own" value={get(['layout', 'sectionGapMobile'])} onChange={set(['layout', 'sectionGapMobile'])} />
                <LengthField label="Space under the first section" hint="the hero; empty is the space between sections" emptyLabel="as between sections" value={get(['layout', 'firstGapMobile'])} onChange={set(['layout', 'firstGapMobile'])} />
                <LengthField label="Space between a section’s parts" hint="heading, introduction, list, and between cards" emptyLabel="each block’s own" value={get(['layout', 'itemGapMobile'])} onChange={set(['layout', 'itemGapMobile'])} />
              </div>
            </Panel>

            {/* Site-wide versions of two controls each block also has in its
                own Design tab, which override these. */}
            <Panel title="Spacing and motion">
              <p className="m-0 mb-4 text-[13px] leading-relaxed text-ash">
                Empty leaves every block with the spacing and timing it was drawn with — those differ
                between blocks on purpose. Setting one here changes all of them; a single block can
                still override it in its own Design tab.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <LengthField
                  label="Space between items"
                  hint="cards, tiles, list entries — not the spacing inside them"
                  value={get(['gap'])}
                  emptyLabel="each block's own"
                  onChange={set(['gap'])}
                />
                <LengthField label="Space between items on tablets" value={get(['gapTablet'])} emptyLabel="as above" onChange={set(['gapTablet'])} />
                <LengthField label="Space between items on phones" value={get(['gapMobile'])} emptyLabel="as on tablets" onChange={set(['gapMobile'])} />
                <Field label="Animation speed" hint="1 is normal; 0.5 is twice as fast">
                  <Select
                    value={theme.motion === undefined ? '' : String(theme.motion)}
                    onChange={(e) =>
                      setTheme((c) => ({ ...c, motion: e.target.value === '' ? undefined : Number(e.target.value) }))
                    }
                  >
                    <option value="">Normal</option>
                    <option value="0">Off — no animation anywhere</option>
                    <option value="0.5">Twice as fast</option>
                    <option value="0.75">A little faster</option>
                    <option value="1.5">A little slower</option>
                    <option value="2">Twice as slow</option>
                  </Select>
                </Field>
                <Field label="Every section enters with" hint="plays once as it scrolls into view; a section can choose its own, or none">
                  <Select
                    value={theme.reveal ?? ''}
                    onChange={(e) => setTheme((c) => ({ ...c, reveal: (e.target.value || undefined) as typeof c.reveal }))}
                  >
                    <option value="">Nothing — only sections that choose one</option>
                    <option value="fade">Fade in</option>
                    <option value="rise">Fade in and rise</option>
                    <option value="zoom">Zoom in</option>
                    <option value="left">Slide in from the left</option>
                    <option value="right">Slide in from the right</option>
                    <option value="blur">Blur in</option>
                    <option value="fadeSlow">Slow fade</option>
                  </Select>
                </Field>
              </div>
              {theme.reveal && (
                <label className="mt-4 flex items-center gap-2.5 text-[14px] text-ash">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-flare"
                    checked={theme.revealItems === true}
                    onChange={(e) => setTheme((c) => ({ ...c, revealItems: e.target.checked || undefined }))}
                  />
                  Each part enters on its own — headings, text, cards, list items, pictures and buttons, one after another
                </label>
              )}
              {/* 3.33 */}
              {theme.reveal && (
                <label className="mt-2 flex items-center gap-2.5 text-[14px] text-ash">
                  <input type="checkbox" className="h-4 w-4 accent-flare" checked={theme.revealFooter === true} onChange={(e) => setTheme((c) => ({ ...c, revealFooter: e.target.checked || undefined }))} />
                  The footer enters too
                </label>
              )}
              {/* 3.28 — how every entrance moves, the site's and each section's. */}
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <LengthField label="A rise travels" placeholder="e.g. 32px" emptyLabel="as drawn (28–36px)" value={get(['entrance', 'distance'])} onChange={set(['entrance', 'distance'])} />
                <Field label="Takes" hint="ms — empty keeps 700–800">
                  <Input type="number" min={0} max={3000} value={theme.entrance?.duration ?? ''} onChange={(e) => set(['entrance', 'duration'])(e.target.value === '' ? undefined : Math.min(3000, Math.max(0, Math.round(Number(e.target.value)) || 0)))} />
                </Field>
                <ChoiceField
                  label="Easing"
                  value={theme.entrance?.easing}
                  inherited="soft"
                  options={[
                    { value: 'soft', label: 'Soft landing' },
                    { value: 'ease', label: 'Ease' },
                    { value: 'easeOut', label: 'Ease out' },
                    { value: 'easeInOut', label: 'Ease in and out' },
                    { value: 'linear', label: 'Even' },
                  ]}
                  onChange={set(['entrance', 'easing'])}
                />
                <Field label="Starts when it reaches" hint="% of the screen’s height — empty is about 92">
                  <Input type="number" min={50} max={100} value={theme.entrance?.start ?? ''} onChange={(e) => set(['entrance', 'start'])(e.target.value === '' ? undefined : Math.min(100, Math.max(50, Math.round(Number(e.target.value)) || 50)))} />
                </Field>
                <Field label="Slow fade takes" hint="ms — empty is 1000">
                  <Input type="number" min={0} max={5000} value={theme.entrance?.slowDuration ?? ''} onChange={(e) => set(['entrance', 'slowDuration'])(e.target.value === '' ? undefined : Math.min(5000, Math.max(0, Math.round(Number(e.target.value)) || 0)))} />
                </Field>
                <label className="flex items-center gap-2.5 self-end pb-2 text-[14px] text-ash">
                  <input type="checkbox" className="h-4 w-4 accent-flare" checked={theme.entrance?.replay === true} onChange={(e) => set(['entrance', 'replay'])(e.target.checked || undefined)} />
                  Plays again each time it comes back into view
                </label>
              </div>
            </Panel>
            </>
          )}

          {tab === 'Brand' && (
            <Panel title="Logo and favicon">
              <div className="grid gap-4 sm:grid-cols-2">
                <ChoiceField
                  label="Logo"
                  hint="the built-in placeholder mark, or an uploaded image"
                  value={theme.brand?.logoType}
                  options={[
                    { value: 'mark', label: 'Built-in mark' },
                    { value: 'image', label: 'Uploaded image' },
                  ]}
                  onChange={set(['brand', 'logoType'])}
                />
                <Field label="Wordmark text" hint="shown beside the built-in mark">
                  <Input
                    value={theme.brand?.wordmark ?? ''}
                    placeholder="Defaults to the site name"
                    onChange={(e) => setTheme((c) => setIn(c, ['brand', 'wordmark'], e.target.value || undefined))}
                  />
                </Field>
                <LengthField label="Logo height" placeholder="32px" value={get(['brand', 'logoHeight'])} onChange={set(['brand', 'logoHeight'])} />
                <LengthField label="Logo height (mobile)" placeholder="32px" value={get(['brand', 'logoHeightMobile'])} onChange={set(['brand', 'logoHeightMobile'])} />
              </div>

              <div className="mt-5 space-y-4 border-t-2 border-hairline pt-5">
                <MediaField label="Logo image" value={theme.brand?.logoUrl} onPick={() => setPicking('logo')} onClear={() => setTheme((c) => setIn(c, ['brand', 'logoUrl'], undefined))} />
                <MediaField label="Logo image (mobile)" value={theme.brand?.logoMobileUrl} onPick={() => setPicking('logoMobile')} onClear={() => setTheme((c) => setIn(c, ['brand', 'logoMobileUrl'], undefined))} />
                <MediaField label="Favicon" value={theme.brand?.faviconUrl} onPick={() => setPicking('favicon')} onClear={() => setTheme((c) => setIn(c, ['brand', 'faviconUrl'], undefined))} />
              </div>

              <label className="mt-5 flex items-center gap-2.5 text-[14px] text-ash">
                <input
                  type="checkbox"
                  checked={theme.brand?.showWordmark !== false}
                  onChange={(e) => setTheme((c) => setIn(c, ['brand', 'showWordmark'], e.target.checked ? undefined : false))}
                  className="h-4 w-4 accent-flare"
                />
                Show the wordmark beside the mark
              </label>
            </Panel>
          )}

          {tab === 'Header & menus' && (
            <>
              <Panel title="Header">
                <div className="space-y-5">
                  <VariantPicker<HeaderVariant>
                    label="Layout"
                    value={theme.chrome?.header?.variant}
                    fallback="classic"
                    options={HEADER_VARIANT_LABELS}
                    wireframes={HEADER_WIREFRAMES}
                    onChange={set(['chrome', 'header', 'variant'])}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ChoiceField
                      label="Switch to the menu button at"
                      hint="the widest screen that shows it"
                      value={theme.chrome?.header?.collapseAt}
                      options={[
                        { value: 'laptop', label: 'Desktop — 1440px and below' },
                        { value: 'tablet', label: 'Tablet — 1024px and below (default)' },
                        { value: 'mobile', label: 'Mobile — 768px and below' },
                      ]}
                      onChange={set(['chrome', 'header', 'collapseAt'])}
                    />
                    <Field label="Menu button label" hint="shown by the centred and pill headers">
                      <Input
                        value={theme.chrome?.header?.menuLabel ?? ''}
                        placeholder="Menu"
                        maxLength={20}
                        onChange={(e) => set(['chrome', 'header', 'menuLabel'])(e.target.value || undefined)}
                      />
                    </Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Toggle label="Stick to the top while scrolling" value={theme.chrome?.header?.sticky} fallback onChange={set(['chrome', 'header', 'sticky'])} />
                    {theme.chrome?.header?.variant === 'notch' && (
                      <Toggle label="Notch header: stay at the top on phones while scrolling" value={theme.chrome?.header?.stickyMobile} onChange={set(['chrome', 'header', 'stickyMobile'])} />
                    )}
                    {theme.chrome?.header?.variant === 'notch' && (
                      <Toggle label="Notch header: stay at the top on wider screens while scrolling" value={theme.chrome?.header?.stickyDesktop} onChange={set(['chrome', 'header', 'stickyDesktop'])} />
                    )}
                    <Toggle label="Transparent over a full-width hero" value={theme.chrome?.header?.overlay} onChange={set(['chrome', 'header', 'overlay'])} />
                    <Toggle label="Show a search control" value={theme.chrome?.header?.search} onChange={set(['chrome', 'header', 'search'])} />
                    <Toggle label="Keep the header button on phones" value={theme.chrome?.header?.ctaOnMobile} onChange={set(['chrome', 'header', 'ctaOnMobile'])} />
                  </div>
                  {theme.chrome?.header?.variant === 'rail' && (
                    <ChoiceField
                      label="Menu button on the rail"
                      value={theme.chrome?.header?.railButton}
                      options={[
                        { value: 'top', label: 'At the top (default)' },
                        { value: 'center', label: 'In the middle' },
                      ]}
                      onChange={set(['chrome', 'header', 'railButton'])}
                    />
                  )}
                  {(theme.chrome?.header?.variant === 'sidebar' || theme.chrome?.header?.variant === 'rail') && (
                    <p className="m-0 text-[12px] text-smoke">
                      The sidebar and the rail sit beside the page from 1024px up; smaller screens get a top bar with the
                      menu button. Neither turns transparent, and the sidebar&apos;s dropdowns always open beside it.
                    </p>
                  )}
                  <p className="m-0 text-[12px] text-smoke">
                    The transparent header only turns transparent over a hero that runs to the top of the page; everywhere
                    else it stays solid.
                  </p>
                </div>
              </Panel>

              <HeaderExtrasPanel chrome={theme.chrome} set={set} />
              <HeaderDetailsPanel chrome={theme.chrome} set={set} />

              <NavTypePanel theme={theme} set={set} />
              <LanguagesPanel chrome={theme.chrome} set={set} />

              <Panel title="Desktop dropdowns">
                <VariantPicker<MegaVariant>
                  label="What a menu link with sub-items opens"
                  value={theme.chrome?.megaMenu}
                  fallback="compact"
                  options={MEGA_VARIANT_LABELS}
                  wireframes={MEGA_WIREFRAMES}
                  onChange={set(['chrome', 'megaMenu'])}
                />
                <p className="m-0 mt-3 text-[12px] text-smoke">
                  Sub-items with an image become cards; give sub-items a group in Menus to gather them under headings.
                </p>
              </Panel>

              <Panel title="Menu button">
                <div className="space-y-5">
                  <VariantPicker<MobileMenuVariant>
                    label="What the menu button opens"
                    value={theme.chrome?.mobileMenu?.variant}
                    fallback="drilldown"
                    options={MOBILE_MENU_LABELS}
                    wireframes={MOBILE_MENU_WIREFRAMES}
                    onChange={set(['chrome', 'mobileMenu', 'variant'])}
                  />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <ChoiceField
                      label="Drawer side"
                      value={theme.chrome?.mobileMenu?.side}
                      options={[
                        { value: 'right', label: 'Right (default)' },
                        { value: 'left', label: 'Left' },
                      ]}
                      onChange={set(['chrome', 'mobileMenu', 'side'])}
                    />
                    <ChoiceField
                      label="Alignment"
                      value={theme.chrome?.mobileMenu?.align}
                      options={[
                        { value: 'left', label: 'Left (default)' },
                        { value: 'center', label: 'Centred' },
                      ]}
                      onChange={set(['chrome', 'mobileMenu', 'align'])}
                    />
                    <ChoiceField
                      label="Buttons sit"
                      value={theme.chrome?.mobileMenu?.ctaPosition}
                      options={[
                        { value: 'top', label: 'At the top (default)' },
                        { value: 'bottom', label: 'Pinned to the bottom' },
                        { value: 'off', label: 'Not in the menu' },
                      ]}
                      onChange={set(['chrome', 'mobileMenu', 'ctaPosition'])}
                    />
                  </div>
                  <Toggle label="Large menu type" value={theme.chrome?.mobileMenu?.largeType} onChange={set(['chrome', 'mobileMenu', 'largeType'])} />
                  {/* 3.17 */}
                  <Toggle
                    label="The close button where the menu button was, the logo where the header has it"
                    value={theme.chrome?.mobileMenu?.closeAtToggle}
                    onChange={set(['chrome', 'mobileMenu', 'closeAtToggle'])}
                  />
                  <ChoiceField
                    label="Service links in the menu"
                    value={theme.chrome?.mobileMenu?.servicesLook}
                    options={[
                      { value: 'list', label: 'Small grey list (default)' },
                      { value: 'rows', label: 'In the menu’s own type, white' },
                    ]}
                    onChange={set(['chrome', 'mobileMenu', 'servicesLook'])}
                  />
                </div>
              </Panel>

              <MenuExtrasPanel chrome={theme.chrome} set={set} />
              <PhoneMenuPanel chrome={theme.chrome} set={set} />
              <MenuDetailsPanel chrome={theme.chrome} set={set} />

              <Panel title="Announcement ribbon">
                <div className="space-y-4">
                  <Toggle label="Show an announcement above the header" value={theme.chrome?.announcement?.enabled} onChange={set(['chrome', 'announcement', 'enabled'])} />
                  <Field label="Text">
                    <Input
                      value={theme.chrome?.announcement?.text ?? ''}
                      maxLength={160}
                      onChange={(e) => set(['chrome', 'announcement', 'text'])(e.target.value || undefined)}
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Link label">
                      <Input
                        value={theme.chrome?.announcement?.linkLabel ?? ''}
                        placeholder="Learn more"
                        maxLength={40}
                        onChange={(e) => set(['chrome', 'announcement', 'linkLabel'])(e.target.value || undefined)}
                      />
                    </Field>
                    <Field
                      label="Link"
                      error={
                        theme.chrome?.announcement?.href && !isSafeHref(theme.chrome.announcement.href)
                          ? 'Use a path like /offers or a full https:// URL.'
                          : undefined
                      }
                    >
                      <Input
                        value={theme.chrome?.announcement?.href ?? ''}
                        placeholder="/offers"
                        spellCheck={false}
                        onChange={(e) => set(['chrome', 'announcement', 'href'])(e.target.value.trim() || undefined)}
                      />
                    </Field>
                  </div>
                  <Toggle label="Visitors can dismiss it" value={theme.chrome?.announcement?.dismissible} fallback onChange={set(['chrome', 'announcement', 'dismissible'])} />
                </div>
              </Panel>
            </>
          )}

          {tab === 'Footer' && (
            <>
            <Panel title="Footer">
              <div className="space-y-5">
                <VariantPicker<FooterVariant>
                  label="Layout"
                  value={theme.chrome?.footer?.variant}
                  fallback="sitemap"
                  options={FOOTER_VARIANT_LABELS}
                  wireframes={FOOTER_WIREFRAMES}
                  onChange={set(['chrome', 'footer', 'variant'])}
                />
                <Toggle label='Show a "Share this page" chip (inset card footer)' value={theme.chrome?.footer?.shareChip} onChange={set(['chrome', 'footer', 'shareChip'])} />
                <p className="m-0 text-[12px] text-smoke">
                  Columns, social links and the address are edited in Menus; the name, tagline and email in Settings.
                </p>
              </div>
            </Panel>
            <FooterExtrasPanel chrome={theme.chrome} set={set} />
            <FooterDetailsPanel chrome={theme.chrome} set={set} />
            </>
          )}

          {tab === 'Blog' && (
            <>
              <Panel title="Post lists">
                <div className="space-y-5">
                  <VariantPicker<BlogIndexLayout>
                    label="How the blog, category and research pages list posts"
                    value={theme.blog?.index}
                    fallback="grid"
                    options={BLOG_INDEX_LABELS}
                    wireframes={BLOG_INDEX_WIREFRAMES}
                    onChange={set(['blog', 'index'])}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ChoiceField
                      label="Show"
                      hint="every layout except the card grid"
                      value={theme.blog?.pagination}
                      options={[
                        { value: 'none', label: 'All at once (default)' },
                        { value: 'more', label: 'A few, then “Show more”' },
                        { value: 'pages', label: 'A page at a time, numbered' },
                      ]}
                      onChange={set(['blog', 'pagination'])}
                    />
                    <Field label="Posts per page" hint="when shown a few at a time">
                      <Input
                        type="number"
                        min={2}
                        max={24}
                        placeholder="9"
                        value={theme.blog?.perPage ?? ''}
                        onChange={(e) =>
                          set(['blog', 'perPage'])(e.target.value === '' ? undefined : Math.min(24, Math.max(2, Math.round(Number(e.target.value) || 2))))
                        }
                      />
                    </Field>
                  </div>
                  <p className="m-0 text-[12px] text-smoke">
                    A Blog page built in Pages keeps its own blocks. This sets the list on the blog when there is no such
                    page, and on every category and research page.
                  </p>
                </div>
              </Panel>
              <Panel title="Archive pages">
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Posts per archive page"
                      hint="each page is its own address — /blog/page/2 — rendered on the server"
                    >
                      <Input
                        type="number"
                        min={1}
                        max={MAX_ARCHIVE_PER_PAGE}
                        placeholder={`${LEGACY_INDEX_PER_PAGE} on the blog, ${LEGACY_ARCHIVE_PER_PAGE} elsewhere`}
                        value={theme.blog?.archivePerPage ?? ''}
                        onChange={(e) =>
                          set(['blog', 'archivePerPage'])(
                            e.target.value === ''
                              ? undefined
                              : Math.min(MAX_ARCHIVE_PER_PAGE, Math.max(1, Math.round(Number(e.target.value) || 1))),
                          )
                        }
                      />
                    </Field>
                    <Field label="Posts per category page" hint="empty follows the archive setting">
                      <Input
                        type="number"
                        min={1}
                        max={MAX_ARCHIVE_PER_PAGE}
                        placeholder="as above"
                        value={theme.blog?.categoryPerPage ?? ''}
                        onChange={(e) =>
                          set(['blog', 'categoryPerPage'])(
                            e.target.value === '' ? undefined : Math.min(MAX_ARCHIVE_PER_PAGE, Math.max(1, Math.round(Number(e.target.value) || 1))),
                          )
                        }
                      />
                    </Field>
                    <ChoiceField
                      label="Page numbers"
                      value={theme.pager?.shape}
                      inherited="circle"
                      options={[
                        { value: 'circle', label: 'Circles' },
                        { value: 'square', label: 'Rounded squares' },
                      ]}
                      onChange={set(['pager', 'shape'])}
                    />
                    <ChoiceField
                      label="Page numbers’ face"
                      value={theme.pager?.font}
                      inherited="mono"
                      options={[
                        { value: 'mono', label: 'The labels’ mono' },
                        { value: 'body', label: 'The text’s' },
                      ]}
                      onChange={set(['pager', 'font'])}
                    />
                    <ColorField label="The current page — fill" value={get(['pager', 'activeBackground'])} onChange={set(['pager', 'activeBackground'])} />
                    <ColorField label="The current page — number" value={get(['pager', 'activeText'])} onChange={set(['pager', 'activeText'])} />
                    <ColorField label="Page numbers’ edge" value={get(['pager', 'border'])} onChange={set(['pager', 'border'])} />
                    <ChoiceField
                      label="Links to the other pages"
                      value={theme.blog?.archivePager}
                      options={ARCHIVE_PAGERS.map((value) => ({
                        value,
                        label: `${ARCHIVE_PAGER_LABELS[value]}${value === 'numbers' ? ' (default)' : ''}`,
                      }))}
                      onChange={set(['blog', 'archivePager'])}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-[13px] text-ash">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-flare"
                      checked={theme.blog?.resultCount === true}
                      onChange={(e) => set(['blog', 'resultCount'])(e.target.checked ? true : undefined)}
                    />
                    Say how many there are — “Showing 1–12 of 110 results”
                  </label>
                  <p className="m-0 text-[12px] text-smoke">
                    “Load more” is a link to the next page with a script on top, so it works without one. Where the blog
                    lives, and what the page word is, are under Permalinks.
                  </p>
                </div>
              </Panel>
              <Panel title="Single post">
                <VariantPicker<BlogPostLayout>
                  label="How a post opens"
                  value={theme.blog?.post}
                  fallback="standard"
                  options={BLOG_POST_LABELS}
                  wireframes={BLOG_POST_WIREFRAMES}
                  onChange={set(['blog', 'post'])}
                />
                <p className="m-0 mt-3 text-[12px] text-smoke">A post without a cover image always uses the standard layout.</p>
                <label className="mt-4 flex items-center gap-2 text-[13px] text-ash">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-flare"
                    checked={theme.blog?.progress === true}
                    onChange={(e) => set(['blog', 'progress'])(e.target.checked ? true : undefined)}
                  />
                  Show a reading-progress bar across the top of the screen on posts
                </label>
              </Panel>
              <PostFeaturesPanel blog={theme.blog} set={set} />
              <ArchiveFeaturesPanel blog={theme.blog} set={set} />
              <BlogDetailsPanel blog={theme.blog} set={set} />
            </>
          )}

          {/* 3.29 */}
          {tab === 'Careers' && <CareersPanel careers={theme.careers} set={set} />}

          {tab === 'Motion' && (
            <>
              <MotionExtrasPanel chrome={theme.chrome} set={set} />
              <MotionDetailsPanel chrome={theme.chrome} set={set} />
            </>
          )}

          {tab === 'Site-wide' && (
            <>
              <Panel title="Visitor controls">
                <div className="space-y-3">
                  <Toggle label="Back-to-top button" value={theme.chrome?.backToTop} onChange={set(['chrome', 'backToTop'])} />
                  <Toggle label="Reduce-motion switch in the footer" value={theme.chrome?.motionToggle} onChange={set(['chrome', 'motionToggle'])} />
                  <Toggle label="Let visitors switch to the alternate colours" value={theme.chrome?.themeToggle} onChange={set(['chrome', 'themeToggle'])} />
                </div>
              </Panel>

              {/* Always offered since 2.19: a page or a section can use it without the visitor switch. */}
              {(
                <>
                <Panel title="Alternate colours">
                  <p className="m-0 mb-4 text-[13px] text-smoke">
                    A second palette — usually a light version of a dark site, or the reverse. The visitor switch changes to
                    it; a page, a post, a project or a section can use it on its own. Anything left empty keeps the main
                    palette.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ColorField label="Page background" value={get(['colorsAlt', 'background'])} onChange={set(['colorsAlt', 'background'])} />
                    <ColorField label="Raised surface" value={get(['colorsAlt', 'surface'])} onChange={set(['colorsAlt', 'surface'])} />
                    <ColorField label="Third surface" value={get(['colorsAlt', 'surfaceRaised'])} onChange={set(['colorsAlt', 'surfaceRaised'])} />
                    <ColorField label="Primary text" value={get(['colorsAlt', 'textPrimary'])} onChange={set(['colorsAlt', 'textPrimary'])} />
                    <ColorField label="Body text" value={get(['colorsAlt', 'textBody'])} onChange={set(['colorsAlt', 'textBody'])} />
                    <ColorField label="Muted text" value={get(['colorsAlt', 'textMuted'])} onChange={set(['colorsAlt', 'textMuted'])} />
                    <ColorField label="Primary accent" value={get(['colorsAlt', 'primary'])} onChange={set(['colorsAlt', 'primary'])} />
                    <ColorField label="Hairline" value={get(['colorsAlt', 'hairline'])} onChange={set(['colorsAlt', 'hairline'])} />
                    <ColorField label="Rule" value={get(['colorsAlt', 'rule'])} onChange={set(['colorsAlt', 'rule'])} />
                    <ColorField label="Accent, hovered" value={get(['colorsAlt', 'primaryHover'])} onChange={set(['colorsAlt', 'primaryHover'])} />
                    <ColorField label="Soft accent" value={get(['colorsAlt', 'primarySoft'])} onChange={set(['colorsAlt', 'primarySoft'])} />
                    <ColorField label="Links" value={get(['colorsAlt', 'link'])} onChange={set(['colorsAlt', 'link'])} />
                    <ColorField label="Links, hovered" value={get(['colorsAlt', 'linkHover'])} onChange={set(['colorsAlt', 'linkHover'])} />
                    <ColorField label="Selected text" value={get(['colorsAlt', 'selection'])} onChange={set(['colorsAlt', 'selection'])} />
                  </div>
                </Panel>
                <Panel title="Second alternate colours">
                  <p className="m-0 mb-4 text-[13px] text-smoke">
                    3.22 — a third palette for a page, a post, a project or a section (not the visitor switch), so a light
                    section and a black project page can each have their own. Anything left empty keeps the main palette.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ColorField label="Page background" value={get(['colorsAlt2', 'background'])} onChange={set(['colorsAlt2', 'background'])} />
                    <ColorField label="Raised surface" value={get(['colorsAlt2', 'surface'])} onChange={set(['colorsAlt2', 'surface'])} />
                    <ColorField label="Third surface" value={get(['colorsAlt2', 'surfaceRaised'])} onChange={set(['colorsAlt2', 'surfaceRaised'])} />
                    <ColorField label="Primary text" value={get(['colorsAlt2', 'textPrimary'])} onChange={set(['colorsAlt2', 'textPrimary'])} />
                    <ColorField label="Body text" value={get(['colorsAlt2', 'textBody'])} onChange={set(['colorsAlt2', 'textBody'])} />
                    <ColorField label="Muted text" value={get(['colorsAlt2', 'textMuted'])} onChange={set(['colorsAlt2', 'textMuted'])} />
                    <ColorField label="Primary accent" value={get(['colorsAlt2', 'primary'])} onChange={set(['colorsAlt2', 'primary'])} />
                    <ColorField label="Hairline" value={get(['colorsAlt2', 'hairline'])} onChange={set(['colorsAlt2', 'hairline'])} />
                    <ColorField label="Rule" value={get(['colorsAlt2', 'rule'])} onChange={set(['colorsAlt2', 'rule'])} />
                    <ColorField label="Accent, hovered" value={get(['colorsAlt2', 'primaryHover'])} onChange={set(['colorsAlt2', 'primaryHover'])} />
                    <ColorField label="Soft accent" value={get(['colorsAlt2', 'primarySoft'])} onChange={set(['colorsAlt2', 'primarySoft'])} />
                    <ColorField label="Links" value={get(['colorsAlt2', 'link'])} onChange={set(['colorsAlt2', 'link'])} />
                    <ColorField label="Links, hovered" value={get(['colorsAlt2', 'linkHover'])} onChange={set(['colorsAlt2', 'linkHover'])} />
                    <ColorField label="Selected text" value={get(['colorsAlt2', 'selection'])} onChange={set(['colorsAlt2', 'selection'])} />
                  </div>
                </Panel>
                </>
              )}

              <Panel title="Region suggestion bar">
                <div className="space-y-4">
                  <Toggle label="Suggest another regional or language site" value={theme.chrome?.regionBar?.enabled} onChange={set(['chrome', 'regionBar', 'enabled'])} />
                  <Field label="Message">
                    <Input
                      value={theme.chrome?.regionBar?.message ?? ''}
                      maxLength={200}
                      placeholder="You are visiting our international site. Choose your region for local information."
                      onChange={(e) => set(['chrome', 'regionBar', 'message'])(e.target.value || undefined)}
                    />
                  </Field>
                  <Field label="Button label">
                    <Input
                      value={theme.chrome?.regionBar?.buttonLabel ?? ''}
                      placeholder="Continue"
                      maxLength={30}
                      onChange={(e) => set(['chrome', 'regionBar', 'buttonLabel'])(e.target.value || undefined)}
                    />
                  </Field>
                  <div>
                    <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-smoke">Regions</div>
                    <div className="space-y-2">
                      {(theme.chrome?.regionBar?.options ?? []).map((option, i, all) => (
                        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                          <Input
                            value={option.label}
                            placeholder="United Kingdom"
                            onChange={(e) =>
                              set(['chrome', 'regionBar', 'options'])(all.map((o, j) => (j === i ? { ...o, label: e.target.value } : o)))
                            }
                          />
                          <Input
                            value={option.href}
                            placeholder="https://example.co.uk"
                            spellCheck={false}
                            onChange={(e) =>
                              set(['chrome', 'regionBar', 'options'])(all.map((o, j) => (j === i ? { ...o, href: e.target.value.trim() } : o)))
                            }
                          />
                          <AdminButton
                            variant="ghost"
                            onClick={() => {
                              const next = all.filter((_, j) => j !== i);
                              set(['chrome', 'regionBar', 'options'])(next.length ? next : undefined);
                            }}
                            aria-label={`Remove ${option.label || 'region'}`}
                          >
                            ×
                          </AdminButton>
                        </div>
                      ))}
                    </div>
                    <AdminButton
                      variant="secondary"
                      className="mt-3"
                      onClick={() =>
                        set(['chrome', 'regionBar', 'options'])([...(theme.chrome?.regionBar?.options ?? []), { label: '', href: '' }])
                      }
                    >
                      Add region
                    </AdminButton>
                  </div>
                </div>
              </Panel>
            </>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <Panel title="Preview">
            <style dangerouslySetInnerHTML={{ __html: previewCss }} />
            <div className="he-preview he-site space-y-3 border-2 border-hairline bg-ink p-4">
              <p className="type-eyebrow m-0">Eyebrow label</p>
              <h1 className="m-0">Heading one</h1>
              <h2 className="m-0">Heading two</h2>
              <h3 className="m-0">Heading three</h3>
              <p className="type-lede m-0">The lede paragraph that opens a section.</p>
              <p className="m-0">
                Body copy, the size most of the page is set in, with{' '}
                <span className="text-flare-soft">an inline accent</span>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="he-btn he-btn-primary">Primary</span>
                <span className="he-btn he-btn-outline">Outline</span>
                <span className="he-btn he-btn-ghost">Ghost</span>
              </div>
            </div>
            <p className="m-0 mt-3 text-[12px] text-smoke">
              Base values only — the per-screen overrides apply at real viewport widths.
            </p>
          </Panel>

          {dirty && (
            <div className="mt-4">
              <Alert tone="info">Unsaved changes. Nothing is live until you save.</Alert>
            </div>
          )}
        </aside>
      </div>

      <MediaPicker
        open={picking !== null}
        accept="image"
        onClose={() => setPicking(null)}
        onSelect={(media) => {
          const key = picking === 'favicon' ? 'faviconUrl' : picking === 'logoMobile' ? 'logoMobileUrl' : 'logoUrl';
          setTheme((c) => setIn(c, ['brand', key], media.url));
          setPicking(null);
        }}
      />
    </>
  );
}

function MediaField({
  label,
  value,
  onPick,
  onClear,
}: {
  label: string;
  value: string | undefined;
  onPick: () => void;
  onClear: () => void;
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        {value ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={value} alt="" className="h-10 w-10 shrink-0 border-2 border-hairline bg-ink object-contain p-1" />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-dashed border-hairline text-[10px] text-smoke">
            None
          </span>
        )}
        <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-smoke">{value ?? 'Not set'}</span>
        <AdminButton variant="ghost" onClick={onPick}>
          Choose
        </AdminButton>
        {value && (
          <AdminButton variant="ghost" onClick={onClear}>
            Clear
          </AdminButton>
        )}
      </div>
    </Field>
  );
}

/* 3.38 — a face's missing alphabets drawn from another face (theme.fontFill). */
function FontFill({ fill, onChange }: { fill: Record<string, string> | undefined; onChange: (next: Record<string, string> | undefined) => void }) {
  const entries = Object.entries(fill ?? {});
  const [face, setFace] = useState('');
  const [from, setFrom] = useState('');
  const name = (key: string) => FONT_CATALOGUE.find((f) => f.key === key)?.family ?? key;
  const options = FONT_CATALOGUE.map((f) => (
    <option key={f.key} value={f.key}>
      {f.family} ({f.scripts.join(', ')})
    </option>
  ));
  return (
    <Panel title="A face’s missing alphabets">
      <p className="m-0 mb-4 max-w-[70ch] text-[13px] leading-relaxed text-ash">
        A face without, say, Cyrillic can take those letters from another face, wherever it is used — its own letters stay as they are.
      </p>
      {entries.length > 0 && (
        <ul className="m-0 mb-4 list-none p-0">
          {entries.map(([key, other]) => (
            <li key={key} className="flex items-center gap-3 py-1 text-[13px] text-bone">
              {name(key)} takes the alphabets it lacks from {name(other)}
              <button
                type="button"
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-smoke hover:text-bone"
                onClick={() => {
                  const next = { ...fill };
                  delete next[key];
                  onChange(next);
                }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="The face">
          <Select value={face} onChange={(e) => setFace(e.target.value)}>
            <option value="">Choose…</option>
            {options}
          </Select>
        </Field>
        <Field label="Takes the letters it lacks from">
          <Select value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">Choose…</option>
            {options}
          </Select>
        </Field>
        <div className="self-end pb-1">
          <AdminButton
            type="button"
            disabled={!face || !from || face === from}
            onClick={() => {
              onChange({ ...fill, [face]: from });
              setFace('');
              setFrom('');
            }}
          >
            Add
          </AdminButton>
        </div>
      </div>
    </Panel>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Fonts by language
   ───────────────────────────────────────────────────────────────────────────
   Renders nothing on a site that speaks one language, which is most of them.

   The warnings are the point of the panel. A face that has no Armenian glyphs
   does not fail loudly — the browser substitutes whatever the device has, and
   the page looks *nearly* right, which is how it ships. So the screen says it
   before anybody has to notice it on a phone.
   ═══════════════════════════════════════════════════════════════════════════ */

function LocaleFonts({
  set,
  get,
}: {
  set: (path: Path) => (value: unknown) => void;
  get: (path: Path) => string | undefined;
}) {
  const config = localeConfig();
  if (!config.multilingual) return null;

  const roles = [
    // 3.35 — one face for every text of the language, over the faces the site names one by one.
    ['all', 'Whole language — every text'],
    ['display', 'Headings'],
    ['sans', 'Body text'],
    ['mono', 'Labels'],
  ] as const;

  return (
    <Panel title="Fonts by language">
      <p className="m-0 mb-4 max-w-[70ch] text-[13px] leading-relaxed text-ash">
        The palette and the layout are one design in every language. A typeface is the exception: a face with no
        glyphs for an alphabet is not a design choice being overridden, it is a page falling back to whatever the
        reader&rsquo;s device has. Leave a language blank to use the site&rsquo;s own fonts.
      </p>

      <div className="flex flex-col gap-5">
        {config.locales.map((locale) => {
          const language = localeName(locale);
          return (
            <div key={locale} className="border-t-2 border-hairline pt-4 first:border-t-0 first:pt-0">
              <div className="mb-3 flex items-baseline gap-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-flare">{locale}</span>
                <span className="text-[14px] text-bone">{language}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-smoke">
                  {SCRIPT_LABELS[scriptFor(locale)]}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {roles.map(([role, label]) => {
                  const chosen = get(['localeFonts', locale, role]) as FontKey | undefined;
                  const warning = chosen ? fontWarning(chosen, locale) : null;
                  return (
                    <div key={role}>
                      <ChoiceField
                        label={label}
                        value={chosen}
                        groups={FONT_GROUPS}
                        onChange={set(['localeFonts', locale, role])}
                      />
                      {warning && (
                        <p className="m-0 mt-1.5 border-l-2 border-amber-400 pl-2.5 text-[12px] leading-relaxed text-amber-400">
                          {warningText(warning, language)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* 3.33 — a language with longer words. */}
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ['headingScale', 'Headings’ scale', '1 is as drawn; e.g. 0.85'],
                    ['headingScaleMobile', 'Headings’ scale on phones', 'e.g. 0.7'],
                  ] as const
                ).map(([key, label, hint]) => (
                  <Field key={key} label={label} hint={hint}>
                    <Input type="number" step="0.01" min={0.4} max={1.2} value={(get(['localeTypography', locale, key]) as number | undefined) ?? ''} onChange={(e) => set(['localeTypography', locale, key])(e.target.value === '' ? undefined : Math.min(1.2, Math.max(0.4, Number(e.target.value))))} />
                  </Field>
                ))}
                <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ash">
                  <input type="checkbox" className="h-4 w-4 accent-flare" checked={(get(['localeTypography', locale, 'hyphens']) as unknown) === true} onChange={(e) => set(['localeTypography', locale, 'hyphens'])(e.target.checked || undefined)} />
                  Hyphens at the ends of heading lines
                </label>
                {/* 3.39 */}
                <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ash">
                  <input type="checkbox" className="h-4 w-4 accent-flare" checked={(get(['localeTypography', locale, 'wholeWords']) as unknown) === true} onChange={(e) => set(['localeTypography', locale, 'wholeWords'])(e.target.checked || undefined)} />
                  Whole words: a word too wide for its box is drawn smaller, never cut
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3.39 — whole words in every language. */}
      <label className="mt-5 flex items-center gap-2 text-[13px] text-ash">
        <input type="checkbox" className="h-4 w-4 accent-flare" checked={(get(['wholeWords']) as unknown) === true} onChange={(e) => set(['wholeWords'])(e.target.checked || undefined)} />
        Whole words in every language: headings, labels, titles, buttons and menu links never break inside a word; one too wide for its box is drawn smaller
      </label>

      {/* The engine ships three Latin-only faces, so on a non-Latin site every
          choice above warns until a subset is added. Saying where to add one
          is more use than repeating the warning. */}
      <p className="m-0 mt-5 max-w-[70ch] text-[12px] leading-relaxed text-smoke">
        Adding real coverage means adding a subset file — see{' '}
        <code className="font-mono text-flare-soft">docs/fonts.md</code>.
      </p>
    </Panel>
  );
}
