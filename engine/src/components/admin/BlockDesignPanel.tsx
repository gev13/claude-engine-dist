'use client';

import { useState } from 'react';
import { Field, Input, Select } from '@/components/admin/ui';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { CornerShapeFields } from '@/components/admin/CornerShapeFields';
import { ChoiceField, ColorField, LengthField, PatternField } from '@/components/admin/styleFields';
import { FOCUS } from '@/lib/pictureZoom';
import {
  BACKGROUND_POSITIONS,
  BACKGROUND_SIZES,
  BOX_SIDES,
  BG_POSITION,
  BG_SIZE,
  GRADIENT_ANGLES,
  GRADIENT_STOPS,
  REVEAL_DELAYS,
  SECTION_WIDTHS,
  SECTION_WIDTH_LABELS,
  STYLE_BREAKPOINTS,
  VISIBILITY_TIERS,
  hiddenTiers,
  type BlockStyle,
  type SpacingBox,
  type StyleBreakpoint,
} from '@/lib/blockStyle';
import { TIER_LABELS } from '@/lib/theme';
import { FONT_GROUPS } from '@/lib/fonts';
import { cn } from '@/lib/utils';
import { useBandStyle } from './useBandStyle';

/* The Design panel for one block — the equivalent of WPBakery's Design Options,
   with spacing extended to a value per breakpoint (see docs/builder-model.md).

   Every control writes `undefined` when cleared, and empty objects are pruned,
   so a block that has been opened and left alone stores no style at all. */

type Path = readonly (string | number)[];

function setIn<T>(source: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  const base = (source ?? {}) as Record<string, unknown>;
  const child = setIn(base[head as string], rest, value);

  const next = { ...base };
  if (child === undefined || (typeof child === 'object' && child !== null && !Array.isArray(child) && Object.keys(child).length === 0)) {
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

const TIER_WIDTH = { laptop: 1440, tablet: 1024, mobile: 768 } as const;

const SPACING_TABS = [
  { key: 'base', label: 'All screens' },
  ...STYLE_BREAKPOINTS.map((key) => ({ key, label: `${TIER_LABELS[key]} ≤${TIER_WIDTH[key]}` })),
] as const;

/* Sixty faces: grouped, or the picker stops being a menu. */
const FONT_OPTIONS = FONT_GROUPS;
/** 3.37 — how a role's lines break. */
const WRAP_OPTIONS = [
  { value: 'wrap', label: 'Plainly, as the words fall' },
  { value: 'pretty', label: 'Avoiding a lone last word' },
  { value: 'balance', label: 'Balanced across the lines' },
];
const ALIGN_OPTIONS = (['left', 'center', 'right'] as const).map((value) => ({ value, label: value }));
const WEIGHT_OPTIONS = (['300', '400', '500', '600', '700', '800', '900'] as const).map((value) => ({
  value,
  label: value,
}));

/* Package 3, phase C — the effects every block gets. */
const REVEAL_OPTIONS = [
  { value: 'fade', label: 'Fade in' },
  { value: 'rise', label: 'Rise into place' },
  { value: 'zoom', label: 'Zoom in' },
  { value: 'left', label: 'Slide in from the left' },
  { value: 'right', label: 'Slide in from the right' },
  { value: 'blur', label: 'Blur in' },
  // 3.28 — opacity alone, a second long.
  { value: 'fadeSlow', label: 'Slow fade' },
  // 3.5 — stays still even when Appearance gives every section an entrance.
  { value: 'none', label: 'None — stays still' },
] as const;
const HOVER_OPTIONS = [
  { value: 'lift', label: 'Lift' },
  { value: 'grow', label: 'Grow' },
  { value: 'shadow', label: 'Shadow' },
  { value: 'tilt', label: 'Tilt towards the pointer' },
] as const;
/* 3.0 — glitch text, after three CSS pens. */
const GLITCH_OPTIONS = [
  { value: 'noise', label: 'Noise — slices slipping in red and blue' },
  { value: 'psycho', label: 'Psycho — stretching, with torn ghost copies' },
  { value: 'split', label: 'Split — two-tone edges flickering' },
] as const;
const GLITCH_SCOPES = [
  { value: 'title', label: 'The first heading' },
  { value: 'headings', label: 'Every heading' },
] as const;
const GLITCH_TRIGGERS = [
  { value: 'always', label: 'All the time' },
  { value: 'hover', label: 'While the pointer is over it' },
  { value: 'interval', label: 'In bursts, every few seconds' },
] as const;
/** 3.6 — the parts of a section its typography can reach. */
const TYPE_ROLE_LABELS = {
  heading: 'Headings',
  subheading: 'Card and item titles',
  eyebrow: 'Eyebrow — the small label over the heading',
  cardLabel: 'Card labels and numbers',
  cardLink: 'Card links — “Learn more”, “Read more”',
  body: 'Body text',
} as const;
const GLITCH_TINTS = [
  { value: 'edge', label: 'A thin coloured edge' },
  { value: 'fill', label: 'Copies painted in the colours' },
] as const;
/** 3.5 — seconds, typed; empty keeps the default the renderer uses. */
const seconds = (value: string, min: number, max: number) => {
  const n = Number(value);
  return value.trim() === '' || !Number.isFinite(n) ? undefined : Math.min(max, Math.max(min, n));
};
const SHAPE_OPTIONS = [
  { value: 'wave', label: 'Wave' },
  { value: 'curve', label: 'Curve' },
  { value: 'tilt', label: 'Slant' },
  { value: 'triangle', label: 'Point' },
  { value: 'zigzag', label: 'Zigzag' },
  { value: 'arrow', label: 'Arrow' },
] as const;
const SHAPE_HEIGHTS = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
] as const;

export function BlockDesignPanel({
  style,
  onChange,
  blockType,
  outerOnly = false,
}: {
  style: BlockStyle | undefined;
  onChange: (next: BlockStyle | undefined) => void;
  /** Used to measure what this kind of block already pads itself by. */
  blockType?: string;
  /**
   * Only the outer spacing and where it shows — a synced saved block's
   * instance (2.15), whose look is the saved block's own and is changed there.
   */
  outerOnly?: boolean;
}) {
  const band = useBandStyle(blockType);
  const [spacingTab, setSpacingTab] = useState<'base' | StyleBreakpoint>('base');
  /** Which background field the media picker is choosing for; null when it is closed. */
  const [picking, setPicking] = useState<null | 'imageUrl' | 'videoUrl' | 'videoUrlAlt' | 'videoMobileUrl' | 'videoPoster' | 'mobileImageUrl'>(null);

  const current = style ?? {};
  const set = (path: Path) => (value: unknown) => {
    const next = setIn(current, path, value);
    onChange(Object.keys(next).length === 0 ? undefined : (next as BlockStyle));
  };
  const get = (path: Path) => getIn(current, path) as string | undefined;

  const spacingPath = ['spacing', spacingTab] as const;

  /**
   * The value a spacing field inherits while it is empty.
   *
   * A screen size falls back to the next one up, and "All screens" falls back
   * to the block's own band — which is CSS, per block type, and not a number
   * this panel can know. So the wider tabs name a value and the base tab says
   * plainly that the block decides, instead of every field saying "inherit"
   * and leaving an editor to guess which.
   */
  const inheritedSpacing = (key: keyof SpacingBox): string | undefined => {
    const order = ['base', ...STYLE_BREAKPOINTS] as const;
    for (let i = order.indexOf(spacingTab) - 1; i >= 0; i -= 1) {
      const value = getIn(current, ['spacing', order[i]!, key]);
      if (typeof value === 'string' && value) return value;
    }

    /* Nothing set above this tab, so what applies is the block's own band —
       measured from the real component at this tab's width rather than looked
       up in a table that would quietly go out of date. Only the two vertical
       sides: a band pads top and bottom, and its horizontal space comes from
       the shell, which this panel does not govern. */
    return band.spacing[spacingTab]?.[key];
  };

  return (
    <div className="flex flex-col gap-5">
      {/* ── Layout ─────────────────────────────────────────────────────── */}
      {!outerOnly && (
      <section>
        <PanelTitle>Layout</PanelTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Width" hint="how much of the viewport this section spans">
            <Select
              value={current.width ?? ''}
              onChange={(e) => set(['width'])(e.target.value || undefined)}
            >
              <option value="">Standard — the site container</option>
              {SECTION_WIDTHS.filter((w) => w !== 'standard').map((w) => (
                <option key={w} value={w}>
                  {SECTION_WIDTH_LABELS[w]}
                </option>
              ))}
            </Select>
          </Field>

          <LengthField label="Heading width" hint="how far this section’s heading runs before it wraps" value={current.titleWidth} emptyLabel="the site’s" onChange={set(['titleWidth'])} />
          {/* 3.37 */}
          <LengthField label="Heading width on tablets" hint="≤1024px" value={current.titleWidthTablet} emptyLabel="as above" onChange={set(['titleWidthTablet'])} />
          <LengthField label="Heading width on phones" hint="≤768px" value={current.titleWidthMobile} emptyLabel="as above" onChange={set(['titleWidthMobile'])} />
          <LengthField label="Most width" hint="the section no wider than this, centred — a document card" value={current.maxWidth} emptyLabel="full" onChange={set(['maxWidth'])} />
          {/* 3.33 */}
          {current.maxWidth && (
            <>
              <Field label="Where it sits">
                <Select value={current.maxWidthAlign ?? ''} onChange={(e) => set(['maxWidthAlign'])(e.target.value || undefined)}>
                  <option value="">Centred</option>
                  <option value="start">At the start</option>
                  <option value="end">At the end</option>
                </Select>
              </Field>
              <LengthField label="Most width on phones" value={current.maxWidthMobile} emptyLabel="as above" onChange={set(['maxWidthMobile'])} />
            </>
          )}

          <Field label="Anchor id" hint="lets a link jump here, e.g. #pricing">
            <Input
              value={current.anchorId ?? ''}
              placeholder="none"
              spellCheck={false}
              onChange={(e) => set(['anchorId'])(e.target.value.trim() || undefined)}
            />
          </Field>

          <Field label="CSS class" hint="to aim your own CSS at; separate several with spaces">
            <Input
              value={current.className ?? ''}
              placeholder="none"
              spellCheck={false}
              onChange={(e) => set(['className'])(e.target.value.trim() || undefined)}
            />
          </Field>

          <Field label="Label" hint="shown in this list only, to find a section quickly">
            <Input
              value={current.label ?? ''}
              placeholder="none"
              onChange={(e) => set(['label'])(e.target.value || undefined)}
            />
          </Field>
        </div>
      </section>
      )}

      {/* ── Spacing ────────────────────────────────────────────────────── */}
      <section>
        <PanelTitle>Spacing</PanelTitle>
        <p className="m-0 mb-3 text-[12px] text-smoke">
          A screen size overrides &ldquo;All screens&rdquo; at that width and below. An empty field shows the value it
          inherits, greyed out. Setting a padding replaces the section&rsquo;s own on that side, so{' '}
          <code className="font-mono text-flare-soft">0px</code> really does remove it.
        </p>

        <div className="mb-3 flex flex-wrap gap-1 border-b-2 border-hairline">
          {SPACING_TABS.map((tab) => {
            const filled = Object.keys((getIn(current, ['spacing', tab.key]) ?? {}) as object).length;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSpacingTab(tab.key)}
                className={cn(
                  '-mb-0.5 border-b-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors',
                  spacingTab === tab.key ? 'border-flare text-bone' : 'border-transparent text-smoke hover:text-bone',
                )}
              >
                {tab.label}
                {filled > 0 && <span className="ml-1.5 text-flare">{filled}</span>}
              </button>
            );
          })}
        </div>

        {/* Not per breakpoint: these are one decision about the block, and
            four tabs of them would be four ways to be inconsistent. */}
        {/* 3.13 — the gap has its own value on tablets and phones. */}
        {(spacingTab === 'tablet' || spacingTab === 'mobile') && (
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <LengthField
              label="Space between items"
              hint={spacingTab === 'tablet' ? 'on tablets' : 'on phones'}
              value={spacingTab === 'tablet' ? current.gapTablet : current.gapMobile}
              emptyLabel="the wider screen’s"
              onChange={set([spacingTab === 'tablet' ? 'gapTablet' : 'gapMobile'])}
            />
          </div>
        )}
        {spacingTab === 'base' && (
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <LengthField
              label="Space between items"
              hint="cards, tiles, list entries — not the spacing inside them"
              value={current.gap}
              emptyLabel="each block's own"
              onChange={set(['gap'])}
            />
            <Field label="Animation speed" hint="1 is normal; 0.5 is twice as fast">
              <Select
                value={current.motion === undefined ? '' : String(current.motion)}
                onChange={(e) => set(['motion'])(e.target.value === '' ? undefined : Number(e.target.value))}
              >
                <option value="">Normal</option>
                <option value="0">Off</option>
                <option value="0.5">Twice as fast</option>
                <option value="0.75">A little faster</option>
                <option value="1.5">A little slower</option>
                <option value="2">Twice as slow</option>
              </Select>
            </Field>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-4">
          {BOX_SIDES.map(([key, label]) => (
            <LengthField
              key={key}
              label={label}
              value={get([...spacingPath, key])}
              inherited={inheritedSpacing(key as keyof SpacingBox)}
              placeholder={spacingTab === 'base' ? 'the block’s own' : undefined}
              hint={
                spacingTab === 'base' && band.spacing.base?.[key as keyof SpacingBox]
                  ? 'the block’s own — typing here replaces it'
                  : undefined
              }
              onChange={set([...spacingPath, key as keyof SpacingBox])}
            />
          ))}
        </div>
      </section>

      {/* ── Background ─────────────────────────────────────────────────── */}
      {!outerOnly && (
      <section>
        <PanelTitle>Background</PanelTitle>
        {/* 2.19 (T31) — every colour of the section at once, from the alternate palette. */}
        {/* 3.22 — or the second alternate palette, so a light section and a dark one each have their own. */}
        <Field label="Palette" hint="a light section on a dark site, or the reverse — set in Appearance → Colours">
          <Select value={current.scheme ?? ''} onChange={(e) => set(['scheme'])(e.target.value || undefined)}>
            <option value="">The page’s colours</option>
            <option value="alt">The alternate palette</option>
            <option value="alt2">The second alternate palette</option>
          </Select>
        </Field>
        <div className="mb-4" />
        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField
            label="Colour"
            value={get(['background', 'color'])}
            inherited={band.box.background}
            placeholder="none — the block paints its own"
            onChange={set(['background', 'color'])}
          />
          {/* An overlay and the gradient stops inherit nothing: the engine
              draws them only once you ask for one, so "inherit" would name a
              value that does not exist anywhere. */}
          <ColorField
            label="Overlay"
            hint="laid over the image so text stays readable"
            value={get(['background', 'overlay'])}
            placeholder="none"
            onChange={set(['background', 'overlay'])}
          />
          {/* 3.33 — the phone's own background. */}
          <ColorField label="Colour on phones" hint="≤768px" value={get(['background', 'mobile', 'color'])} placeholder="as above" onChange={set(['background', 'mobile', 'color'])} />
          <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ash">
            <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.background?.mobile?.clear === true} onChange={(e) => set(['background', 'mobile', 'clear'])(e.target.checked || undefined)} />
            No background on phones
          </label>
          <ChoiceField
            label="Image size"
            value={get(['background', 'size']) as never}
            options={[
              { value: 'cover', label: 'Cover' },
              { value: 'contain', label: 'Contain' },
              { value: 'auto', label: 'Auto' },
            ]}
            onChange={set(['background', 'size'])}
          />
          <ChoiceField
            label="Image position"
            value={get(['background', 'position']) as never}
            options={[
              { value: 'center', label: 'Center' },
              { value: 'top', label: 'Top' },
              { value: 'bottom', label: 'Bottom' },
              { value: 'left', label: 'Left' },
              { value: 'right', label: 'Right' },
            ]}
            onChange={set(['background', 'position'])}
          />
          <ChoiceField
            label="Image repeat"
            value={get(['background', 'repeat']) as never}
            options={[
              { value: 'no-repeat', label: 'Once' },
              { value: 'repeat', label: 'Tiled' },
              { value: 'repeat-x', label: 'Across' },
              { value: 'repeat-y', label: 'Down' },
            ]}
            onChange={set(['background', 'repeat'])}
          />
          <label className="flex items-end gap-2 pb-3 text-[14px] text-ash">
            <input
              type="checkbox"
              className="h-4 w-4 accent-flare"
              checked={get(['background', 'attachment']) === 'fixed'}
              onChange={(e) => set(['background', 'attachment'])(e.target.checked ? 'fixed' : undefined)}
            />
            Parallax — the picture stays put as the section scrolls
          </label>
          {/* 3.37 — the picture's size and place as written values. */}
          <PatternField label="Image size, written" hint="over the choice above, e.g. 1200px auto, 140% auto or max(600px, calc(100% + 120px)) auto" placeholder="as chosen" value={current.background?.sizeCustom} pattern={BG_SIZE} error="One or two of auto, a length, a percentage or calc(), min(), max() or clamp() of them (40 characters each)." onChange={set(['background', 'sizeCustom'])} />
          <PatternField label="Image place, written" hint="from the left and the top, e.g. -240px 20px, 50% 20% or calc(100% - 24px) 0" placeholder="as chosen" value={current.background?.positionCustom} pattern={BG_POSITION} error="One or two of a side, a length, a percentage or calc(), min(), max() or clamp() of them (40 characters each)." onChange={set(['background', 'positionCustom'])} />
          <PatternField label="Size on phones, written" hint="≤768px" placeholder="as above" value={current.background?.mobile?.sizeCustom} pattern={BG_SIZE} error="One or two of auto, a length, a percentage or calc(), min(), max() or clamp() of them (40 characters each)." onChange={set(['background', 'mobile', 'sizeCustom'])} />
          <PatternField label="Place on phones, written" hint="≤768px" placeholder="as above" value={current.background?.mobile?.positionCustom} pattern={BG_POSITION} error="One or two of a side, a length, a percentage or calc(), min(), max() or clamp() of them (40 characters each)." onChange={set(['background', 'mobile', 'positionCustom'])} />
          {/* 3.38 — the picture zoomed about a point, on its own layer. */}
          <Field label="Image zoom" hint="100–300 %, covering the section first">
            <Input type="number" min={100} max={300} step={0.01} value={current.background?.zoom ?? ''} placeholder="none" onChange={(e) => set(['background', 'zoom'])(e.target.value === '' ? undefined : Math.min(300, Math.max(100, Number(e.target.value) || 100)))} />
          </Field>
          <PatternField label="Zoom about" hint="the point that also anchors it, e.g. 0% 0%" placeholder="the middle" value={current.background?.focus} pattern={FOCUS} error="One or two of a percentage, a length or a side." onChange={set(['background', 'focus'])} />
          <Field label="Zoom on phones" hint="≤768px">
            <Input type="number" min={100} max={300} step={0.01} value={current.background?.mobile?.zoom ?? ''} placeholder="as above" onChange={(e) => set(['background', 'mobile', 'zoom'])(e.target.value === '' ? undefined : Math.min(300, Math.max(100, Number(e.target.value) || 100)))} />
          </Field>
          <PatternField label="Zoom about, on phones" placeholder="as above" value={current.background?.mobile?.focus} pattern={FOCUS} error="One or two of a percentage, a length or a side." onChange={set(['background', 'mobile', 'focus'])} />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <ColorField label="Gradient from" placeholder="none" value={get(['background', 'gradient', 'from'])} onChange={set(['background', 'gradient', 'from'])} />
          <ColorField label="Through (optional)" placeholder="none" value={get(['background', 'gradient', 'via'])} onChange={set(['background', 'gradient', 'via'])} />
          <ColorField label="Gradient to" placeholder="none" value={get(['background', 'gradient', 'to'])} onChange={set(['background', 'gradient', 'to'])} />
          <ChoiceField
            label="Gradient direction"
            value={current.background?.gradient?.angle}
            options={GRADIENT_ANGLES.map((angle) => ({ value: angle, label: `${angle}°` }))}
            onChange={set(['background', 'gradient', 'angle'])}
          />
          <label className="flex items-end gap-2 pb-3 text-[13px] text-ash">
            <input
              type="checkbox"
              checked={current.background?.gradient?.animate === true}
              onChange={(e) => set(['background', 'gradient', 'animate'])(e.target.checked || undefined)}
              className="h-4 w-4 accent-flare"
            />
            Let it drift slowly
          </label>
          {/* 3.37 */}
          <PatternField label="Gradient stops, written" hint="colours at places, over the three above" placeholder="e.g. #445566 25%, #8899aa 75%" value={current.background?.gradient?.stops} pattern={GRADIENT_STOPS} error="Colours each followed by a place, such as #445566 25%, #8899aa 75%." onChange={set(['background', 'gradient', 'stops'])} />
          <ChoiceField
            label="With a picture"
            value={current.background?.gradientLayer}
            options={[
              { value: 'under', label: 'Gradient under it' },
              { value: 'over', label: 'Gradient over it' },
            ]}
            onChange={set(['background', 'gradientLayer'])}
          />
          <PatternField label="Gradient stops on phones" hint="≤768px; the direction above" placeholder="as above" value={current.background?.mobile?.gradient?.stops} pattern={GRADIENT_STOPS} error="Colours each followed by a place, such as #445566 25%, #8899aa 75%." onChange={set(['background', 'mobile', 'gradient', 'stops'])} />
        </div>
        <p className="m-0 mt-1 text-[12px] text-smoke">
          A gradient is drawn once it has both ends (or its stops), and only when there is no image unless it is laid under or over the picture. A background chosen here replaces the block’s own.
        </p>

        <Field label="Image" className="mt-4">
          <div className="flex items-center gap-3">
            {current.background?.imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={current.background.imageUrl}
                alt=""
                className="h-10 w-16 shrink-0 border-2 border-hairline object-cover"
              />
            ) : (
              <span className="flex h-10 w-16 shrink-0 items-center justify-center border-2 border-dashed border-hairline text-[10px] text-smoke">
                None
              </span>
            )}
            <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-smoke">
              {current.background?.imageUrl ?? 'Not set'}
            </span>
            <button
              type="button"
              onClick={() => setPicking('imageUrl')}
              className="shrink-0 border-2 border-hairline px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-smoke hover:text-bone"
            >
              Choose
            </button>
            {current.background?.imageUrl && (
              <button
                type="button"
                onClick={() => set(['background', 'imageUrl'])(undefined)}
                className="shrink-0 border-2 border-hairline px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-smoke hover:text-bone"
              >
                Clear
              </button>
            )}
          </div>
        </Field>

        {/* 2.17 — a film behind the section, under the overlay. */}
        <div className="mt-4 grid gap-3">
          {/* 3.33 */}
          <PickedFile label="Image on phones" hint="optional — a crop of its own for ≤768px" value={current.background?.mobile?.imageUrl} onChoose={() => setPicking('mobileImageUrl')} onClear={() => set(['background', 'mobile', 'imageUrl'])(undefined)} />
          {current.background?.mobile?.imageUrl && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Size on phones">
                <Select value={current.background.mobile.size ?? ''} onChange={(e) => set(['background', 'mobile', 'size'])(e.target.value || undefined)}>
                  <option value="">As above</option>
                  {BACKGROUND_SIZES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Position on phones">
                <Select value={current.background.mobile.position ?? ''} onChange={(e) => set(['background', 'mobile', 'position'])(e.target.value || undefined)}>
                  <option value="">As above</option>
                  {BACKGROUND_POSITIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          )}
          <PickedFile label="Video" hint="an mp4 or webm from the media library — muted, looped, playing while on screen" value={current.background?.videoUrl} onChoose={() => setPicking('videoUrl')} onClear={() => set(['background', 'videoUrl'])(undefined)} />
          {current.background?.videoUrl && (
            <>
              <PickedFile label="The same film in another format" hint="optional — a webm beside the mp4; browsers take the one they play best" value={current.background?.videoUrlAlt} onChoose={() => setPicking('videoUrlAlt')} onClear={() => set(['background', 'videoUrlAlt'])(undefined)} />
              <PickedFile label="Video on phones" hint="optional — a lighter file for small screens" value={current.background?.videoMobileUrl} onChoose={() => setPicking('videoMobileUrl')} onClear={() => set(['background', 'videoMobileUrl'])(undefined)} />
              <PickedFile label="Poster" hint="shown until the film plays, and instead of it where it does not" value={current.background?.videoPoster} onChoose={() => setPicking('videoPoster')} onClear={() => set(['background', 'videoPoster'])(undefined)} />
              <Field label="On phones">
                <Select value={current.background?.videoMobile ?? 'video'} onChange={(e) => set(['background', 'videoMobile'])(e.target.value === 'video' ? undefined : e.target.value)}>
                  <option value="video">Play the film</option>
                  <option value="poster">Show the poster only</option>
                </Select>
              </Field>
              <label className="flex items-center gap-2 text-[13px] text-ash">
                <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.background?.videoControls !== false} onChange={(e) => set(['background', 'videoControls'])(e.target.checked ? undefined : false)} />
                A pause button over the film (WCAG 2.2.2 asks for a way to stop moving pictures that run longer than five seconds)
              </label>
              <p className="m-0 text-[12px] text-smoke">Visitors with data saver on, or who asked for less motion, see the poster. The overlay colour above lies over the film.</p>
            </>
          )}
        </div>
      </section>
      )}

      {/* ── Border ─────────────────────────────────────────────────────── */}
      {!outerOnly && (
      <section>
        <PanelTitle>Border</PanelTitle>
        <div className="grid gap-3 sm:grid-cols-4">
          <LengthField label="Top" value={get(['border', 'topWidth'])} inherited={band.box.topWidth} emptyLabel="none" onChange={set(['border', 'topWidth'])} />
          <LengthField label="Right" value={get(['border', 'rightWidth'])} inherited={band.box.rightWidth} emptyLabel="none" onChange={set(['border', 'rightWidth'])} />
          <LengthField label="Bottom" value={get(['border', 'bottomWidth'])} inherited={band.box.bottomWidth} emptyLabel="none" onChange={set(['border', 'bottomWidth'])} />
          <LengthField label="Left" value={get(['border', 'leftWidth'])} inherited={band.box.leftWidth} emptyLabel="none" onChange={set(['border', 'leftWidth'])} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <ColorField label="Colour" value={get(['border', 'color'])} inherited={band.box.color} placeholder="none" onChange={set(['border', 'color'])} />
          <ChoiceField
            label="Style"
            value={get(['border', 'style']) as never}
            options={[
              { value: 'solid', label: 'Solid' },
              { value: 'dashed', label: 'Dashed' },
              { value: 'dotted', label: 'Dotted' },
              { value: 'double', label: 'Double' },
              { value: 'none', label: 'None' },
            ]}
            onChange={set(['border', 'style'])}
          />
          <LengthField label="Radius" value={get(['border', 'radius'])} inherited={band.box.radius} emptyLabel="none" onChange={set(['border', 'radius'])} />
        </div>
      </section>
      )}

      {/* ── 2.21: shape and panel ──────────────────────────────────────── */}
      {!outerOnly && (
      <section>
        <PanelTitle>Shape</PanelTitle>
        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-2 text-[13px] text-ash">
            <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.panel === true} onChange={(e) => set(['panel'])(e.target.checked || undefined)} />
            Panel — inset from the page’s edges, in the panel colour and corners (Appearance → Shape)
          </label>
          {/* 3.33 */}
          {current.panel && (
            <>
              <label className="flex items-center gap-2 text-[13px] text-ash">
                <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.panelMobile === 'off'} onChange={(e) => set(['panelMobile'])(e.target.checked ? 'off' : undefined)} />
                No panel on phones — full width, without its colour or corners
              </label>
              {current.panelMobile !== 'off' && <LengthField label="Inset on phones" value={current.panelInsetMobile} emptyLabel="the panel’s" onChange={set(['panelInsetMobile'])} />}
            </>
          )}
          {/* 3.28 */}
          <Field label="Reaches past its place by" hint="each side, from tablets up — e.g. 15px into the gutter">
            <Input value={current.bleed ?? ''} placeholder="0" onChange={(e) => set(['bleed'])(e.target.value.trim() || undefined)} />
          </Field>
          <CornerShapeFields
            label="Corners"
            value={current.corners}
            fallbackSize={28}
            leafSize={64}
            roundedLabel={current.panel ? 'As the panels are' : 'Square, or the radius above'}
            perTier
            onChange={(corners) => set(['corners'])(corners)}
          />
          {current.corners?.style !== 'cut' && current.corners?.style !== 'leaf' && (
            <label className="flex items-center gap-2 text-[13px] text-ash">
              <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.clip === true} onChange={(e) => set(['clip'])(e.target.checked || undefined)} />
              Clip pictures and films inside to the rounded corners
            </label>
          )}
        </div>
      </section>
      )}

      {/* ── Typography ─────────────────────────────────────────────────── */}
      {!outerOnly && (
      <section>
        <PanelTitle>Typography — this section only</PanelTitle>
        <p className="m-0 mb-3 text-[12px] text-smoke">
          Overrides the global Appearance settings for this section. Leave everything empty to follow the site theme.
        </p>

        {(['heading', 'subheading', 'eyebrow', 'cardLabel', 'cardLink', 'body'] as const).map((role) => (
          <div key={role} className="mb-4 border-t-2 border-hairline pt-4 last:mb-0">
            <span className="mb-3 block font-mono text-[10px] uppercase tracking-[0.12em] text-smoke">
              {TYPE_ROLE_LABELS[role]}
            </span>
            <div className="grid gap-3 sm:grid-cols-3">
              <ChoiceField
                label="Font"
                value={get(['typography', role, 'family']) as never}
                groups={FONT_OPTIONS}
                onChange={set(['typography', role, 'family'])}
              />
              <LengthField
                label="Size"
                value={get(['typography', role, 'size'])}
                inherited={band.type[role]?.size}
                onChange={set(['typography', role, 'size'])}
              />
              <LengthField
                label="Size on tablets"
                hint="≤1024px"
                value={get(['typography', role, 'sizeTablet'])}
                placeholder="as above"
                onChange={set(['typography', role, 'sizeTablet'])}
              />
              <LengthField
                label="Size on phones"
                hint="≤768px"
                value={get(['typography', role, 'sizeMobile'])}
                placeholder="as above"
                onChange={set(['typography', role, 'sizeMobile'])}
              />
              <ChoiceField
                label="Weight"
                value={get(['typography', role, 'weight']) as never}
                inherited={band.type[role]?.weight}
                options={WEIGHT_OPTIONS}
                onChange={set(['typography', role, 'weight'])}
              />
              <ColorField
                label="Colour"
                value={get(['typography', role, 'color'])}
                inherited={band.type[role]?.color}
                onChange={set(['typography', role, 'color'])}
              />
              <LengthField
                label="Letter spacing"
                value={get(['typography', role, 'letterSpacing'])}
                inherited={band.type[role]?.letterSpacing}
                onChange={set(['typography', role, 'letterSpacing'])}
              />
              <Field label="Line height" hint="e.g. 1.4 or 28px">
                <Input value={get(['typography', role, 'lineHeight']) ?? ''} placeholder="the theme’s" onChange={(e) => set(['typography', role, 'lineHeight'])(e.target.value.trim() || undefined)} />
              </Field>
              <Field label="Line height on tablets" hint="≤1024px">
                <Input value={get(['typography', role, 'lineHeightTablet']) ?? ''} placeholder="as above" onChange={(e) => set(['typography', role, 'lineHeightTablet'])(e.target.value.trim() || undefined)} />
              </Field>
              <Field label="Line height on phones" hint="≤768px">
                <Input value={get(['typography', role, 'lineHeightMobile']) ?? ''} placeholder="as above" onChange={(e) => set(['typography', role, 'lineHeightMobile'])(e.target.value.trim() || undefined)} />
              </Field>
              <LengthField
                label="Letter spacing on tablets"
                hint="≤1024px"
                value={get(['typography', role, 'letterSpacingTablet'])}
                placeholder="as above"
                onChange={set(['typography', role, 'letterSpacingTablet'])}
              />
              <LengthField
                label="Letter spacing on phones"
                hint="≤768px"
                value={get(['typography', role, 'letterSpacingMobile'])}
                placeholder="as above"
                onChange={set(['typography', role, 'letterSpacingMobile'])}
              />
              <ChoiceField
                label="Capitals"
                value={get(['typography', role, 'transform']) as never}
                options={[
                  { value: 'none', label: 'As written' },
                  { value: 'uppercase', label: 'ALL CAPITALS' },
                  { value: 'lowercase', label: 'all lowercase' },
                  { value: 'capitalize', label: 'Each Word' },
                ]}
                onChange={set(['typography', role, 'transform'])}
              />
              <ChoiceField
                label="Alignment"
                value={get(['typography', role, 'align']) as never}
                options={ALIGN_OPTIONS}
                onChange={set(['typography', role, 'align'])}
              />
              {/* 3.33 */}
              <ChoiceField label="Alignment on tablets" hint="≤1024px" value={get(['typography', role, 'alignTablet']) as never} options={ALIGN_OPTIONS} onChange={set(['typography', role, 'alignTablet'])} />
              <ChoiceField label="Alignment on phones" hint="≤768px" value={get(['typography', role, 'alignMobile']) as never} options={ALIGN_OPTIONS} onChange={set(['typography', role, 'alignMobile'])} />
              <ColorField label="Colour on phones" hint="≤768px" value={get(['typography', role, 'colorMobile'])} placeholder="as above" onChange={set(['typography', role, 'colorMobile'])} />
              {role === 'eyebrow' && (
                <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ash">
                  <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.typography?.eyebrow?.rule === false} onChange={(e) => set(['typography', 'eyebrow', 'rule'])(e.target.checked ? false : undefined)} />
                  No rule before the words
                </label>
              )}
              {role === 'eyebrow' && <LengthField label="Space under it" value={get(['typography', 'eyebrow', 'spaceBelow'])} placeholder="as drawn" onChange={set(['typography', 'eyebrow', 'spaceBelow'])} />}
              {/* 3.37 */}
              {role === 'eyebrow' && <LengthField label="Space under it on tablets" hint="≤1024px" value={get(['typography', 'eyebrow', 'spaceBelowTablet'])} placeholder="as above" onChange={set(['typography', 'eyebrow', 'spaceBelowTablet'])} />}
              {role === 'eyebrow' && <LengthField label="Space under it on phones" hint="≤768px" value={get(['typography', 'eyebrow', 'spaceBelowMobile'])} placeholder="as above" onChange={set(['typography', 'eyebrow', 'spaceBelowMobile'])} />}
              <LengthField label="Word spacing" value={get(['typography', role, 'wordSpacing'])} placeholder="the font’s" onChange={set(['typography', role, 'wordSpacing'])} />
              <LengthField label="Word spacing on tablets" hint="≤1024px" value={get(['typography', role, 'wordSpacingTablet'])} placeholder="as above" onChange={set(['typography', role, 'wordSpacingTablet'])} />
              <LengthField label="Word spacing on phones" hint="≤768px" value={get(['typography', role, 'wordSpacingMobile'])} placeholder="as above" onChange={set(['typography', role, 'wordSpacingMobile'])} />
              {(['wrap', 'wrapTablet', 'wrapMobile'] as const).map((key) => (
                <ChoiceField
                  key={key}
                  label={key === 'wrap' ? 'Line breaks' : key === 'wrapTablet' ? 'Line breaks on tablets' : 'Line breaks on phones'}
                  value={get(['typography', role, key]) as never}
                  options={WRAP_OPTIONS}
                  onChange={set(['typography', role, key])}
                />
              ))}
            </div>
          </div>
        ))}
      </section>
      )}

      {/* ── Effects ────────────────────────────────────────────────────── */}
      {!outerOnly && (
      <section>
        <PanelTitle>Effects</PanelTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <ChoiceField label="Entrance" hint="plays once, as it scrolls into view" value={current.reveal} options={REVEAL_OPTIONS} onChange={set(['reveal'])} />
          <Field label="Entrance delay">
            <Select
              value={current.revealDelay ? String(current.revealDelay) : ''}
              disabled={!current.reveal}
              onChange={(e) => set(['revealDelay'])(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">None</option>
              {REVEAL_DELAYS.map((ms) => (
                <option key={ms} value={ms}>
                  {ms / 1000} s
                </option>
              ))}
            </Select>
          </Field>
          {/* 3.28 */}
          {current.reveal && current.reveal !== 'none' && (
            <label className="flex items-center gap-2.5 self-end pb-2 text-[14px] text-ash">
              <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.revealItems === true} onChange={(e) => set(['revealItems'])(e.target.checked || undefined)} />
              Each part in turn (cards, logos, list items)
            </label>
          )}
          <ChoiceField label="On hover" value={current.hover} options={HOVER_OPTIONS} onChange={set(['hover'])} />
        </div>

        <div className="mt-4 flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-[13px] text-ash">
            <input type="checkbox" checked={current.sticky === true} onChange={(e) => set(['sticky'])(e.target.checked || undefined)} className="h-4 w-4 accent-flare" />
            Stick while scrolling — in a column, while its row scrolls past
          </label>
          <label className="flex items-center gap-2 text-[13px] text-ash">
            <input type="checkbox" checked={current.snap === true} onChange={(e) => set(['snap'])(e.target.checked || undefined)} className="h-4 w-4 accent-flare" />
            Let the page snap to this block
          </label>
        </div>

        <div className="mt-4 grid items-end gap-3 border-t-2 border-hairline pt-4 sm:grid-cols-3">
          <ChoiceField
            label="Glitch on the heading"
            hint="speed follows Motion above"
            value={current.glitch?.effect}
            options={GLITCH_OPTIONS}
            onChange={(effect) => set(['glitch'])(effect ? { ...current.glitch, effect } : undefined)}
          />
          {current.glitch && (
            <>
              <ChoiceField label="Which headings" value={current.glitch.scope} inherited="title" options={GLITCH_SCOPES} onChange={set(['glitch', 'scope'])} />
              <ChoiceField label="When" value={current.glitch.trigger} inherited="always" options={GLITCH_TRIGGERS} onChange={set(['glitch', 'trigger'])} />
              {current.glitch.trigger === 'interval' && (
                <>
                  <Field label="Every" hint="seconds between bursts; 5 when empty">
                    <Input type="number" min={1} max={120} step={0.5} placeholder="5" value={current.glitch.every ?? ''} onChange={(e) => set(['glitch', 'every'])(seconds(e.target.value, 1, 120))} />
                  </Field>
                  <Field label="Each burst lasts" hint="seconds; 1 when empty">
                    <Input type="number" min={0.2} max={10} step={0.1} placeholder="1" value={current.glitch.burst ?? ''} onChange={(e) => set(['glitch', 'burst'])(seconds(e.target.value, 0.2, 10))} />
                  </Field>
                </>
              )}
              <ChoiceField label="How the colours show" value={current.glitch.tint} inherited="edge" options={GLITCH_TINTS} onChange={set(['glitch', 'tint'])} />
              <ColorField label="First colour" hint="the effect’s own when empty" value={current.glitch.colorA} onChange={set(['glitch', 'colorA'])} />
              <ColorField label="Second colour" hint="the effect’s own when empty" value={current.glitch.colorB} onChange={set(['glitch', 'colorB'])} />
              <ColorField label="Behind the copies" hint="found from the section when empty" value={current.glitch.background} onChange={set(['glitch', 'background'])} />
            </>
          )}
        </div>

        {(['shapeTop', 'shapeBottom'] as const).map((edge) => {
          const shape = current[edge];
          return (
            <div key={edge} className="mt-4 grid items-end gap-3 border-t-2 border-hairline pt-4 sm:grid-cols-4">
              <ChoiceField
                label={edge === 'shapeTop' ? 'Shape along the top' : 'Shape along the bottom'}
                value={shape?.kind}
                options={SHAPE_OPTIONS}
                onChange={(kind) => set([edge])(kind ? { ...shape, kind } : undefined)}
              />
              {shape && (
                <>
                  <ChoiceField label="Height" value={shape.height} options={SHAPE_HEIGHTS} onChange={set([edge, 'height'])} />
                  <ColorField label="Colour" hint="the neighbouring section’s" value={shape.color} onChange={set([edge, 'color'])} />
                  <label className="flex items-center gap-2 pb-3 text-[13px] text-ash">
                    <input type="checkbox" checked={shape.flip === true} onChange={(e) => set([edge, 'flip'])(e.target.checked || undefined)} className="h-4 w-4 accent-flare" />
                    Mirror it
                  </label>
                </>
              )}
            </div>
          );
        })}

        <p className="m-0 mt-3 text-[12px] text-smoke">
          Nothing moves for visitors who ask for less motion, and hover effects answer a mouse rather than a touch.
        </p>
      </section>
      )}

      <section>
        <PanelTitle>Visibility</PanelTitle>

        {/* Not "carousel": there are no arrows and no dots, and calling it one
            would have people looking for controls that are not there. */}
        <Field
          label="Swipe sideways"
          hint="three or four across on a desktop, one at a time under a thumb"
        >
          <Select
            value={current.swipeOn ?? ''}
            onChange={(e) => set(['swipeOn'])(e.target.value || undefined)}
          >
            <option value="">Never — always a grid</option>
            {STYLE_BREAKPOINTS.map((bp) => (
              <option key={bp} value={bp}>
                {TIER_LABELS[bp]} and below (≤{TIER_WIDTH[bp]}px)
              </option>
            ))}
            {/* 3.29 */}
            <option value="always">At every width — a sliding row on desktops too</option>
          </Select>
          <p className="m-0 mt-2 text-[12px] leading-relaxed text-smoke">
            Works on any section with a grid in it, and on a row&rsquo;s columns. Nothing is hidden — every card
            stays on the page and in the tab order.
          </p>
        </Field>
        {current.swipeOn && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Card width while swiping" hint="% of the width; empty is 84, so the next card peeks in">
              <Input
                type="number"
                min={20}
                max={100}
                value={current.swipeWidth === undefined ? '' : String(current.swipeWidth)}
                placeholder="84"
                onChange={(e) => set(['swipeWidth'])(e.target.value === '' ? undefined : Math.round(Math.min(100, Math.max(20, Number(e.target.value)))))}
              />
            </Field>
            {/* 3.28 — a share of its own on tablets and phones. */}
            {(['swipeWidthTablet', 'swipeWidthMobile'] as const).map((key) => (
              <Field key={key} label={key === 'swipeWidthTablet' ? 'On tablets (≤1024)' : 'On phones (≤768)'} hint="% — empty follows the one above">
                <Input
                  type="number"
                  min={20}
                  max={100}
                  value={current[key] === undefined ? '' : String(current[key])}
                  onChange={(e) => set([key])(e.target.value === '' ? undefined : Math.round(Math.min(100, Math.max(20, Number(e.target.value)))))}
                />
              </Field>
            ))}
            {/* 3.37 — a width as a length, over the share. */}
            <LengthField label="Card width, exactly" hint="e.g. 400px, over the share" value={current.swipeCardWidth} placeholder="the share" onChange={set(['swipeCardWidth'])} />
            <LengthField label="— on tablets" value={current.swipeCardWidthTablet} placeholder="as above" onChange={set(['swipeCardWidthTablet'])} />
            <LengthField label="— on phones" value={current.swipeCardWidthMobile} placeholder="as above" onChange={set(['swipeCardWidthMobile'])} />
            <Field label="Arrows" hint="shown only while the cards scroll">
              <Select value={current.swipeArrows ?? ''} onChange={(e) => set(['swipeArrows'])(e.target.value || undefined)}>
                <option value="">None</option>
                <option value="belowRight">Under the cards, on the right</option>
                <option value="sides">Either side of the cards</option>
                <option value="aboveRight">Above the cards, on the right</option>
              </Select>
            </Field>
            {current.swipeArrows && current.swipeArrows !== 'none' && (
              <>
                {/* 3.33 */}
                <label className="col-span-full flex items-center gap-2 text-[13px] text-ash">
                  <input type="checkbox" className="h-4 w-4 accent-flare" checked={current.swipeArrowsMobile === 'none'} onChange={(e) => set(['swipeArrowsMobile'])(e.target.checked ? 'none' : undefined)} />
                  No arrows on phones — the row is swiped
                </label>
                <Field label="Arrows drawn">
                  <Select value={current.swipeArrowLook ?? ''} onChange={(e) => set(['swipeArrowLook'])(e.target.value || undefined)}>
                    <option value="">In circles</option>
                    <option value="plain">Bare chevrons</option>
                  </Select>
                </Field>
                {current.swipeArrows === 'sides' && (
                  <>
                    {/* 3.37 */}
                    <LengthField label="Arrows in from the ends" value={current.swipeArrowInset} placeholder="6px" onChange={set(['swipeArrowInset'])} />
                    <LengthField label="— on tablets" value={current.swipeArrowInsetTablet} placeholder="as above" onChange={set(['swipeArrowInsetTablet'])} />
                    <LengthField label="— on phones" value={current.swipeArrowInsetMobile} placeholder="as above" onChange={set(['swipeArrowInsetMobile'])} />
                  </>
                )}
                {current.swipeArrows === 'aboveRight' && (
                  <>
                    {/* 3.43 — out of the flow, in the room the block above leaves. */}
                    <LengthField label="Arrows in from the right end" value={current.swipeArrowInset} placeholder="0px" onChange={set(['swipeArrowInset'])} />
                    <LengthField label="— on tablets" value={current.swipeArrowInsetTablet} placeholder="as above" onChange={set(['swipeArrowInsetTablet'])} />
                    <LengthField label="— on phones" value={current.swipeArrowInsetMobile} placeholder="as above" onChange={set(['swipeArrowInsetMobile'])} />
                    <LengthField label="Space under the arrows" hint="between them and the cards" value={current.swipeArrowLift} placeholder="10px" onChange={set(['swipeArrowLift'])} />
                    <LengthField label="— on tablets" value={current.swipeArrowLiftTablet} placeholder="as above" onChange={set(['swipeArrowLiftTablet'])} />
                    <LengthField label="— on phones" value={current.swipeArrowLiftMobile} placeholder="as above" onChange={set(['swipeArrowLiftMobile'])} />
                  </>
                )}
                <Field label="Arrow box" hint="px — empty is 44">
                  <Input type="number" min={20} max={80} value={current.swipeArrowBox ?? ''} onChange={(e) => set(['swipeArrowBox'])(e.target.value === '' ? undefined : Math.round(Math.min(80, Math.max(20, Number(e.target.value)))))} />
                </Field>
                {/* 3.29 */}
                <Field label="An arrow at its end">
                  <Select value={current.swipeArrowEnds ?? ''} onChange={(e) => set(['swipeArrowEnds'])(e.target.value || undefined)}>
                    <option value="">Dimmed</option>
                    <option value="hide">Out of sight</option>
                  </Select>
                </Field>
                <Field label="Arrows filled">
                  <Select value={current.swipeArrowFill ?? ''} onChange={(e) => set(['swipeArrowFill'])(e.target.value || undefined)}>
                    <option value="">In the surface colour</option>
                    <option value="primary">In the main button’s colours</option>
                  </Select>
                </Field>
              </>
            )}
          </div>
        )}

        {/* 3.34 — the section held at the top while the page scrolls its sliding row. */}
        <div className="mt-4">
          <p className="m-0 text-[13px] text-bone">Pin to the scroll</p>
          <p className="m-0 mt-1 text-[12px] leading-relaxed text-smoke">
            The section holds at the top while scrolling down moves its first sliding row (this block&rsquo;s, or one in its
            columns) from the first card to the last. Needs a row that swipes on those screens; visitors who ask for less
            motion get the ordinary sliding row.
          </p>
          <div className="mt-2 flex flex-wrap gap-4">
            {VISIBILITY_TIERS.map((tier) => {
              const on = current.scrollPin?.at ?? [];
              return (
                <label key={tier} className="flex items-center gap-2 text-[13px] text-ash">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-flare"
                    checked={on.includes(tier)}
                    onChange={(e) => {
                      const next = VISIBILITY_TIERS.filter((t) => (t === tier ? e.target.checked : on.includes(t)));
                      set(['scrollPin'])(next.length ? { ...current.scrollPin, at: next } : undefined);
                    }}
                  />
                  {TIER_LABELS[tier]}
                </label>
              );
            })}
          </div>
          {current.scrollPin?.at?.length ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <LengthField label="Room for a sticky header" value={current.scrollPin.offset} emptyLabel="0" onChange={set(['scrollPin', 'offset'])} />
              <label className="col-span-full flex items-center gap-2 text-[13px] text-ash">
                <input type="checkbox" className="h-4 w-4 accent-flare" checked={Boolean(current.scrollPin.counter)} onChange={(e) => set(['scrollPin', 'counter'])(e.target.checked || undefined)} />
                A counter (01 / 07)
              </label>
              {current.scrollPin.counter && (
                <>
                  <Field label="Counter font">
                    <Select value={current.scrollPin.counterFont ?? ''} onChange={(e) => set(['scrollPin', 'counterFont'])(e.target.value || undefined)}>
                      <option value="">Display</option>
                      <option value="body">Body</option>
                    </Select>
                  </Field>
                  <LengthField label="Counter size" value={current.scrollPin.counterSize} emptyLabel="32px" onChange={set(['scrollPin', 'counterSize'])} />
                  {/* 3.38 */}
                  <LengthField label="In from the row’s end" value={current.scrollPin.counterInset} emptyLabel="0" onChange={set(['scrollPin', 'counterInset'])} />
                  <ColorField label="Counter colour" value={current.scrollPin.counterColor} onChange={set(['scrollPin', 'counterColor'])} />
                  <ColorField label="Colour of “/ 07”" value={current.scrollPin.counterTotalColor} onChange={set(['scrollPin', 'counterTotalColor'])} />
                </>
              )}
              <label className="col-span-full flex items-center gap-2 text-[13px] text-ash">
                <input type="checkbox" className="h-4 w-4 accent-flare" checked={Boolean(current.scrollPin.line)} onChange={(e) => set(['scrollPin', 'line'])(e.target.checked || undefined)} />
                A progress line
              </label>
              {current.scrollPin.line && (
                <>
                  <LengthField label="Line width" value={current.scrollPin.lineWidth} emptyLabel="160px" onChange={set(['scrollPin', 'lineWidth'])} />
                  <LengthField label="Line height" value={current.scrollPin.lineHeight} emptyLabel="2px" onChange={set(['scrollPin', 'lineHeight'])} />
                  <ColorField label="Line track" value={current.scrollPin.lineTrack} onChange={set(['scrollPin', 'lineTrack'])} />
                  <ColorField label="Line fill" value={current.scrollPin.lineFill} onChange={set(['scrollPin', 'lineFill'])} />
                </>
              )}
            </div>
          ) : null}
        </div>

        {/* 2.19 (T32) — each tier on its own, so a block can show on phones only. The
            old "this width and below" setting is shown as the tiers it hid, and
            replaced by these the first time one is changed. */}
        <div className="mt-4 flex flex-wrap gap-4">
          {VISIBILITY_TIERS.map((tier) => {
            const hidden = hiddenTiers(current);
            return (
              <label key={tier} className="flex items-center gap-2 text-[13px] text-ash">
                <input
                  type="checkbox"
                  checked={hidden.includes(tier)}
                  onChange={(e) => {
                    const next = new Set(hidden);
                    if (e.target.checked) next.add(tier);
                    else next.delete(tier);
                    const ordered = VISIBILITY_TIERS.filter((t) => next.has(t));
                    /* One change, not two: each `set` starts from the same `current`, so a
                       second call would put the old `hideOn` back — and with every tier
                       unticked, that old value would keep the block hidden (3.13.2). */
                    const updated = setIn(setIn(current, ['hideOn'], undefined), ['hideAt'], ordered.length ? ordered : undefined);
                    onChange(Object.keys(updated).length === 0 ? undefined : (updated as BlockStyle));
                  }}
                  className="h-4 w-4 accent-flare"
                />
                Hide on {TIER_LABELS[tier].toLowerCase()}
                {tier === 'base' ? ' (above 1440px)' : ` (${TIER_RANGE_LABEL[tier]})`}
              </label>
            );
          })}
        </div>

        {/* 3.15 — this section's buttons on phones. */}
        <Field label="Buttons on phones" hint="768px and below">
          <Select value={current.buttonsMobile ?? ''} onChange={(e) => set(['buttonsMobile'])(e.target.value || undefined)}>
            <option value="">As the block lays them out</option>
            <option value="fit">Stacked, each as wide as its label</option>
            <option value="full">Stacked, full width — label at the start, arrow at the end</option>
          </Select>
        </Field>

        {/* 3.28 — this section's own button colours. */}
        <details className="mt-4">
          <summary className="cursor-pointer text-[13px] text-ash">Button colours in this section</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {(['primary', 'outline'] as const).flatMap((variant) =>
              (
                [
                  ['background', 'fill'],
                  ['text', 'text'],
                  ['border', 'edge'],
                  ['hoverBackground', 'fill, pointed at'],
                  ['hoverText', 'text, pointed at'],
                  ['hoverBorder', 'edge, pointed at'],
                ] as const
              ).map(([key, label]) => (
                <Field key={`${variant}-${key}`} label={`${variant === 'primary' ? 'Main' : 'Outline'}: ${label}`}>
                  <Input
                    value={current.buttonColors?.[variant]?.[key] ?? ''}
                    placeholder="the theme’s"
                    onChange={(e) => set(['buttonColors', variant, key])(e.target.value.trim() || undefined)}
                  />
                </Field>
              )),
            )}
          </div>
          {/* 3.37 — the same on phones. */}
          <p className="m-0 mt-4 text-[12px] text-smoke">On phones (≤768px) — each empty keeps the colour above</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {(['primary', 'outline'] as const).flatMap((variant) =>
              (
                [
                  ['background', 'fill'],
                  ['text', 'text'],
                  ['border', 'edge'],
                ] as const
              ).map(([key, label]) => (
                <Field key={`m-${variant}-${key}`} label={`${variant === 'primary' ? 'Main' : 'Outline'}: ${label} on phones`}>
                  <Input
                    value={current.buttonColorsMobile?.[variant]?.[key] ?? ''}
                    placeholder="as above"
                    onChange={(e) => set(['buttonColorsMobile', variant, key])(e.target.value.trim() || undefined)}
                  />
                </Field>
              )),
            )}
          </div>
        </details>

        <label className="mt-4 flex items-center gap-2 text-[13px] text-ash">
          <input
            type="checkbox"
            checked={current.disabled === true}
            onChange={(e) => set(['disabled'])(e.target.checked ? true : undefined)}
            className="h-4 w-4 accent-flare"
          />
          Hide this section everywhere — keeps it here, removes it from the live page
        </label>
      </section>

      <MediaPicker
        open={picking !== null}
        accept={picking === 'videoUrl' || picking === 'videoUrlAlt' || picking === 'videoMobileUrl' ? 'video' : 'image'}
        onClose={() => setPicking(null)}
        onSelect={(media) => {
          if (picking === 'mobileImageUrl') set(['background', 'mobile', 'imageUrl'])(media.url);
          else if (picking) set(['background', picking])(media.url);
          setPicking(null);
        }}
      />
    </div>
  );
}

/** A file chosen from the library: its address, Choose and Clear. */
function PickedFile({ label, hint, value, onChoose, onClear }: { label: string; hint?: string; value?: string; onChoose: () => void; onClear: () => void }) {
  const button = 'shrink-0 border-2 border-hairline px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-smoke hover:text-bone';
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-smoke">{value ?? 'Not set'}</span>
        <button type="button" onClick={onChoose} className={button}>
          Choose
        </button>
        {value && (
          <button type="button" onClick={onClear} className={button}>
            Clear
          </button>
        )}
      </div>
    </Field>
  );
}

const TIER_RANGE_LABEL: Record<'laptop' | 'tablet' | 'mobile', string> = { laptop: '1025–1440px', tablet: '769–1024px', mobile: '768px and under' };

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="m-0 mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-flare">{children}</h3>;
}
