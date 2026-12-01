import Link from '@/components/ui/SiteLink';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Card, CardGrid } from '@/components/ui/Card';
import { Section } from '@/components/ui/Section';
import { cn } from '@/lib/utils';
import { blockSchemas } from '@/lib/blocks';
import { messageReader } from '@/lib/messages';
import { blogIndexPath, pagedPath, postPath, type Permalinks } from '@/lib/permalinks';
import { getMessages } from '@/server/content/messages';
import { getPermalinks } from '@/server/routing/config';
import { Pagination, resultRange } from '@/components/site/Pagination';
import type { Paging } from '@/server/content/resolve';
import { getServiceCatalogue } from '@/server/content/services';
import { cardDate } from '@/lib/dates';
import { listPosts } from '@/server/content/posts';
import { pictureZoom } from '@/lib/pictureZoom';
import type { Locale } from '@/lib/locales';
import { BlockHead } from './parts';
import { PostPager } from './library/PostPager';
import { Carousel } from './library/Carousel';
import { SiteImg } from '@/components/ui/SiteImg';
import { CARD_TIERS, resolveBlog, TINT_STOPS, titleClamp, type PostCardOptions } from '@/lib/blog';
import { getTheme } from '@/server/content/theme';
import { isColor, isLength } from '@/lib/theme';
import { cardHoverProps, wantsTilt } from '@/lib/cardHover';
import { arrowCursor } from '@/lib/pointerArrow';
import { typeVars } from '@/lib/typeStyle';
import { CardTilt } from '@/components/site/CardTilt';

type P<T extends keyof typeof blockSchemas> = z.output<(typeof blockSchemas)[T]>;

/** Service index — reads the canonical catalogue, never props. */
export async function ServicesIndexBlock(p: P<'servicesIndex'>) {
  const [catalogue, messages] = await Promise.all([getServiceCatalogue(), getMessages()]);
  const readMore = messageReader(messages)('block.readMore');
  const list =
    p.tier === 'primary' ? catalogue.primary : p.tier === 'secondary' ? catalogue.secondary : catalogue.all;
  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      <CardGrid cols={3}>
        {list.map((s) => (
          <Card
            key={s.slug}
            eyebrow={p.eyebrows === 'none' ? undefined : s.tier === 'primary' ? p.primaryLabel || 'Core' : p.secondaryLabel || 'Specialist'}
            title={s.title}
            href={s.path}
            moreLabel={readMore}
          >
            {s.blurb}
          </Card>
        ))}
      </CardGrid>
    </Section>
  );
}

type T = ReturnType<typeof messageReader>;

/** What a list needs besides its posts: where they live, and the words around them. */
type ListContext = { permalinks: Permalinks; t: T };

/**
 * Post list — queries published posts, filtered by kind and/or category.
 *
 * `paging` is handed down by the renderer to the one list on a page that
 * pages on the server (`pagination: 'server'`): it says which page this is,
 * so the list reads that slice and prints real links to the others.
 */
export async function PostListBlock(p: P<'postList'> & { paging?: Paging; blockId?: string; locale?: Locale }) {
  const [permalinks, messages] = await Promise.all([getPermalinks(), getMessages()]);
  const t = messageReader(messages);
  const ctx: ListContext = { permalinks, t };
  const server = p.pagination === 'server';
  const paging = server ? p.paging : undefined;
  const posts = await listPosts({
    kind: p.kind === 'all' ? undefined : p.kind,
    categorySlug: p.categorySlug,
    limit: p.limit,
    offset: paging ? (paging.number - 1) * p.limit : 0,
    // 3.37 — the page's language: a translated page lists its own language's posts.
    locale: p.locale,
  });
  const listId = paging ? `he-list-${p.blockId ?? 'posts'}` : undefined;
  const pager = paging && (
    <>
      <Pagination
        current={paging.number}
        total={paging.total}
        href={(n) => pagedPath(paging.base, n, permalinks)}
        style={p.pager}
        labels={{
          nav: t('archive.pagination'),
          previous: t('archive.previousPage'),
          next: t('archive.nextPage'),
          page: (n) => t('archive.page', { n }),
          loadMore: t('archive.loadMore'),
          loading: t('archive.loading'),
        }}
        listId={listId}
      />
    </>
  );
  const count = paging && p.resultCount && (
    <p className="he-result-count label-mono mb-8">{t('archive.resultCount', resultRange(paging.number, p.limit, paging.count))}</p>
  );
  // Past this point `server` behaves like `none`: every post of this page is in the HTML.
  const view = { ...p, pagination: server ? ('none' as const) : p.pagination };
  const indexHref = blogIndexPath(permalinks);

  // 3.24 — titles cut to two or three lines.
  const clamp = titleClamp(p.card);

  if (p.variant === 'news') {
    // CT13 — cover image with a type chip, title, date and excerpt.
    return (
      <Section tone={p.tone ?? 'base'} size="lg">
        <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} align="center" className="mb-10" />
        {posts.length === 0 ? (
          <p className="m-0 text-center text-[length:var(--he-block-text,16px)] text-smoke">{t('blog.nothingHere')}</p>
        ) : (
          <>
            {count}
            <ul className={cn('he-news he-swipe-track', clamp.className, titleLine(p.card))} id={listId} style={{ '--cols': p.columns, ...clamp.style } as React.CSSProperties}>
              {posts.map((post) => (
                <li key={post.id} {...cardHoverProps(p.card?.hover)}>
                  <Link href={postPath(permalinks, post)} className="he-news__card">
                    <div className={cn('he-news__media', !post.coverUrl && 'he-media-empty')}>
                      {post.coverUrl && (
                        <SiteImg src={post.coverUrl} alt="" className="he-fill" loading="lazy" sizes="third" />
                      )}
                      <span className="he-news__chip">{chipFor(post, t)}</span>
                    </div>
                    <div className="he-news__body">
                      <h3 className="he-news__title">{post.title}</h3>
                      {post.publishedAt && (
                        <time className="he-news__date" dateTime={post.publishedAt.toISOString()}>
                          {cardDate(post.publishedAt, post.locale)}
                        </time>
                      )}
                      {post.excerpt && <p className="he-news__excerpt">{post.excerpt}</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            {wantsTilt(p.card?.hover) && <CardTilt />}
            {pager ?? (
              <div className="he-news__all">
                <Button href={indexHref} variant="outline">
                  {t('blog.viewAll')}
                </Button>
              </div>
            )}
          </>
        )}
      </Section>
    );
  }

  if (p.variant === 'featured') return <FeaturedPosts p={view} posts={posts} ctx={ctx} />;
  if (p.variant === 'carousel') {
    const carousel = postCarousel(view, posts, ctx);
    // With nothing published, or a post the slider cannot show, the list layout says so plainly.
    return carousel ? (
      <Carousel {...carousel} />
    ) : (
      <PostLayouts p={{ ...view, variant: 'list' }} posts={posts} ctx={ctx} listId={listId} pager={pager} count={count} />
    );
  }
  if (p.variant !== 'cards') return <PostLayouts p={view} posts={posts} ctx={ctx} listId={listId} pager={pager} count={count} />;
  // 3.28 — the archive's own cards: its look (lib/blogCss), gap and reading-time weight.
  const archive = p.archiveCards ? resolveBlog((await getTheme()).blog).look.card : null;

  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      {posts.length === 0 ? (
        <p className="m-0 text-[length:var(--he-block-text,16px)] text-smoke">{t('blog.nothingHere')}</p>
      ) : (
        <>
          {count}
          <CardGrid
            cols={p.columns}
            id={listId}
            className={cn(archive && 'he-pcards', clamp.className)}
            gapSize={archive?.gap}
            style={
              p.card?.image && p.card.ratio
                ? ({ '--he-ucard-ratio': p.card.ratio.replace('/', ' / '), ...clamp.style } as React.CSSProperties)
                : clamp.className
                  ? (clamp.style as React.CSSProperties)
                  : undefined
            }
          >
            {posts.map((post) => (
              <Card
                key={post.id}
                eyebrow={
                  p.card?.categoryPlace === 'under' ? (
                    // 3.23 — the category moved under the title: the line is the date alone. (3.28) And the reading time, when the card asks — in a weight of its own with the archive's cards.
                    archive?.readingWeight && post.publishedAt && p.card?.readingTime ? (
                      <>
                        {cardDate(post.publishedAt, post.locale)}
                        <span className="he-ucard__rt">{` · ${post.readingMinutes} ${t('blog.minRead')}`}</span>
                      </>
                    ) : (
                      [post.publishedAt ? cardDate(post.publishedAt, post.locale) : '', p.card?.readingTime ? `${post.readingMinutes} ${t('blog.minRead')}` : ''].filter(Boolean).join(' · ') || undefined
                    )
                  ) : (
                    <>
                      {chipFor(post, t)}
                      {post.publishedAt ? ` — ${cardDate(post.publishedAt, post.locale)}` : ''}
                      {p.card?.readingTime ? ` · ${post.readingMinutes} ${t('blog.minRead')}` : ''}
                    </>
                  )
                }
                title={post.title}
                href={postPath(permalinks, post)}
                hover={p.card?.hover}
                moreLabel={t('blog.readMore')}
                more={p.card?.readMore !== false}
                media={
                  p.card?.image
                    ? post.coverUrl
                      ? <SiteImg src={post.coverUrl} alt="" className="he-fill" loading="lazy" decoding="async" sizes="third" />
                      : <span className="he-fill he-media-empty" aria-hidden="true" />
                    : undefined
                }
              >
                {/* 3.23 — the category as a chip under the title, and the excerpt only when wanted. */}
                {p.card?.categoryPlace === 'under' && <span className="he-chip he-card__chip">{chipFor(post, t)}</span>}
                {p.card?.excerpt !== false && post.excerpt}
              </Card>
            ))}
          </CardGrid>
          {wantsTilt(p.card?.hover) && <CardTilt />}
        </>
      )}
      {pager ?? (posts.length > 0 && p.allLink !== false && <AllWriting href={indexHref} t={t} />)}
    </Section>
  );
}

/** The link under a list to the whole blog. */
function AllWriting({ href, t }: { href: string; t: T }) {
  return (
    <Link
      href={href}
      className="mt-9 inline-flex text-[length:var(--he-label-size,11px)] tracking-[var(--he-label-tracking,0.12em)] text-[color:var(--he-label-color,var(--color-flare-soft))] hover:text-flare-hot he-lbl"
    >
      {t('blog.allWriting')} →
    </Link>
  );
}

type PostRow = Awaited<ReturnType<typeof listPosts>>[number];

const chipFor = (post: PostRow, t: T) => (post.kind === 'research' ? t('blog.research') : post.categoryName ?? t('blog.article'));

/**
 * P3-B6 — the posts as the carousel's cards, so they share its arrows, dots,
 * swiping and pause rules. Built through the carousel's own schema; null when
 * there is nothing to show.
 */
function postCarousel(p: P<'postList'>, posts: PostRow[], { permalinks, t }: ListContext) {
  if (posts.length === 0) return null;
  const result = blockSchemas.carousel.safeParse({
    tone: p.tone,
    mode: 'cards',
    eyebrow: p.eyebrow?.slice(0, 80),
    title: p.title?.slice(0, 160),
    titleAs: p.titleAs,
    intro: p.intro?.slice(0, 400),
    link: p.allLink === false ? undefined : { label: t('blog.allWriting'), href: blogIndexPath(permalinks) },
    slides: posts.slice(0, 24).map((post) => ({
      eyebrow: [chipFor(post, t), post.publishedAt ? cardDate(post.publishedAt, post.locale) : ''].filter(Boolean).join(' · ').slice(0, 80),
      title: post.title.slice(0, 160),
      body: post.excerpt ? post.excerpt.slice(0, 600) : undefined,
      imageUrl: post.coverUrl ?? undefined,
      alt: '',
      href: postPath(permalinks, post),
      buttonLabel: t('blog.read'),
    })),
    perView: { base: p.columns, tablet: 2, mobile: 1.15 },
  });
  return result.success ? result.data : null;
}

/** P3-B6 — one large post, the rest as a list beside it (a magazine front page). */
function FeaturedPosts({ p, posts, ctx: { permalinks, t } }: { p: P<'postList'>; posts: PostRow[]; ctx: ListContext }) {
  const [lead, ...rest] = posts;
  const date = (post: PostRow) =>
    post.publishedAt && (
      <time className="he-feat__date" dateTime={post.publishedAt.toISOString()}>
        {cardDate(post.publishedAt, post.locale)}
      </time>
    );
  const cover = (post: PostRow) =>
    post.coverUrl ? (
      <SiteImg src={post.coverUrl} alt="" className="he-fill" loading="lazy" decoding="async" sizes="third" />
    ) : (
      <span className="he-fill he-media-empty" aria-hidden="true" />
    );

  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      {!lead ? (
        <p className="m-0 text-[length:var(--he-block-text,16px)] text-smoke">{t('blog.nothingHere')}</p>
      ) : (
        <div className={cn('he-feat', rest.length === 0 && 'is-single')}>
          <Link href={postPath(permalinks, lead)} className="he-feat__lead">
            <div className="he-feat__media">{cover(lead)}</div>
            <span className="he-plst__chip">{chipFor(lead, t)}</span>
            <h3 className="he-feat__title">{lead.title}</h3>
            {date(lead)}
            {lead.excerpt && <p className="he-feat__excerpt">{lead.excerpt}</p>}
          </Link>
          {rest.length > 0 && (
            <ul className="he-feat__list">
              {rest.map((post) => (
                <li key={post.id}>
                  <Link href={postPath(permalinks, post)} className="he-feat__item">
                    <div className="he-feat__thumb">{cover(post)}</div>
                    <div>
                      <span className="he-plst__chip">{chipFor(post, t)}</span>
                      <h3 className="he-feat__itemtitle">{post.title}</h3>
                      {date(post)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {lead && p.allLink !== false && <AllWriting href={blogIndexPath(permalinks)} t={t} />}
    </Section>
  );
}

/** 3.38.5 — the title's underline under the pointer: off, or kept on over the site's own default; unset adds nothing. */
function titleLine(card: { titleUnderline?: boolean } | undefined): string | undefined {
  return card?.titleUnderline === false ? 'no-title-line' : card?.titleUnderline === true ? 'has-title-line' : undefined;
}

export type PostListVariant = 'list' | 'minimal' | 'overlay' | 'compact' | 'wide';

/** The V6 layouts on their own: the post-list block, and the blog's own index pages (BL1). */
export function PostCollection({
  posts,
  variant,
  columns = 3,
  pagination = 'none',
  perPage = 6,
  permalinks,
  labels = { research: 'Research', article: 'Article' },
  listId,
  card = {},
}: {
  posts: PostRow[];
  variant: PostListVariant;
  columns?: 2 | 3;
  pagination?: 'none' | 'more' | 'pages';
  perPage?: number;
  permalinks: Permalinks;
  /** The chip on a post with no category, in the reader's language. */
  labels?: { research: string; article: string; minRead?: string; readMore?: string };
  /** The id "Load more" finds this list by in the next page's HTML. */
  listId?: string;
  /** What each card shows (2.18); unset is what these layouts always showed. */
  card?: PostCardOptions;
}) {
  const minimal = variant === 'minimal';
  const moves = cardHoverProps(card.hover);
  const withExcerpt = variant === 'list' || variant === 'wide' || variant === 'overlay';

  // 3.37 — the overlay cards on phones: a height for each card in turn, the last for the rest; checked again, as they land in a style attribute.
  const heights = variant === 'overlay' && Array.isArray(card.heightsMobile) ? card.heightsMobile.filter((h) => typeof h === 'string' && isLength(h)).map((h) => h.trim()) : [];
  const items = posts.map((post, index) => {
    const chipText = post.kind === 'research' ? labels.research : (post.categoryName ?? labels.article);
    const date = card.date !== false && post.publishedAt && (
      <time className="he-plst__date" dateTime={post.publishedAt.toISOString()}>
        {cardDate(post.publishedAt, post.locale)}
      </time>
    );
    return (
      <li key={post.id} className={cn('he-plst__item', moves.className)} style={heights.length ? ({ ...moves.style, '--he-plst-hi': heights[Math.min(index, heights.length - 1)] } as React.CSSProperties) : moves.style}>
        <Link href={postPath(permalinks, post)} className="he-plst__link">
          {/* 3.38 — the post's own cover framing. */}
          {!minimal && (
            <div className={cn('he-plst__media', ...pictureZoom(post.cover).className)} style={post.cover && pictureZoom(post.cover).className.length ? (pictureZoom(post.cover).style as React.CSSProperties) : undefined}>
              {post.coverUrl ? (
                <SiteImg src={post.coverUrl} alt="" className="he-fill" loading="lazy" decoding="async" sizes="third" />
              ) : (
                <span className="he-fill he-media-empty" aria-hidden="true" />
              )}
            </div>
          )}
          {minimal && date}
          <div className="he-plst__text">
            {card.category !== false && card.categoryPlace !== 'under' && <span className="he-plst__chip">{chipText}</span>}
            <h3 className="he-plst__title">{post.title}</h3>
            {/* 3.23 — the category as a chip under the title instead. */}
            {card.category !== false && card.categoryPlace === 'under' && <span className="he-plst__chip is-under">{chipText}</span>}
            {!minimal && date}
            {card.readingTime && labels.minRead && <span className="he-plst__read">{`${post.readingMinutes} ${labels.minRead}`}</span>}
            {/* 3.23 — the excerpt on or off, whatever the layout draws. */}
            {(card.excerpt ?? withExcerpt) && post.excerpt && <p className="he-plst__excerpt">{post.excerpt}</p>}
            {card.readMore && labels.readMore && <span className="he-plst__more he-more">{labels.readMore} <span className="he-more__icon" aria-hidden="true">→</span></span>}
          </div>
          {/* 3.29 — the round arrow over an overlay card. */}
          {variant === 'overlay' && card.arrow === true && (
            <span className="he-plst__go" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l6-6M4 3h5v5" />
              </svg>
            </span>
          )}
          {minimal && (
            <span className="he-plst__arrow" aria-hidden="true">
              →
            </span>
          )}
        </Link>
      </li>
    );
  });

  const clamp = titleClamp(card);
  // 3.29 — the overlay cards' reveal, tint and height; checked again, as they land in a style attribute.
  const overlay = variant === 'overlay';
  const tint = overlay && card.tint && isColor(card.tint) ? card.tint : undefined;
  const height = overlay && card.height && isLength(card.height) ? card.height : undefined;
  // 3.33 — the words' own types, the phone height and padding, and the pointer as the arrow.
  const heightMobile = overlay && card.heightMobile && isLength(card.heightMobile) ? card.heightMobile : undefined;
  // 3.37 — the words' spacing and the excerpt's lines and width; the overlay's stops, the tiers that wait for the pointer, the picture's own box.
  const okLength = (v: unknown) => (typeof v === 'string' && isLength(v) ? v.trim() : undefined);
  const textGap = okLength(card.textGap);
  const textGapMobile = okLength(card.textGapMobile);
  const excerptLines = typeof card.excerptLines === 'number' && Number.isInteger(card.excerptLines) && card.excerptLines >= 1 && card.excerptLines <= 6 ? card.excerptLines : undefined;
  const excerptWidth = okLength(card.excerptWidth);
  const stops = overlay && typeof card.tintStops === 'string' && TINT_STOPS.test(card.tintStops.trim()) ? card.tintStops.trim() : undefined;
  const revealShown = overlay && card.reveal && Array.isArray(card.revealAt) ? CARD_TIERS.filter((tier) => !card.revealAt!.includes(tier)) : [];
  const box = (b: { width?: string; height?: string } | undefined) => (b && (okLength(b.width) || okLength(b.height)) ? { width: okLength(b.width), height: okLength(b.height) } : undefined);
  const imageBox = overlay ? box(card.imageBox) : undefined;
  const imageBoxMobile = overlay ? box(card.imageBoxMobile) : undefined;
  const listClass = cn(
    'he-plst he-swipe-track',
    `is-${variant}`,
    card.ratio && 'has-ratio',
    clamp.className,
    overlay && card.reveal && 'is-reveal',
    tint && 'has-tint',
    card.titleType && 'has-title-type',
    card.chipType && 'has-chip-type',
    card.excerptType && 'has-excerpt-type',
    heightMobile && 'has-h-m',
    overlay && card.textPadding && 'has-pad',
    overlay && card.textPaddingMobile && 'has-pad-m',
    card.arrow === 'pointer' && 'has-arrow-pointer',
    textGap && 'has-tg',
    textGapMobile && 'has-tg-m',
    excerptLines && 'has-excerpt-lines',
    excerptWidth && 'has-excerpt-w',
    stops && 'has-stops',
    ...revealShown.map((tier) => `is-shown-${tier}`),
    imageBox && 'has-ibox',
    imageBoxMobile && 'has-ibox-m',
    heights.length > 0 && 'has-hs-m',
    titleLine(card),
  );
  const style = {
    '--cols': columns,
    ...(card.ratio ? { '--he-plst-ratio': card.ratio.replace('/', ' / ') } : {}),
    ...clamp.style,
    ...(tint ? { '--he-plst-tint': tint } : {}),
    ...(height ? { '--he-plst-h': height } : {}),
    ...typeVars('plst-t', card.titleType),
    ...typeVars('plst-c', card.chipType),
    ...typeVars('plst-e', card.excerptType),
    ...(heightMobile ? { '--he-plst-h-m': heightMobile } : {}),
    ...(overlay && card.textPadding ? { '--he-plst-pad': card.textPadding } : {}),
    ...(overlay && card.textPaddingMobile ? { '--he-plst-pad-m': card.textPaddingMobile } : {}),
    ...(card.arrow === 'pointer' ? { '--he-plst-cursor': arrowCursor(card.arrowColor, card.arrowGlyph, card.arrowSize) } : {}),
    ...(textGap ? { '--he-plst-tg': textGap } : {}),
    ...(textGapMobile ? { '--he-plst-tg-m': textGapMobile } : {}),
    ...(excerptLines ? { '--he-plst-el': excerptLines } : {}),
    ...(excerptWidth ? { '--he-plst-ew': excerptWidth } : {}),
    ...(stops ? { '--he-plst-stops': stops } : {}),
    ...(imageBox?.width ? { '--he-plst-iw': imageBox.width } : {}),
    ...(imageBox?.height ? { '--he-plst-ih': imageBox.height } : {}),
    ...(imageBoxMobile?.width ? { '--he-plst-iw-m': imageBoxMobile.width } : {}),
    ...(imageBoxMobile?.height ? { '--he-plst-ih-m': imageBoxMobile.height } : {}),
  } as React.CSSProperties;

  const tilt = wantsTilt(card.hover) && <CardTilt />;
  if (pagination === 'none') {
    return (
      <>
        <ul className={listClass} style={style} id={listId}>
          {items}
        </ul>
        {tilt}
      </>
    );
  }
  return (
    <>
      <PostPager items={items} perPage={perPage} mode={pagination} className={listClass} style={style} />
      {tilt}
    </>
  );
}

/** V6 — list, minimal, text over the cover, compact and wide layouts, optionally a few at a time. */
function PostLayouts({
  p,
  posts,
  ctx: { permalinks, t },
  listId,
  pager,
  count,
}: {
  p: P<'postList'>;
  posts: PostRow[];
  ctx: ListContext;
  listId?: string;
  pager?: React.ReactNode;
  count?: React.ReactNode;
}) {
  return (
    <Section tone={p.tone ?? 'base'} size="lg">
      <BlockHead eyebrow={p.eyebrow} title={p.title} titleAs={p.titleAs} intro={p.intro} className="mb-9" />
      {posts.length === 0 ? (
        <p className="m-0 text-[length:var(--he-block-text,16px)] text-smoke">{t('blog.nothingHere')}</p>
      ) : (
        <>
          {count}
          <PostCollection
            posts={posts}
            variant={p.variant as PostListVariant}
            columns={p.columns}
            pagination={p.pagination === 'server' ? 'none' : p.pagination}
            perPage={p.perPage}
            permalinks={permalinks}
            labels={{ research: t('blog.research'), article: t('blog.article'), minRead: t('blog.minRead'), readMore: t('blog.readMore') }}
            listId={listId}
            card={p.card}
          />
        </>
      )}
      {pager ?? (posts.length > 0 && p.allLink !== false && <AllWriting href={blogIndexPath(permalinks)} t={t} />)}
    </Section>
  );
}
