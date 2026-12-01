import type { z } from 'zod';
import { Icon, SocialIcon } from '@/components/site/icons';
import { Eyebrow } from '@/components/ui/Eyebrow';
import type { blockSchemas } from '@/lib/blocks';
import { SOCIAL_LABELS, type SocialNetwork } from '@/lib/navigation';
import { buttonPadProps } from '@/lib/buttonPad';
import { isColor, isLength } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { BlockHead, BlockTitle } from '../parts';
import { RotatingWords, ShowAll, TeamSplit, TypingWords } from './elements-client';
import { KineticText } from './KineticText';
import { MediaFill } from './media';
import { SmartLink } from './SmartLink';
import { withHighlight } from './highlight';

/* ═══════════════════════════════════════════════════════════════════════════
   Package 2 elements, server half (EL1 heading, EL2 buttons, EL8 team)
   ───────────────────────────────────────────────────────────────────────────
   The interactive ones — message, progress, countdown, pricing and the
   switchable team profile — are in elements-client.tsx.
   ═══════════════════════════════════════════════════════════════════════════ */

type P<T extends keyof typeof blockSchemas> = z.output<(typeof blockSchemas)[T]>;

const TONES = { base: '', raised: 'is-raised', flare: 'is-flare' } as const;
const toneClass = (tone?: keyof typeof TONES) => TONES[tone ?? 'base'];

export { SmartLink };

/* ── EL1: heading ─────────────────────────────────────────────────────────── */

export function HeadingBlock(p: P<'heading'>) {
  const kinetic = p.animation === 'kinetic';
  const title = (
    <BlockTitle as={p.titleAs ?? 'h2'} className={cn('he-hd__title', p.size === 'lede' && 'type-lede', p.textStyle !== 'solid' && `is-text-${p.textStyle}`)}>
      {kinetic ? (
        // SC3 — the old statement block's scroll-lit words; the highlight and typed words step aside.
        <KineticText text={p.title} as="span" />
      ) : (
        <>
          {withHighlight(p.title, p.highlight, p.highlightStyle)}
          {p.rotating.length > 0 && (
            <>
              {' '}
              {p.rotateEffect === 'typing' ? (
                <TypingWords words={p.rotating} speed={p.typingSpeed} />
              ) : (
                <RotatingWords words={p.rotating} effect={p.rotateEffect} />
              )}
            </>
          )}
        </>
      )}
    </BlockTitle>
  );
  const divider = p.divider !== 'none' && <span className={cn('he-hd__divider', `is-${p.divider}`)} aria-hidden="true" />;
  // 3.33 — the subtitle's own width and the space above it; checked again, as they land in a style attribute.
  const subStyle = {
    ...(p.subtitleWidth && isLength(p.subtitleWidth) ? { '--he-hd-sub-w': p.subtitleWidth } : {}),
    ...(p.subtitleWidthMobile && isLength(p.subtitleWidthMobile) ? { '--he-hd-sub-w-m': p.subtitleWidthMobile } : {}),
    ...(p.subtitleGap && isLength(p.subtitleGap) ? { '--he-hd-sub-gap': p.subtitleGap } : {}),
    ...(p.subtitleGapMobile && isLength(p.subtitleGapMobile) ? { '--he-hd-sub-gap-m': p.subtitleGapMobile } : {}),
  } as React.CSSProperties;
  const subtitle = p.subtitle && (
    <p className={cn('he-lbody he-hd__sub', p.subtitleWidth && 'has-w', p.subtitleWidthMobile && 'has-w-m', p.subtitleGap && 'has-gap', p.subtitleGapMobile && 'has-gap-m')} style={Object.keys(subStyle).length ? subStyle : undefined}>
      {p.subtitle}
    </p>
  );

  return (
    <section className={cn('he-lsec he-hd', toneClass(p.tone), `is-${p.align}`, `is-${p.size}`, `is-${p.layout}`, p.alignMobile && p.alignMobile !== p.align && `is-m-${p.alignMobile}`)}>
      <div className="shell he-hd__inner">
        {p.badge && <span className="he-hd__badge">{p.badge}</span>}
        {p.eyebrow && <Eyebrow className={p.align === 'center' ? 'justify-center' : undefined}>{p.eyebrow}</Eyebrow>}
        {p.layout === 'split' ? (
          <div className={cn('he-hd__split', `is-v-${p.splitAlign}`)}>
            <div>
              {title}
              {divider}
            </div>
            {subtitle}
          </div>
        ) : (
          <>
            {title}
            {divider}
            {subtitle}
          </>
        )}
      </div>
    </section>
  );
}

/* ── EL2: buttons ─────────────────────────────────────────────────────────── */

const BUTTON_ICON = {
  arrow: <Icon.ArrowRight size={16} />,
  plus: <Icon.Plus size={16} />,
  play: <Icon.Play size={14} />,
  mail: <Icon.Mail size={16} />,
} as const;

export function ButtonsBlock(p: P<'buttons'>) {
  return (
    <section className={cn('he-lsec he-btns-sec', toneClass(p.tone))}>
      <div className={cn('shell he-btns', `is-${p.align}`, p.fullWidth && 'is-full', p.keepWidthMobile && 'is-keep-m')}>
        {p.items.map((b, i) => {
          const icon = b.icon === 'none' ? null : BUTTON_ICON[b.icon];
          const own = buttonPadProps(b.pad);
          return (
            <SmartLink
              key={b.href + i}
              href={b.href}
              label={b.iconOnly ? b.label : undefined}
              className={cn('he-cbtn', `is-${b.style}`, `is-${p.size}`, b.iconOnly && 'is-icon-only', b.shadow && 'has-shadow', own.className)}
              style={own.style}
            >
              {icon && b.iconSide === 'left' && icon}
              {!b.iconOnly && <span>{b.label}</span>}
              {icon && (b.iconSide === 'right' || b.iconOnly) && b.iconSide !== 'left' && icon}
            </SmartLink>
          );
        })}
      </div>
    </section>
  );
}

/* ── EL8: team ────────────────────────────────────────────────────────────── */

export function SocialRow({ links, className }: { links: { network: SocialNetwork; href: string }[]; className?: string }) {
  if (links.length === 0) return null;
  return (
    <ul className={cn('he-team__links', className)}>
      {links.map((l) => (
        <li key={l.network + l.href}>
          <a href={l.href} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_LABELS[l.network]}>
            <SocialIcon network={l.network} />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function TeamBlock(p: P<'team'>) {
  const head = <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} />;

  if (p.variant === 'split') {
    return (
      <section className={cn('he-lsec he-team', toneClass(p.tone))}>
        <div className="shell">
          {head}
          <TeamSplit members={p.members} hover={p.hover} />
        </div>
      </section>
    );
  }

  // 3.29 — the first so many, the rest behind a button.
  const initial = p.initial && p.initial < p.members.length ? p.initial : undefined;
  // 3.33 — a number of its own on phones: each tier hides its own later members.
  const initialPhone = p.initialMobile && p.initialMobile < p.members.length ? p.initialMobile : undefined;
  const tiered = p.initialMobile !== undefined;
  const hidesSome = tiered ? initial !== undefined || initialPhone !== undefined : initial !== undefined;
  const laterClass = (i: number) =>
    tiered ? cn(initial !== undefined && i >= initial && 'is-later-d', initialPhone !== undefined && i >= initialPhone && 'is-later-m') : initial !== undefined && i >= initial && 'is-later';
  const showAll = hidesSome && <ShowAll label={p.moreLabel} look={p.moreStyle} arrow={p.moreArrow} arrowMobile={p.moreArrowMobile} gap={p.moreGap && isLength(p.moreGap) ? p.moreGap : undefined} gapMobile={p.moreGapMobile && isLength(p.moreGapMobile) ? p.moreGapMobile : undefined} tier={tiered ? (initial === undefined ? 'phones' : initialPhone === undefined ? 'wide' : undefined) : undefined} />;
  const moreClass = cn(hidesSome && 'has-more', tiered && 'has-tier-more');

  if (p.variant === 'portrait') {
    return (
      <section className={cn('he-lsec he-team', toneClass(p.tone), moreClass)}>
        <div className="shell">
          {head}
          <ul
            className={cn('he-team__grid he-swipe-track is-portrait', `is-hover-${p.hover}`, p.cardPadding && 'has-pad', p.cardPaddingMobile && 'has-pad-m', p.photoGap && 'has-photo-gap', p.photoGapMobile && 'has-photo-gap-m', p.photoFit && `is-photo-${p.photoFit}`, p.photoPosition && 'has-photo-at', p.cardRatio && 'has-ratio', p.cardRatioMobile && 'has-ratio-m', p.columnsMobile === 1 && 'is-cols-m-1')}
            style={
              {
                '--cols': p.columns,
                ...(p.cardPadding ? { '--he-team-pad': p.cardPadding } : {}),
                ...(p.cardPaddingMobile ? { '--he-team-pad-m': p.cardPaddingMobile } : {}),
                ...(p.photoGap ? { '--he-team-photo-gap': p.photoGap } : {}),
                ...(p.photoGapMobile ? { '--he-team-photo-gap-m': p.photoGapMobile } : {}),
                ...(p.photoPosition ? { '--he-team-photo-at': p.photoPosition } : {}),
                ...(p.cardRatio ? { '--he-team-ratio': p.cardRatio } : {}),
                ...(p.cardRatioMobile ? { '--he-team-ratio-m': p.cardRatioMobile } : {}),
              } as React.CSSProperties
            }
          >
            {p.members.map((m, i) => (
              <li
                key={m.name + i}
                className={cn('he-team__member', laterClass(i))}
                style={m.color && isColor(m.color) ? ({ '--he-team-card': m.color } as React.CSSProperties) : undefined}
              >
                <h3 className="he-team__name" style={m.nameColor && isColor(m.nameColor) ? { color: m.nameColor } : undefined}>
                  {m.name}
                </h3>
                {m.role && <p className="he-team__role">{m.role}</p>}
                {m.imageUrl && (
                  <div className="he-team__figure">
                    <MediaFill imageUrl={m.imageUrl} alt={m.name} className="he-fill" />
                  </div>
                )}
              </li>
            ))}
          </ul>
          {showAll}
        </div>
      </section>
    );
  }

  return (
    <section className={cn('he-lsec he-team', toneClass(p.tone), moreClass)}>
      <div className="shell">
        {head}
        <ul className={cn('he-team__grid he-swipe-track', `is-${p.variant}`, `is-hover-${p.hover}`, p.columnsMobile === 1 && 'is-cols-m-1')} style={{ '--cols': p.columns } as React.CSSProperties}>
          {p.members.map((m, i) => (
            <li key={m.name + i} className={cn('he-team__member', laterClass(i))}>
              <div className="he-team__photo">
                <MediaFill imageUrl={m.imageUrl} alt={m.name} className="he-fill" />
                {p.variant === 'overlay' && (m.bio || m.links.length > 0) && (
                  <div className="he-team__overlay">
                    {m.bio && <p>{m.bio}</p>}
                    <SocialRow links={m.links} />
                  </div>
                )}
              </div>
              <h3 className="he-team__name">{m.name}</h3>
              {m.role && <p className="he-team__role">{m.role}</p>}
              {p.variant === 'cards' && (
                <>
                  {m.bio && <p className="he-team__bio">{m.bio}</p>}
                  <SocialRow links={m.links} />
                </>
              )}
              {p.variant === 'overlay' && (m.bio || m.links.length > 0) && (
                /* Touch screens have no hover: the same details show under the photo there. */
                <div className="he-team__touch">
                  {m.bio && <p className="he-team__bio">{m.bio}</p>}
                  <SocialRow links={m.links} />
                </div>
              )}
            </li>
          ))}
        </ul>
        {showAll}
      </div>
    </section>
  );
}
