'use client';

import { CornerShapeFields } from '@/components/admin/CornerShapeFields';
import { ChoiceField, ColorField, LengthField, PatternField } from '@/components/admin/styleFields';
import { TypeStyleFields } from '@/components/admin/TypeStyleFields';
import { isLength } from '@/lib/lengthGrammar';
import type { ListRule, ListTile, Tile } from '@/lib/listLook';
import type { CornerShape } from '@/lib/shape';
import type { TypeStyle } from '@/lib/typeStyle';

/* 3.44 — list items drawn as tiles or as ruled rows: a card's bullet points
   and a Text block's bullet list. Each field writes its key, and removes it
   (and an object left empty) once emptied, so an untouched block stays
   untouched. */

type Props = Record<string, unknown>;
type Setter = (next: Props) => void;

function withKey(props: Props, key: string, value: unknown): Props {
  const next = { ...props };
  if (value === undefined || value === '' || value === null) delete next[key];
  else next[key] = value;
  return next;
}

/** An object with one key changed, and nothing at all once its last key is emptied. */
function patch<T extends object>(value: T | undefined, key: keyof T, v: unknown): T | undefined {
  const next = { ...(value ?? {}), [key]: v } as Record<string, unknown>;
  for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === '') delete next[k];
  return Object.keys(next).length ? (next as T) : undefined;
}

const TWO_LENGTHS = { test: (v: string) => v.split(/\s+/).length <= 2 && v.split(/\s+/).every((part) => isLength(part)) };

function TileFields<T extends Tile>({ value, onChange, gap }: { value: T | undefined; onChange: (next: T | undefined) => void; gap?: boolean }) {
  const put = (key: keyof ListTile) => (v: unknown) => onChange(patch(value, key as keyof T, v));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <ColorField label="Tile colour" hint="any colour, rgba() too" placeholder="a faint tint of the text" value={value?.background} onChange={put('background')} />
        <PatternField label="Tile padding" hint="one length, or top and bottom then the sides (10px 12px)" placeholder="0.6em 0.8em" value={value?.padding} pattern={TWO_LENGTHS} error="One or two lengths" onChange={put('padding')} />
        {gap && <LengthField label="Space between tiles" placeholder="e.g. 4px" emptyLabel="8px" value={(value as ListTile | undefined)?.gap} onChange={put('gap')} />}
      </div>
      <CornerShapeFields label="Tile corners" value={value?.corners as CornerShape | undefined} fallbackSize={8} leafSize={16} roundedLabel="Square" perTier onChange={put('corners')} />
    </>
  );
}

/** A card grid's bullet points (pictures with text over them): drawn as bullets or as tiles. */
export function PointsLookFields({ props, set }: { props: Props; set: Setter }) {
  const tiles = props.pointsLook === 'tiles';
  return (
    <details className="border-2 border-hairline px-3 sm:col-span-full">
      <summary className="cursor-pointer py-2 text-[14px] text-bone">Bullet points drawn as tiles</summary>
      <div className="flex flex-col gap-3 pt-2 pb-3">
        <ChoiceField
          label="Each bullet point"
          value={tiles ? 'tiles' : undefined}
          inherited="bullets"
          options={[
            { value: 'bullets', label: 'A bullet and its words' },
            { value: 'tiles', label: 'A tile — no bullet, the tiles of a row equally tall' },
          ]}
          onChange={(v) => set(withKey(props, 'pointsLook', v === 'tiles' ? 'tiles' : undefined))}
        />
        {tiles && <TileFields value={props.pointsTile as Tile | undefined} onChange={(next) => set(withKey(props, 'pointsTile', next))} />}
        {tiles && <p className="m-0 text-[12px] text-smoke">The space between tiles is “Space between bullet points” above; the words keep the cards’ text type.</p>}
      </div>
    </details>
  );
}

const LOOKS = [
  { value: 'plain', label: 'A list, as the theme draws it' },
  { value: 'tiles', label: 'Tiles, one under another' },
  { value: 'rules', label: 'Rows with a line between them' },
] as const;

/** A Text block's bullet list: tiles or ruled rows (and on phones), the items' type, the space above it. */
export function ProseListFields({ props, set }: { props: Props; set: Setter }) {
  const wide = props.listLook === 'tiles' || props.listLook === 'rules' ? (props.listLook as 'tiles' | 'rules') : undefined;
  const phone = typeof props.listLookMobile === 'string' ? (props.listLookMobile as 'tiles' | 'rules' | 'plain') : undefined;
  const shown = new Set([wide, phone ?? wide]);
  return (
    <details className="border-2 border-hairline px-3">
      <summary className="cursor-pointer py-2 text-[14px] text-bone">The bullet list in the rich text</summary>
      <div className="flex flex-col gap-3 pt-2 pb-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <ChoiceField label="Bullet list drawn as" value={wide} inherited="a list, as the theme draws it" options={LOOKS.filter((o) => o.value !== 'plain')} onChange={(v) => set(withKey(props, 'listLook', v))} />
          <ChoiceField label="— on phones" value={phone} inherited="as above" options={LOOKS} onChange={(v) => set(withKey(props, 'listLookMobile', v))} />
          <LengthField label="Space above the list" hint="over the space between paragraphs" placeholder="e.g. 24px" emptyLabel="as the paragraphs" value={typeof props.listSpace === 'string' ? props.listSpace : undefined} onChange={(v) => set(withKey(props, 'listSpace', v))} />
        </div>
        {shown.has('tiles') && (
          <div className="border-t-2 border-hairline pt-3">
            <p className="m-0 mb-2 text-[12px] text-smoke">The tiles</p>
            <TileFields gap value={props.listTile as ListTile | undefined} onChange={(next) => set(withKey(props, 'listTile', next))} />
          </div>
        )}
        {shown.has('rules') && (
          <div className="border-t-2 border-hairline pt-3">
            <p className="m-0 mb-2 text-[12px] text-smoke">The rows</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <PatternField label="Row padding" hint="one length, or top and bottom then the sides (16px 0)" placeholder="12px 0" value={(props.listRule as ListRule | undefined)?.padding} pattern={TWO_LENGTHS} error="One or two lengths" onChange={(v) => set(withKey(props, 'listRule', patch(props.listRule as ListRule | undefined, 'padding', v)))} />
              <ColorField label="Line colour" placeholder="a faint line in the text colour" value={(props.listRule as ListRule | undefined)?.color} onChange={(v) => set(withKey(props, 'listRule', patch(props.listRule as ListRule | undefined, 'color', v)))} />
              <LengthField label="Line width" placeholder="e.g. 1px" emptyLabel="1px" value={(props.listRule as ListRule | undefined)?.width} onChange={(v) => set(withKey(props, 'listRule', patch(props.listRule as ListRule | undefined, 'width', v)))} />
            </div>
          </div>
        )}
        <div className="border-t-2 border-hairline pt-3">
          <p className="m-0 mb-2 text-[12px] text-smoke">The items’ type (with any look)</p>
          <TypeStyleFields
            type={props.listType as TypeStyle | undefined}
            set={(field) => (v) => set(withKey(props, 'listType', patch(props.listType as TypeStyle | undefined, field, v)))}
          />
        </div>
      </div>
    </details>
  );
}
