import { InfoIcon } from '@/components/site/InfoIcon';
import Link from '@/components/ui/SiteLink';
import type { z } from 'zod';
import { Accordion } from '@/components/ui/Accordion';
import { ArrowRight, Button } from '@/components/ui/Button';
import { Card, CardGrid, StatCard } from '@/components/ui/Card';
import { itemClass } from '@/lib/itemStyle';
import { infoPanelLook } from '@/lib/infoPanelLook';
import { proseList } from '@/lib/listLook';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { Lede } from '@/components/ui/Heading';
import { Prose } from '@/components/ui/Prose';
import { Section } from '@/components/ui/Section';
import type { blockSchemas } from '@/lib/blocks';
import { cn } from '@/lib/utils';
import { isColor, isLength } from '@/lib/theme';
import { dropShadowFilter } from '@/lib/dropShadow';
import { pictureZoom } from '@/lib/pictureZoom';
import { MessageText } from '@/components/site/MessageText';
import { BlockHead, BlockTitle, Ordinal, Tick } from './parts';
import { ConvergeFigure } from './ConvergeFigure';
import { LayersFigure } from './LayersFigure';
import { LibraryHero } from './library/heroes';
import { withHighlight } from './library/highlight';
import { CardGridVariant, StatsFigures } from './library/content';
import { MediaAccordion } from './library/MediaAccordion';
import { SiteImg } from '@/components/ui/SiteImg';
import { gapTiers } from './library/gapTiers';

type P<T extends keyof typeof blockSchemas> = z.output<(typeof blockSchemas)[T]>;

/* ── hero ─────────────────────────────────────────────────────────────────── */
export function HeroBlock(p: P<'hero'>) {
  // The library heroes (HR1–HR4, HR8); `classic` is the original below.
  if (p.variant !== 'classic') return <LibraryHero {...p} />;

  const hasFigure = p.figure === 'converge' || (p.figure === 'layers' && p.figureLabels.length > 0);
  const wide = !hasFigure;
  return (
    <Section size="lg">
      <div
        className={
          wide ? '' : 'grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16'
        }
      >
        <div className="animate-rise">
          {p.kicker && (
            <div className="he-hero__kicker mb-4 text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.14em)] text-[color:var(--he-label-color,var(--color-flare))] he-lbl">{p.kicker}</div>
          )}
          {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
          <BlockTitle as={p.titleAs ?? 'h1'} className="mb-5 max-w-[15ch]">
            {withHighlight(p.title, p.highlight, p.highlightStyle ?? 'color')}
          </BlockTitle>
          {p.lede && <Lede className="mb-5 max-w-[34ch] text-bone">{p.lede}</Lede>}
          {p.body && <p className="mb-8 max-w-[58ch] text-[length:var(--he-block-lead,17px)] text-ash">{p.body}</p>}
          {p.links.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {p.links.map((l, i) => (
                <Button key={l.href + i} href={l.href} variant={l.variant ?? (i === 0 ? 'primary' : 'outline')} withArrow={l.arrow ?? i === 0} pad={l.pad}>
                  {l.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        {hasFigure && (
          <div className="hidden lg:block">
            {p.figure === 'converge' ? (
              <ConvergeFigure labels={p.figureLabels} style={p.figureStyle} />
            ) : (
              <LayersFigure labels={p.figureLabels} style={p.figureStyle} />
            )}
          </div>
        )}
      </div>
    </Section>
  );
}


/* ── stats ────────────────────────────────────────────────────────────────── */
export function StatsBlock(p: P<'stats'>) {
  if (p.variant !== 'tiles') return <StatsFigures {...p} />;

  return (
    <Section tone={p.tone ?? 'base'} size="md" className={cn(p.glow && 'has-glow', p.dividers && 'has-dividers')}>
      {p.title || p.intro ? (
        <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-8" />
      ) : (
        p.eyebrow && <div className="mb-8 text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.14em)] text-[color:var(--he-label-color,var(--color-smoke))] he-lbl">{p.eyebrow}</div>
      )}
      <div className="he-stats grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-4">
        {p.items.map((s) => (
          <StatCard key={s.label} value={s.unit ? `${s.value}${s.unit}` : s.value} label={s.label} />
        ))}
      </div>
      {p.footnote && (
        <div className="mt-[18px] text-[length:var(--he-label-size,10px)] tracking-[var(--he-label-tracking,0.14em)] text-[color:var(--he-label-color,var(--color-smoke))] he-lbl">{p.footnote}</div>
      )}
    </Section>
  );
}

/* ── prose ────────────────────────────────────────────────────────────────── */
/** 3.38.3 — a group round the eyebrow and title when a place is chosen; otherwise they render as before, with nothing round them. */
function ProseHead({ place, placeMobile, has, children }: { place?: 'start' | 'center'; placeMobile?: 'start' | 'center'; has: boolean; children: React.ReactNode }) {
  if (!has || (!place && !placeMobile)) return <>{children}</>;
  return <div className={cn('he-prose__head', place && `is-hp-${place}`, placeMobile && `is-hp-m-${placeMobile}`)}>{children}</div>;
}

export function ProseBlock(p: P<'prose'>) {
  // 3.26 — plain paragraphs at the reading measure (as before) or the full width.
  const measure = p.measure === 'full' ? 'max-w-none' : 'max-w-[62ch]';
  // 3.44 — the rich text's bullet list as tiles or ruled rows, its items' type, the space above it.
  const list = proseList(p);
  const hasList = Object.keys(list.style).length > 0;
  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <div
        className={cn(
          p.columns === 'two' && 'he-cols2 grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16',
          p.columns === 'two' && p.alignWithTitle && p.eyebrow && 'he-align-title',
          p.variant === 'footnotes' && 'he-footnotes',
          // 3.28 — no heading above the text: the theme can drop the text's own top margin.
          !p.eyebrow && !p.title && 'he-prose-bare',
          // 3.28 — the block's own space between paragraphs.
          p.paragraphGap && 'he-pgap',
          // 3.33 — the paragraphs' own width, and on phones.
          p.textWidth && 'he-prose-w',
          p.textWidthMobile && 'he-prose-w-m',
          // 3.37 — the space under the title, and on phones.
          p.titleGap && 'he-prose-tg',
          p.titleGapMobile && 'he-prose-tg-m',
          ...list.classes,
        )}
        style={
          p.paragraphGap || p.textWidth || p.textWidthMobile || p.titleGap || p.titleGapMobile || hasList
            ? ({
                ...list.style,
                ...(p.paragraphGap ? { '--he-prose-gap': p.paragraphGap } : {}),
                ...(p.textWidth ? { '--he-prose-w': p.textWidth } : {}),
                ...(p.textWidthMobile ? { '--he-prose-w-m': p.textWidthMobile } : {}),
                ...(p.titleGap && isLength(p.titleGap) ? { '--he-prose-tg': p.titleGap } : {}),
                ...(p.titleGapMobile && isLength(p.titleGapMobile) ? { '--he-prose-tg-m': p.titleGapMobile } : {}),
              } as React.CSSProperties)
            : undefined
        }
      >
        <div>
          {/* 3.38.3 — the eyebrow and title placed as one group, only when asked. */}
          <ProseHead place={p.headPlace} placeMobile={p.headPlaceMobile} has={Boolean(p.eyebrow || p.title)}>
            {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
            {p.title && (
              <BlockTitle as={p.titleAs} className={cn('mb-4 max-w-[var(--he-title-measure,24ch)]', (p.titleGap || p.titleGapMobile) && 'he-prose__title')}>
                {p.title}
              </BlockTitle>
            )}
          </ProseHead>
          {p.columns === 'one' && p.html && <Prose html={p.html} className="mt-5" />}
          {p.columns === 'one' &&
            !p.html &&
            p.paragraphs.map((text, i) => (
              /* `whitespace-pre-line`: a line break typed in the editor is a
                 line break on the page. Without it HTML collapses it and the
                 text silently runs together — reported from real use. Runs of
                 spaces are still collapsed, so it does not turn prose into
                 preformatted text. */
              <p key={i} className={cn('mt-4 whitespace-pre-line text-[length:var(--he-block-lead,17px)] text-ash first:mt-5', measure)}>
                {text}
              </p>
            ))}
        </div>
        {p.columns === 'two' && (
          <div>
            {p.html ? (
              <Prose html={p.html} />
            ) : (
              p.paragraphs.map((text, i) => (
                <p key={i} className={cn('mt-4 whitespace-pre-line text-[length:var(--he-block-lead,17px)] text-ash first:mt-0', measure)}>
                  {text}
                </p>
              ))
            )}
          </div>
        )}
      </div>
    </Section>
  );
}

/* ── splitPoints ──────────────────────────────────────────────────────────── */
export function SplitPointsBlock(p: P<'splitPoints'>) {
  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} />
        </div>
        <div className="flex flex-col">
          {p.points.map((pt, i) => (
            <div key={pt.title} className={i === 0 ? 'border-t-2 border-hairline pt-6' : 'mt-6 border-t-2 border-hairline pt-6'}>
              <h3 className="m-0 font-display text-[19px] font-extrabold leading-[1.2] tracking-[-0.02em] text-bone">
                {pt.title}
              </h3>
              <p className="mt-2.5 max-w-[54ch] text-[length:var(--he-block-text,16px)] text-ash">{pt.body}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ── cardGrid ─────────────────────────────────────────────────────────────── */
export function CardGridBlock(p: P<'cardGrid'> & { blockId?: string }) {
  // Image tiles (CT4), icon features and image cards (CT5); `cards` is below.
  if (p.variant !== 'cards') return <CardGridVariant {...p} />;

  // 2.22 — a running number over the title, before any eyebrow of the card's own.
  const eyebrowOf = (c: (typeof p.cards)[number], i: number) =>
    p.numbered ? [`${p.numberStyle === 'slash' ? '/' : ''}${String(i + 1).padStart(2, '0')}`, c.eyebrow].filter(Boolean).join(' · ') : c.eyebrow;
  const cards = p.cards.map((c, i) => (
    <Card key={c.title} eyebrow={eyebrowOf(c, i)} title={c.title} href={c.href} badge={c.badge} className={itemClass(p.blockId, i, c.style)}>
      {c.body}
    </Card>
  ));
  const spans = bentoSpans(p.pattern, p.cards.length);

  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      {spans ? (
        // 2.22 — rows of mixed widths, in the pattern given ("2-3": two, then three…).
        <div className={cn('he-bento he-swipe-track', gapTiers(p).className)} style={gapTiers(p).style}>
          {cards.map((card, i) => (
            <div key={i} className="he-bento__cell" style={{ '--span': spans[i] } as React.CSSProperties}>
              {card}
            </div>
          ))}
        </div>
      ) : (
        <CardGrid
          cols={p.columns}
          dividers={p.dividers}
          // 3.28 — a column count of its own on tablets.
          className={cn(gapTiers(p).className, p.columnsTablet && 'he-cgrid-t')}
          style={p.columnsTablet ? ({ ...gapTiers(p).style, '--cols-t': p.columnsTablet } as React.CSSProperties) : gapTiers(p).style}
        >
          {cards}
        </CardGrid>
      )}
    </Section>
  );
}

/**
 * The twelfths each card of a bento takes: "2-3" gives rows of two halves,
 * then three thirds, and repeats. The last row shares its width among the
 * cards it actually has, so it never leaves a gap. Null for no pattern.
 */
export function bentoSpans(pattern: string | undefined, count: number): number[] | null {
  if (!pattern || !/^[1-4](-[1-4]){1,5}$/.test(pattern)) return null;
  const rows = pattern.split('-').map(Number);
  const spans: number[] = [];
  for (let r = 0; spans.length < count; r++) {
    const perRow = Math.min(rows[r % rows.length]!, count - spans.length);
    for (let k = 0; k < perRow; k++) spans.push(12 / perRow);
  }
  return spans.map((n) => Math.round(n));
}

/* ── numberedList ─────────────────────────────────────────────────────────── */
export function NumberedListBlock(p: P<'numberedList'>) {
  if (p.variant !== 'grid') {
    // EL16: numbered steps joined by a line, or a timeline under each item's label.
    return (
      <Section tone={p.tone ?? 'base'} size="lg">
        <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
        <ol className={`he-steps is-${p.variant}`} style={{ '--cols': Math.min(Math.max(p.items.length, 1), 5) } as React.CSSProperties}>
          {p.items.map((item, i) => (
            <li key={`${item.title}-${i}`} className="he-steps__item">
              <span className="he-steps__dot" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="he-steps__text">
                {item.label && <p className="he-steps__label">{item.label}</p>}
                <h3 className="he-steps__title">{item.title}</h3>
                <p className="he-steps__body">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
    );
  }
  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      <ol className="m-0 grid list-none grid-cols-1 gap-0.5 p-0 md:grid-cols-2">
        {p.items.map((item, i) => (
          <li key={item.title} className="bg-surface px-6 py-7">
            <Ordinal n={i + 1} />
            <h3 className="mt-3 font-display text-[19px] font-extrabold leading-[1.2] tracking-[-0.02em] text-bone">
              {item.title}
            </h3>
            <p className="mt-2.5 text-[length:var(--he-block-small,15px)] text-ash">{item.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* ── checkLists ───────────────────────────────────────────────────────────── */
/* P3-B3 — the markers an icon list can use. */
const LIST_MARKS: Record<string, React.ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z" fill="currentColor" stroke="none" />,
};

function ListMarker({ icon, iconUrl, n }: { icon: P<'checkLists'>['icon']; iconUrl?: string; n: number }) {
  if (icon === 'none') return null;
  if (icon === 'check' || (icon === 'custom' && !iconUrl)) return <Tick />;
  if (icon === 'number') return <span className="he-ilist__num">{String(n).padStart(2, '0')}</span>;
  if (icon === 'dot') return <span className="he-ilist__dot" aria-hidden="true" />;
  // 3.6 — a slash sits inside the entry's text (below), so it opens its first line.
  if (icon === 'slash') return null;
  if (icon === 'custom') {
    return <SiteImg src={iconUrl} alt="" className="he-ilist__img" sizes="thumb" />;
  }
  return (
    <svg className="he-ilist__mark" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {LIST_MARKS[icon]}
    </svg>
  );
}

/** 3.38.2 — the marker's own size and colour, as classes and properties only when set. */
function listMarkerLook(p: P<'checkLists'>): { className?: string; style?: React.CSSProperties } {
  const size = p.markerSize && isLength(p.markerSize) ? p.markerSize.trim() : undefined;
  const color = p.markerColor && isColor(p.markerColor) ? p.markerColor.trim() : undefined;
  if (!size && !color) return {};
  return {
    className: cn(size && 'has-mk-size', color && 'has-mk-color'),
    style: { ...(size ? { '--he-ilist-mk': size } : {}), ...(color ? { '--he-ilist-mkc': color } : {}) } as React.CSSProperties,
  };
}

export function CheckListsBlock(p: P<'checkLists'>) {
  const rows = p.layout === 'rows';
  const marker = listMarkerLook(p);
  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      <div className={p.lists.length > 1 ? 'he-lists grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16' : ''}>
        {p.lists.map((list, li) => (
          <div
            key={li}
            className={cn(p.boxed && 'he-ilist-box', list.accent && 'he-ilist-accent')}
            style={list.accent ? ({ '--he-ilist-accent': list.accent } as React.CSSProperties) : undefined}
          >
            {list.title && (
              <h3 className="he-ilist__title mb-5 text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.14em)] text-[color:var(--he-label-color,var(--color-smoke))] he-lbl">{list.title}</h3>
            )}
            <ul
              className={cn('m-0 list-none p-0', `he-ilist is-${p.layout}`, p.markerStyle === 'circle' && 'is-marker-circle', p.thinRules && 'is-thin', p.layout === 'linkRows' && p.rules && `is-rules-${p.rules}`, p.layout === 'linkRows' && p.textWidth && 'has-tw', marker.className)}
              style={
                p.layout === 'linkRows' && (p.ruleColor || p.rowPadding || p.linkColor || p.textWidth)
                  ? ({ ...(p.linkColor ? { '--he-ilist-link': p.linkColor } : {}), ...(p.ruleColor ? { '--he-ilist-rule': p.ruleColor } : {}), ...(p.rowPadding ? { '--he-ilist-pad': p.rowPadding } : {}), ...(p.textWidth && isLength(p.textWidth) ? { '--he-ilist-tw': p.textWidth } : {}), ...marker.style } as React.CSSProperties)
                  : marker.style
              }
            >
              {list.items.map((raw, i) => {
                const item: { text: string; href?: string; note?: string } = typeof raw === 'string' ? { text: raw } : raw;
                return (
                  p.layout === 'linkRows' ? (
                    // 3.33 — a ruled row: the words on the left, the shared label as a link on the right.
                    <li key={i} className="he-ilist__item">
                      <span className="he-ilist__text">
                        {item.text}
                        {item.note && <span className="he-ilist__note">{item.note}</span>}
                      </span>
                      {item.href && (
                        <Link href={item.href} className="he-ilist__rowlink">
                          {p.linkLabel || <MessageText k="block.view" />}
                          <span className="sr-only">: {item.text}</span>
                        </Link>
                      )}
                    </li>
                  ) : (
                  <li
                    key={i}
                    className={cn('he-ilist__item', rows && 'flex gap-3.5 border-t-2 border-hairline py-3.5 text-[length:var(--he-block-text,16px)] text-ash last:border-b-2')}
                  >
                    <ListMarker icon={p.icon} iconUrl={p.iconUrl} n={i + 1} />
                    <span className="he-ilist__text">
                      {p.icon === 'slash' && (
                        <span className="he-ilist__slash" aria-hidden="true">
                          /
                        </span>
                      )}
                      {item.href ? (
                        <Link href={item.href} className="he-ilist__link">
                          {item.text}
                        </Link>
                      ) : (
                        item.text
                      )}
                      {item.note && <span className="he-ilist__note">{item.note}</span>}
                    </span>
                  </li>
                  )
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ── faq ──────────────────────────────────────────────────────────────────── */
/** 3.28 — the FAQ's own corners, row fill, padding and gap, icon and answer indent, as custom properties; nothing for an untouched block. */
function faqVars(p: P<'faq'>): React.CSSProperties | undefined {
  const vars: Record<string, string> = {};
  if (p.rowRadius) vars['--he-faq-radius'] = p.rowRadius;
  if (p.rowBackground) vars['--he-faq-row-bg'] = p.rowBackground;
  if (p.rowPadding) vars['--he-faq-row-pad'] = p.rowPadding;
  if (p.rowGap) vars['--he-faq-row-gap'] = p.rowGap;
  if (p.iconSize) vars['--he-faq-icon-size'] = p.iconSize;
  if (typeof p.iconBox === 'number') vars['--he-faq-icon-box'] = `${p.iconBox}px`;
  if (p.iconColor) vars['--he-faq-icon-color'] = p.iconColor;
  if (p.iconBackground) vars['--he-faq-icon-bg'] = p.iconBackground;
  if (p.answerIndent) vars['--he-faq-answer-indent'] = p.answerIndent;
  return Object.keys(vars).length ? (vars as React.CSSProperties) : undefined;
}

export function FaqBlock(p: P<'faq'>) {
  if (p.variant === 'media') {
    return (
      <Section tone={p.tone ?? 'base'} size="lg" id="faq">
        <MediaAccordion items={p.items} eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} />
      </Section>
    );
  }

  const list = (
    <Accordion
      items={p.items}
      look={p.style}
      icon={p.icon}
      defaultOpen={p.defaultOpen}
      closedColor={p.closedColor}
      answerBelow={p.answerPlacement === 'below'}
      speed={
        typeof p.openSpeed === 'number' || p.openEasing === 'smooth'
          ? {
              ...(typeof p.openSpeed === 'number' ? { transitionDuration: `calc(${p.openSpeed}ms * var(--he-motion, 1))` } : {}),
              ...(p.openEasing === 'smooth' ? { transitionTimingFunction: 'cubic-bezier(0.645, 0.045, 0.355, 1)' } : {}),
            }
          : undefined
      }
      className={cn(p.insetDividers && 'is-inset-lines', p.openTint === false && 'no-tint', p.rowBackground && 'has-row-bg', p.rowPadding && 'has-row-pad', p.rowGap && 'has-row-gap') || undefined}
      style={faqVars(p)}
    />
  );

  // 3.22 — the heading above, the questions the full width under it.
  if (p.layout === 'stacked') {
    return (
      <Section tone={p.tone ?? 'base'} size="lg" id="faq">
        <div className="he-faq-stacked grid grid-cols-1 gap-8 lg:gap-10">
          {(p.title || p.eyebrow) && <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} />}
          {list}
        </div>
      </Section>
    );
  }

  return (
    <Section tone={p.tone ?? 'base'} size="lg" id="faq">
      <div
        className={cn('grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16', p.headWidth && 'he-faq-headw', p.alignWithTitle && p.eyebrow && 'he-align-title')}
        style={p.headWidth ? ({ '--he-faq-head': p.headWidth } as React.CSSProperties) : undefined}
      >
        <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} />
        {list}
      </div>
    </Section>
  );
}

/* ── cta ──────────────────────────────────────────────────────────────────── */
const CTA_TONES = { base: '', raised: 'is-raised', flare: 'is-flare' } as const;

export function CtaBlock(p: P<'cta'>) {
  const buttons = p.links.length > 0 && (
    <div className="he-actions">
      {p.links.map((l, i) => (
        <Button key={l.href + i} href={l.href} variant={l.variant ?? (i === 0 ? 'primary' : 'outline')} withArrow={l.arrow === true || undefined} pad={l.pad}>
          {l.label}
        </Button>
      ))}
    </div>
  );

  // CF1 — a huge centred headline with one or two buttons.
  if (p.variant === 'big') {
    return (
      <section className={cn('he-lsec he-cta-big', CTA_TONES[p.tone ?? 'base'])}>
        <div className="shell">
          {p.eyebrow && <Eyebrow className="justify-center">{p.eyebrow}</Eyebrow>}
          <BlockTitle as={p.titleAs} className="he-cta-big__title">
            {p.title}
          </BlockTitle>
          {p.body && <p className="he-lbody">{p.body}</p>}
          {buttons}
        </div>
      </section>
    );
  }

  // V7 — a framed strip: text on the left, buttons on the right.
  if (p.variant === 'inline') {
    return (
      <section className={cn('he-lsec he-cta-inline-sec', CTA_TONES[p.tone ?? 'base'])}>
        <div className="shell">
          <div className="he-cta-inline">
            <div className="he-cta-inline__text">
              {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
              <BlockTitle as={p.titleAs} className="he-cta-inline__title">
                {p.title}
              </BlockTitle>
              {p.body && <p className="he-cta-inline__body">{p.body}</p>}
            </div>
            {buttons}
          </div>
        </div>
      </section>
    );
  }

  // CF1 — a compact card aligned to one side, not a full-width band.
  if (p.variant === 'card') {
    return (
      <section className={cn('he-lsec', CTA_TONES[p.tone ?? 'base'])}>
        <div className="shell">
          <div className="he-cta-card">
            {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
            <BlockTitle as={p.titleAs} className="he-cta-card__title">
              {p.title}
            </BlockTitle>
            {p.body && <p className="he-lbody">{p.body}</p>}
            {buttons}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-flare text-ink">
      <div className="shell py-14 md:py-20">
        {p.eyebrow && (
          <div className="mb-5 text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.14em)] text-ink/70 he-lbl">{p.eyebrow}</div>
        )}
        <BlockTitle as={p.titleAs} className="max-w-[var(--he-title-measure,22ch)] text-ink">
          {p.title}
        </BlockTitle>
        {p.body && <p className="mt-5 max-w-[58ch] text-[length:var(--he-block-lead,17px)] text-ink/85">{p.body}</p>}
        {p.links.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3">
            {p.links.map((l, i) => (
              <Button key={l.href + i} href={l.href} variant="onFlare" withArrow={l.arrow ?? i === 0} pad={l.pad}>
                {l.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ── pager ────────────────────────────────────────────────────────────────── */
export function PagerBlock(p: P<'pager'>) {
  return (
    <Section size="sm">
      <Link href={p.href} className="group flex flex-wrap items-center justify-between gap-4">
        <span>
          <span className="text-[length:var(--he-label-size,10px)] tracking-[var(--he-label-tracking,0.14em)] text-[color:var(--he-label-color,var(--color-smoke))] he-lbl">{p.label}</span>
          <span className="mt-2 block font-display text-[clamp(20px,3vw,27px)] font-extrabold tracking-[-0.03em] text-bone transition-colors group-hover:text-flare-soft">
            {p.title}
          </span>
        </span>
        <ArrowRight className="h-6 w-6 text-flare transition-transform duration-200 group-hover:translate-x-2" />
      </Link>
    </Section>
  );
}


/* ── image ────────────────────────────────────────────────────────────────── */
export function ImageBlock(p: P<'image'>) {
  const masked = p.mask !== 'none';
  // 3.28 — the file's own width, or a cap of its own, as the most it grows to.
  const cap = p.maxWidth ? p.maxWidth : p.size === 'natural' && p.width ? `${p.width}px` : undefined;
  const narrow = p.size !== 'full' || Boolean(cap);
  const rounded = !masked && (p.rounded || p.captionStyle === 'lead');
  const img = (
    <SiteImg
      src={p.url}
      alt={p.alt}
      width={p.width}
      height={p.height}
      className={cn('block h-auto w-full', rounded && 'he-rounded', masked && `he-img-mask is-${p.mask}`)}
      loading="lazy"
    />
  );
  // 3.38 — zoomed inside a frame of its own, only when asked.
  const zoom = pictureZoom(p);
  const framed = zoom.className.length ? (
    <span className={cn('he-img-zoom', ...zoom.className, rounded && 'he-rounded')} style={zoom.style as React.CSSProperties}>
      {img}
    </span>
  ) : (
    img
  );
  // 3.24 — the whole picture as a link, with nothing added around it; an unlinked picture renders as before.
  const outside = p.href ? /^https?:/i.test(p.href) : false;
  const linked = p.href ? (
    outside || p.newTab ? (
      <a href={p.href} target="_blank" rel="noopener noreferrer" className={cn('he-img-link', rounded && 'he-rounded', p.hover === 'zoom' && 'is-zoom')}>
        {framed}
      </a>
    ) : (
      <Link href={p.href} className={cn('he-img-link', rounded && 'he-rounded', p.hover === 'zoom' && 'is-zoom')}>
        {framed}
      </Link>
    )
  ) : (
    framed
  );
  // 3.38.2 — a shadow that follows the picture's outline, on a layer of its own so a mask or a frame cannot clip it.
  const shadow = dropShadowFilter(p.shadow);
  const shaded = shadow ? (
    <span className="he-img-shadow" style={{ filter: shadow }}>
      {linked}
    </span>
  ) : (
    linked
  );
  return (
    <Section size="md">
      <figure
        className={cn(narrow && `he-img-size is-${p.size}`, narrow && p.align === 'center' ? 'mx-auto my-0' : narrow && p.align === 'right' ? 'my-0 ml-auto mr-0' : 'm-0')}
        style={cap ? { maxWidth: cap } : undefined}
      >
        {shaded}
        {p.captionStyle === 'lead'
          ? (p.captionLead || p.caption) && (
              <figcaption className="he-imgcap">
                {p.captionLead && <strong>{p.captionLead}</strong>} {p.caption}
              </figcaption>
            )
          : p.caption && (
              <figcaption className="mt-2.5 text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.12em)] text-[color:var(--he-label-color,var(--color-smoke))] he-lbl">
                {p.caption}
              </figcaption>
            )}
      </figure>
    </Section>
  );
}

/* ── table ────────────────────────────────────────────────────────────────── */
export function TableBlock(p: P<'table'>) {
  return (
    <Section tone={p.tone ?? 'base'} size="md">
      {p.title && (
        <BlockTitle as={p.titleAs} className="mb-7">
          {p.title}
        </BlockTitle>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-[length:var(--he-block-small,15px)]">
          <thead>
            <tr>
              {p.head.map((h) => (
                <th
                  key={h}
                  className="border border-hairline bg-surface px-3.5 py-2.5 text-left text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.1em)] text-[color:var(--he-label-color,var(--color-bone))] he-lbl"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className="border border-hairline px-3.5 py-2.5 text-ash">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

/* ── infoPanel ────────────────────────────────────────────────────────────── */
export function InfoPanelBlock(p: P<'infoPanel'>) {
  // 3.29 — one row a detail, an icon in a tile beside the label and the value.
  if (p.layout === 'list') {
    // 3.37 — the icon, words and spacing of its own; nothing set, the markup as before.
    const look = infoPanelLook(p);
    return (
      <Section tone={p.tone ?? 'raised'} size="md">
        {p.title && (
          <BlockTitle as={p.titleAs ?? 'h3'} className="mb-6">
            {p.title}
          </BlockTitle>
        )}
        <dl className={cn('he-info', ...look.classes)} style={look.style as React.CSSProperties | undefined}>
          {p.items.map((item, i) => (
            <div key={item.label + i} className="he-info__row">
              {item.icon && (
                <span className="he-info__icon">
                  <InfoIcon name={item.icon} />
                </span>
              )}
              <div>
                <dt className="he-info__label">{item.label}</dt>
                <dd className="he-info__value">
                  {item.href ? (
                    <a href={item.href} {...(/^https?:/.test(item.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                      {item.value}
                    </a>
                  ) : (
                    item.value
                  )}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </Section>
    );
  }
  return (
    <Section tone={p.tone ?? 'raised'} size="md">
      {p.title && (
        <BlockTitle as={p.titleAs ?? 'h3'} className="mb-6">
          {p.title}
        </BlockTitle>
      )}
      <dl className="m-0 grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
        {p.items.map((item) => (
          <div key={item.label} className="bg-ink px-6 py-6">
            <dt className="text-[length:var(--he-label-size,10px)] tracking-[var(--he-label-tracking,0.14em)] text-[color:var(--he-label-color,var(--color-smoke))] he-lbl">{item.label}</dt>
            <dd className="m-0 mt-2 text-[length:var(--he-block-text,16px)] text-bone">{item.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

/**
 * Vertical space, optionally with a rule across it.
 *
 * The heights travel as custom properties rather than as a `height` in the
 * style attribute, because an inline style cannot carry a media query and the
 * mobile height has to be a real breakpoint rather than a guess.
 */
/* P3-B4 — what can sit in the middle of a divider. */
const ORNAMENTS: Record<string, React.ReactNode> = {
  dot: <span className="he-div__dot" />,
  diamond: <span className="he-div__diamond" />,
  star: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
    </svg>
  ),
  asterisk: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
    </svg>
  ),
};

export function SpacerBlock(p: P<'spacer'>) {
  const hasLine = p.line !== 'none';
  const middle = Boolean(p.label) || p.ornament !== 'none';
  // The original solid, full-width rule renders exactly as it always has.
  const original = p.lineStyle === 'solid' && p.lineWidth === 'full' && !middle;
  return (
    <div
      aria-hidden={!hasLine && !p.label ? 'true' : undefined}
      className="he-spacer"
      style={
        {
          '--he-spacer-h': p.height,
          ...(p.heightMobile ? { '--he-spacer-hm': p.heightMobile } : {}),
        } as React.CSSProperties
      }
    >
      {original
        ? hasLine && (
            <div className="shell">
              <hr className={cn('m-0 border-0 border-t-2', LINE_TONE[p.line as keyof typeof LINE_TONE])} />
            </div>
          )
        : (hasLine || middle) && (
            <div className="shell">
              <div
                className={cn('he-div', `is-${p.lineStyle}`, `is-w-${p.lineWidth}`, `is-${p.align}`, `is-c-${p.line}`, middle && 'has-middle')}
                role={p.label ? 'separator' : undefined}
                aria-label={p.label || undefined}
              >
                {hasLine && <span className="he-div__line" />}
                {middle && (
                  <span className="he-div__mid" aria-hidden="true">
                    {p.ornament !== 'none' && <span className="he-div__orn">{ORNAMENTS[p.ornament]}</span>}
                    {p.label && <span>{p.label}</span>}
                  </span>
                )}
                {hasLine && middle && <span className="he-div__line" />}
              </div>
            </div>
          )}
    </div>
  );
}

const LINE_TONE = {
  hairline: 'border-hairline',
  rule: 'border-rule',
  accent: 'border-flare',
} as const;

/**
 * A diagram as its own block.
 *
 * Rendered inside a Section so it behaves at the top level of a page; inside a
 * column the `.he-nested` rules strip that chrome, so it fills the column.
 */
export function FigureBlock(p: P<'figure'>) {
  if (p.kind === 'layers' && p.labels.length === 0) return null;
  return (
    <Section size="md" rule={false}>
      {p.kind === 'converge' ? (
        <ConvergeFigure labels={p.labels} style={p.style} />
      ) : (
        <LayersFigure labels={p.labels} style={p.style} />
      )}
    </Section>
  );
}
