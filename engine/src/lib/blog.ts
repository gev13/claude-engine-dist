import { z } from 'zod';
import { isUsableLength } from './lengthGrammar';
import { FOCUS } from './pictureZoom';
import { type CardHover, cardHoverSchema } from './cardHover';
import { SHARE_NETWORKS, type ShareNetwork } from './share';
import { type TypeStyle, typeStyleSchema } from './typeStyle';

/** 3.22 — a plain length (80px, 5rem, 0). Kept here rather than imported: theme.ts imports this file. */
/* 3.38 — the theme's own length grammar (min(), max(), clamp(), calc()), shared without importing theme.ts. */
const isLength = (value: string) => isUsableLength(value);
/** 3.28 — a colour, as the theme writes them (hex, rgb/rgba, hsl/hsla); local, like `isLength`, to keep theme.ts out of this file's imports. */
const isColorish = (value: string) => /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/deg-]+\))$/i.test(value.trim());

/* 3.28 — the small fields of the blog's last details; each a checked value, each optional. */
const BOX = /^(0|-?\d*\.?\d+(px|rem|em|%))(\s+(0|-?\d*\.?\d+(px|rem|em|%))){0,3}$/;
const len = () => z.string().trim().max(40).refine(isLength, 'Not a valid CSS length').optional();
const colour = () => z.string().trim().max(60).refine(isColorish, 'Not a colour').optional();
const box = () => z.string().trim().max(60).refine((v) => BOX.test(v.trim()), 'One to four sizes, such as 20px 24px').optional();
const weight = () => z.enum(['300', '400', '500', '600', '700', '800']).optional();
const lineHeight = () => z.string().trim().max(20).refine((v) => /^(\d*\.?\d+|\d*\.?\d+(px|rem|em))$/.test(v.trim()), 'A line height').optional();
const face = () => z.enum(['body', 'display']).optional();
/** 3.28.1 — a letter spacing, which is often negative (-0.6px, -0.02em). */
const tracking = () =>
  z
    .string()
    .trim()
    .max(20)
    .refine((v) => /^(0|-?\d*\.?\d+(px|rem|em))$/.test(v.trim()), 'A spacing such as -0.5px or -0.02em')
    .optional();

/** 3.33 — a colour, or `transparent` for none. */
const colourOrClear = () => z.string().trim().max(60).refine((v) => v.trim() === 'transparent' || isColorish(v), 'Not a colour').optional();
/** 3.33 — two tracks, as a grid writes them: fractions or lengths. */
export const ASIDE_COLUMNS = /^\d{1,5}(?:\.\d{1,3})?(?:fr|px|rem|%)\s+\d{1,5}(?:\.\d{1,3})?(?:fr|px|rem|%)$/;
const COLOUR_TEXT = '(?:#[0-9a-f]{3,8}|(?:rgb|rgba|hsl|hsla)\\([0-9.,%\\s/deg-]+\\))';
/** 3.33 — a gradient's stops: `rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 73%, #000 92%`. */
export const TINT_STOPS = new RegExp(`^${COLOUR_TEXT}\\s+\\d{1,3}(?:\\.\\d{1,3})?%(?:\\s*,\\s*${COLOUR_TEXT}\\s+\\d{1,3}(?:\\.\\d{1,3})?%){1,4}$`, 'i');

/** 3.37 — the four tiers, widest first. */
export const CARD_TIERS = ['base', 'laptop', 'tablet', 'mobile'] as const;
export type CardTier = (typeof CARD_TIERS)[number];
/** 3.37 — a picture's own box: a width and a height, lengths or percentages; either unset is the card's. */
const imageBox = () => z.object({ width: len(), height: len() });

/* 3.33 — what a post card can add, in the post list block and the blog's own cards alike. */
export const postCardExtras = {
  /** The overlay cards: a round arrow with the words (true), or (`pointer`) the pointer itself becomes the arrow over a card, drawn from a colour and a size; nothing on the card, nothing on touch. */
  arrow: z.union([z.boolean(), z.literal('pointer')]).optional(),
  arrowColor: colour(),
  arrowGlyph: colour(),
  arrowSize: z.number().int().min(24).max(96).optional(),
  /** The card's words, each in a type of its own. */
  titleType: typeStyleSchema.optional(),
  chipType: typeStyleSchema.optional(),
  excerptType: typeStyleSchema.optional(),
  /** The overlay cards' height on phones, and the space inside them (and on phones). */
  heightMobile: len(),
  textPadding: box(),
  textPaddingMobile: box(),
  /* 3.37 */
  /** The space between the words' parts (unset 8px; 4px in the compact layout), and on phones. */
  textGap: len(),
  textGapMobile: len(),
  /** The excerpt cut to a number of lines, with an ellipsis; its own width at most. */
  excerptLines: z.number().int().min(1).max(6).optional(),
  excerptWidth: len(),
  /** The overlay cards: the tint as stops from the top over the whole card, replacing the fade from the bottom. */
  tintStops: z.string().trim().max(200).refine((v) => TINT_STOPS.test(v.trim()), 'Colours and places, such as rgba(0,0,0,0.2) 25%, #000 92%').optional(),
  /** The overlay cards with `reveal`: the tiers where the words wait for the pointer; on the others they always show (unset, every tier). */
  revealAt: z
    .array(z.enum(CARD_TIERS))
    .max(4)
    .refine((list) => new Set(list).size === list.length, 'A tier is listed twice')
    .optional(),
  /** The overlay cards: the picture in a box of its own size, anchored top left, the card clipping it (and on phones). */
  imageBox: imageBox().optional(),
  imageBoxMobile: imageBox().optional(),
  /** The overlay cards on phones: a height for each card in turn; cards past the end take the last. */
  heightsMobile: z.array(z.string().trim().max(40).refine(isLength, 'Not a valid CSS length')).min(1).max(12).optional(),
  /* 3.38.5 */
  /** The title's underline under the pointer: false leaves it off. On the blog's own cards it is the default for every post list on the site; a post list block's own value wins over it. Unset is underlined on hover, as before. */
  titleUnderline: z.boolean().optional(),
};

/** 3.28 — the archive cards (blog index, categories, a post list showing the archive's card, related posts). */
const cardLookSchema = z.object({
  /** `contained`: the picture flush at the top, the words on a panel of their own colour below it. */
  style: z.enum(['tile', 'contained']).optional(),
  panel: colour(),
  padding: box(),
  paddingMobile: box(),
  radius: len(),
  gap: len(),
  columnsTablet: z.number().int().min(1).max(3).optional(),
  /** No change of colour under the pointer. */
  still: z.boolean().optional(),
  dateSize: len(),
  dateWeight: weight(),
  dateColor: colour(),
  /** The reading time after the date, in a weight of its own. */
  readingWeight: weight(),
  titleFont: face(),
  titleSize: len(),
  titleSizeMobile: len(),
  titleWeight: weight(),
  titleLine: lineHeight(),
  titleTracking: tracking(),
  chipStyle: z.enum(['outline', 'filled']).optional(),
  chipBackground: colour(),
  chipRadius: len(),
  chipSize: len(),
  chipWeight: weight(),
  linkSize: len(),
  linkWeight: weight(),
  /** The space above "Read more", which then follows the words rather than sitting at the card's foot. */
  linkGap: len(),
});
export type CardLook = z.infer<typeof cardLookSchema>;

/** 3.28 — an archive's head, filter, pager and spacing. */
const archiveLookSchema = z.object({
  titleSize: len(),
  titleSizeTablet: len(),
  titleSizeMobile: len(),
  /** The space above the title. */
  top: len(),
  topMobile: len(),
  labelSize: len(),
  labelWeight: weight(),
  labelColor: colour(),
  labelGap: len(),
  crumbSize: len(),
  crumbHomeWeight: weight(),
  /** A category's trail without the blog: Home › Category. */
  crumbsWithoutBlog: z.boolean().optional(),
  /** The category menu drawn as a select, showing the current category. */
  filterLook: z.enum(['menu', 'select']).optional(),
  filterBackground: colour(),
  filterRadius: len(),
  filterColor: colour(),
  filterSize: len(),
  filterHeight: len(),
  /** Phones: the filter and the count behind a "Filters" button. */
  phoneFilters: z.boolean().optional(),
  pagerAlign: z.enum(['center', 'left']).optional(),
  pagerSize: len(),
  pagerGap: len(),
  pagerFont: face(),
  pagerTextSize: len(),
  pagerWeight: weight(),
  pagerHideDisabled: z.boolean().optional(),
  pagerGlyph: z.enum(['chevron', 'arrow']).optional(),
  /** 3.33 — the category bar: its own band (and on phones), side margins, no rule under it; the chips' fill, text, active fill and text, corners, size, spacing and padding. */
  barBackground: colourOrClear(),
  barBackgroundMobile: colourOrClear(),
  barMargin: box(),
  barRule: z.boolean().optional(),
  chipFill: colourOrClear(),
  chipText: colour(),
  chipActiveFill: colour(),
  chipActiveText: colour(),
  chipRadius: box(),
  chipSize: len(),
  chipTracking: tracking(),
  chipPadding: box(),
  /** The space from the toolbar to the first cards, and under the grid (each the whole space). */
  gridTop: len(),
  gridBottom: len(),
  /** 3.28.1 — the toolbar row's own space above and below: one length, or two (above, below). */
  barPadding: z
    .string()
    .trim()
    .max(40)
    .refine((v) => /^(0|\d*\.?\d+(px|rem|em))(\s+(0|\d*\.?\d+(px|rem|em)))?$/.test(v.trim()), 'One or two lengths, such as 16px or 16px 24px')
    .optional(),
});
export type ArchiveLook = z.infer<typeof archiveLookSchema>;

/** 3.28 — a post page's last details. */
const postLookSchema = z.object({
  /** The post's container width (e.g. 1120px); the space under the cover; the contents column's and the text's widths. */
  width: len(),
  coverGap: len(),
  sidebarWidth: len(),
  textWidth: len(),
  titleSize: len(),
  titleSizeTablet: len(),
  titleSizeMobile: len(),
  /** The title's width: as drawn (20 characters) or none. */
  titleWidth: z.enum(['measure', 'none']).optional(),
  /** In the line above the title, only the category takes the accent; the rest in its own colour. */
  categoryOnly: z.boolean().optional(),
  lineColor: colour(),
  lineSize: len(),
  lineFont: face(),
  /** Contents: shown once it sticks; on a panel; title and item type; the active item's colour; the questions of FAQ blocks inside the article too. */
  tocReveal: z.boolean().optional(),
  tocPanel: colour(),
  tocTitleSize: len(),
  tocTitleWeight: weight(),
  tocItemSize: len(),
  tocItemColor: colour(),
  tocActiveColor: colour(),
  tocQuestions: z.boolean().optional(),
  /** Share: solid icons, on one panel, at a size. */
  shareIcons: z.enum(['line', 'filled']).optional(),
  sharePanel: colour(),
  shareSize: len(),
  /** Tablets keep the columns beside the article. */
  sidebarTablet: z.boolean().optional(),
  /** Phones: the share row at the end (not above the title); no contents list. */
  phoneShare: z.enum(['top', 'end']).optional(),
  phoneToc: z.enum(['top', 'none']).optional(),
  /** Links in the article: underlined (as drawn) or not. */
  linkUnderline: z.boolean().optional(),
  /** Tables: text size, cell padding, lines between rows only, the line colour. */
  tableSize: len(),
  tablePadding: box(),
  tableLines: z.enum(['grid', 'rows']).optional(),
  tableLineColor: colour(),
  /** Numbered and bulleted lists: the markers' colour. */
  markerColor: colour(),
  /** The space around blocks placed inside the article ([[block:2]]). */
  inlineSpace: len(),
  /** Related posts: the heading's size, weight and the space under it; the cards' gap; the section's width. */
  relatedTitleSize: len(),
  relatedTitleWeight: weight(),
  relatedTitleGap: len(),
  relatedGap: len(),
  relatedWidth: len(),
  /** Their own hover, apart from the archive cards'. */
  relatedHover: cardHoverSchema.optional(),
  /** 3.33 — Cover card beside the article: the two columns and the space between; the card's height (and on phones), corners and tint stops; the title's type. */
  asideColumns: z.string().trim().max(40).refine((v) => ASIDE_COLUMNS.test(v.trim()), 'Two widths, such as 1fr 1fr or 540px 1fr').optional(),
  asideGap: len(),
  asideCoverHeight: len(),
  asideCoverHeightMobile: len(),
  asideCoverRadius: box(),
  asideTintStops: z.string().trim().max(200).refine((v) => TINT_STOPS.test(v.trim()), 'Colours and places, such as rgba(0,0,0,0.2) 25%, #000 92%').optional(),
  asideTitle: typeStyleSchema.optional(),
  /** 3.33 — the whole section as a panel: its colour (and on phones), corners, side margins and padding (and on phones). */
  asidePanel: colourOrClear(),
  asidePanelMobile: colourOrClear(),
  asidePanelRadius: box(),
  asidePanelMargin: box(),
  asidePanelPadding: box(),
  asidePanelPaddingMobile: box(),
  /** 3.37 — the panel's margin where the columns stack (≤1024px): a box, every side. */
  asidePanelMarginMobile: box(),
  /** 3.37 — the space between the card and the article where they stack; the article's own padding (and there). */
  asideGapMobile: len(),
  asideBodyPadding: box(),
  asideBodyPaddingMobile: box(),
  /** 3.37 — the card's words: one space between the title, the excerpt and the date line; the excerpt's and that line's type; the space in that line and its mark between the date and the reading time; the card's padding (and where they stack). */
  asideTextGap: len(),
  asideLead: typeStyleSchema.optional(),
  asideMeta: typeStyleSchema.optional(),
  asideMetaGap: len(),
  asideMetaDot: z.enum(['bullet', 'dot']).optional(),
  asideCardPadding: box(),
  asideCardPaddingMobile: box(),
  /** 3.37 — the tint's stops where they stack. */
  asideTintStopsMobile: z.string().trim().max(200).refine((v) => TINT_STOPS.test(v.trim()), 'Colours and places, such as rgba(0,0,0,0.2) 25%, #000 92%').optional(),
  /** 3.38 — the cover zoomed (100–300 %) about a point that also anchors it, and on tablets and phones (where the columns stack, ≤1024 and ≤768); a post's own cover framing wins. */
  asideCoverZoom: z.number().min(100).max(300).optional(),
  asideCoverZoomTablet: z.number().min(100).max(300).optional(),
  asideCoverZoomMobile: z.number().min(100).max(300).optional(),
  asideCoverFocus: z.string().trim().max(40).refine((v) => FOCUS.test(v.trim()), 'One or two of a percentage, a length or a side').optional(),
  asideCoverFocusTablet: z.string().trim().max(40).refine((v) => FOCUS.test(v.trim()), 'One or two of a percentage, a length or a side').optional(),
  asideCoverFocusMobile: z.string().trim().max(40).refine((v) => FOCUS.test(v.trim()), 'One or two of a percentage, a length or a side').optional(),
  /** 3.33 — in the article: the space under a heading, and above one (and on phones). */
  headingGap: len(),
  sectionGap: len(),
  sectionGapMobile: len(),
});
export type PostLook = z.infer<typeof postLookSchema>;

/* ═══════════════════════════════════════════════════════════════════════════
   Blog layouts (BL1, BL2)
   ───────────────────────────────────────────────────────────────────────────
   How the blog's own pages look: the list on the blog index (when no Blog
   page has been built in Pages), the category and research pages, and a
   single post. Picked in Appearance → Blog and stored in the theme row.
   `grid` and `standard` are what the blog looked like before this existed.
   ═══════════════════════════════════════════════════════════════════════════ */

export const BLOG_INDEX_LAYOUTS = ['grid', 'list', 'minimal', 'overlay', 'compact', 'wide'] as const;
export type BlogIndexLayout = (typeof BLOG_INDEX_LAYOUTS)[number];

/** `coverThenTitle` (2.18): the cover full-width at its own shape, then a card with the title and details. */
/** `coverThenColumn` (3.23): the cover, then the title and details opening the article's own column — no card. */
/** `coverAside` (3.29): a card of the cover beside the article, holding the title, excerpt, date and reading time. */
export const BLOG_POST_LAYOUTS = ['standard', 'cover', 'fullscreen', 'split', 'coverThenTitle', 'coverThenColumn', 'coverAside'] as const;
export type BlogPostLayout = (typeof BLOG_POST_LAYOUTS)[number];

/* ── What a post shows (T3, 2.13) ────────────────────────────────────────
   A post has a body (the rich-text editor) and blocks (the builder). Before
   2.13 the public post showed only the body and the preview only the blocks,
   so the two disagreed about what a post was. `body` is the default because
   it is what every published post already shows. */
export const POST_LAYOUTS = ['body', 'blocks', 'bodyThenBlocks', 'blocksThenBody'] as const;
export type PostLayout = (typeof POST_LAYOUTS)[number];

export const POST_LAYOUT_LABELS: Record<PostLayout, { label: string; hint: string }> = {
  body: { label: 'Article only', hint: 'The text from the editor — what every post showed before' },
  blocks: { label: 'Blocks only', hint: 'Built with the page builder instead of the editor' },
  bodyThenBlocks: { label: 'Article, then blocks', hint: 'The text, then an FAQ, a gallery or a call to action' },
  blocksThenBody: { label: 'Blocks, then article', hint: 'An opening section from the builder above the text' },
};

export function resolvePostLayout(value: unknown): PostLayout {
  return (POST_LAYOUTS as readonly string[]).includes(value as string) ? (value as PostLayout) : 'body';
}

/**
 * Blocks that open a page. A post already opens with its own title, so the
 * builder offers these only when the layout puts the blocks first.
 */
export const POST_OPENER_BLOCKS = ['hero'] as const;

/** Whether the builder should offer opening blocks (heroes) to this post. */
export const postTakesOpeners = (layout: PostLayout) => layout === 'blocks' || layout === 'blocksThenBody';

/* ── Archives: the blog index, categories, research (T2, 2.13) ──────────── */
export const ARCHIVE_PAGERS = ['numbers', 'prevNext', 'loadMore'] as const;
export type ArchivePager = (typeof ARCHIVE_PAGERS)[number];

export const ARCHIVE_PAGER_LABELS: Record<ArchivePager, string> = {
  numbers: 'Numbered pages',
  prevNext: 'Previous and next',
  loadMore: '“Load more” button',
};

/**
 * Before 2.13 the index showed the newest 24 and a category the newest 48,
 * with no way to reach the rest. Those stay the numbers until somebody sets
 * one — a site with fewer posts than that sees nothing change — and past
 * them the archive now pages instead of stopping.
 */
export const LEGACY_INDEX_PER_PAGE = 24;
export const LEGACY_ARCHIVE_PER_PAGE = 48;
export const MAX_ARCHIVE_PER_PAGE = 48;

/* ── A post's extras, and the archives' (2.18) ─────────────────────────── */
/** `beside` (3.22): a column of its own beside the article, following the reader — inside the post, not over the page's edge. */
export const POST_SHARE_POSITIONS = ['off', 'top', 'bottom', 'side', 'beside'] as const;
export type PostSharePosition = (typeof POST_SHARE_POSITIONS)[number];
export const POST_TOC_POSITIONS = ['off', 'left', 'right', 'top'] as const;
export type PostTocPosition = (typeof POST_TOC_POSITIONS)[number];
export const PREV_NEXT_STYLES = ['off', 'bottom', 'floating'] as const;
export type PrevNextStyle = (typeof PREV_NEXT_STYLES)[number];
/** `kind` — posts of the same kind, what "Keep reading" always showed. */
export const RELATED_SOURCES = ['kind', 'primary', 'any', 'off'] as const;
export type RelatedSource = (typeof RELATED_SOURCES)[number];

export const blogSchema = z.object({
  index: z.enum(BLOG_INDEX_LAYOUTS).optional(),
  /** A few at a time, in the browser: the layouts other than the card grid. */
  pagination: z.enum(['none', 'more', 'pages']).optional(),
  perPage: z.number().int().min(2).max(24).optional(),
  post: z.enum(BLOG_POST_LAYOUTS).optional(),
  /** P3-C6 — a bar across the top of the screen that fills as a post is read. */
  progress: z.boolean().optional(),
  /** T2 — posts per archive page, on the server; unset keeps 24 / 48. */
  archivePerPage: z.number().int().min(1).max(MAX_ARCHIVE_PER_PAGE).optional(),
  /** 3.23 — posts per page on a category's archive, when it should differ from the index; unset follows the setting above. */
  categoryPerPage: z.number().int().min(1).max(MAX_ARCHIVE_PER_PAGE).optional(),
  archivePager: z.enum(ARCHIVE_PAGERS).optional(),
  /** “Showing 1–12 of 110 results” above an archive. */
  resultCount: z.boolean().optional(),

  /* ── A post (T19, 2.18) — each off, or as before, until chosen ───────── */
  /** Share buttons: above or below the article, or a bar down the side. */
  share: z.object({ position: z.enum(POST_SHARE_POSITIONS).default('off'), networks: z.array(z.enum(SHARE_NETWORKS)).min(1).max(10).optional() }).optional(),
  /** Contents: a sticky column beside the article, or a list above it. */
  toc: z.object({ position: z.enum(POST_TOC_POSITIONS).default('off'), levels: z.enum(['h2', 'h2h3']).default('h2h3'), title: z.string().trim().max(80).optional() }).optional(),
  /** The previous and next posts: under the article, or a card in the corner. */
  prevNext: z.enum(PREV_NEXT_STYLES).optional(),
  /** "Keep reading": which posts, how many, and how. `kind` is what it always showed. */
  related: z
    .object({
      source: z.enum(RELATED_SOURCES).default('kind'),
      count: z.number().int().min(2).max(6).default(3),
      layout: z.enum(['grid', 'carousel']).default('grid'),
      title: z.string().trim().max(80).optional(),
      /** 3.22 — the grid's cards: text cards (unset, as before) or the archive's own cards, pictures and all. */
      cards: z.enum(['text', 'archive']).optional(),
    })
    .optional(),
  /** The author's picture, name, bio and links under the article (Profile). */
  authorBox: z.boolean().optional(),
  /**
   * 3.6 — the blog switched off: its index, categories, research, posts,
   * search and feeds answer "not found" and its sitemap is empty, until it
   * is switched back on. Nothing is deleted.
   */
  off: z.boolean().optional(),
  /** "← Back to the blog" above the title. */
  backLink: z.boolean().optional(),
  /** The line above the title; `{category}`, `{date}` and `{minutes}` are filled in. Empty is what it always said. */
  eyebrow: z.string().trim().max(80).optional(),
  /** 3.22 — that line after a short rule (unset, as before), with the category as a chip linking to it, or as plain text. */
  eyebrowStyle: z.enum(['rule', 'chip', 'plain']).optional(),
  /** 3.22 — the row under the title (author, reading time, categories): each part, or the row, can be left out. */
  meta: z.object({ off: z.boolean().optional(), author: z.boolean().optional(), readingTime: z.boolean().optional(), categories: z.boolean().optional() }).optional(),
  /** 3.22 — the excerpt under the title (unset or true, as before). */
  excerpt: z.boolean().optional(),
  /** 3.22 — Cover, then a title card: how far the card rides up over the cover (e.g. 80px, 0 for none); unset is the drawn 48–120px. */
  coverOverlap: z.string().trim().max(40).refine(isLength, 'Not a valid CSS length').optional(),
  /** 3.23 — the full-width cover's height (e.g. 600px), and on phones; unset is the picture's own shape. */
  coverHeight: z.string().trim().max(40).refine(isLength, 'Not a valid CSS length').optional(),
  coverHeightMobile: z.string().trim().max(40).refine(isLength, 'Not a valid CSS length').optional(),
  /** 3.29 — Cover card beside the article: the colour fading up over the cover under the words (unset, black). */
  coverTint: z.string().trim().max(60).refine(isColorish, 'Not a colour').optional(),
  /** 3.22 — the card in the corner: also on phones, and closed for this post only rather than for the visit. */
  upNext: z
    .object({
      phones: z.boolean().optional(),
      dismiss: z.enum(['visit', 'post']).optional(),
      /** 3.28 — the newer post, else the older (unset, as before), or the newer one only — none on the newest post; (3.28.1) or the older one only — none on the oldest. */
      pick: z.enum(['nearest', 'newer', 'older']).optional(),
      /** 3.28 — shown once a third of the post is read (unset) or from the start; hidden while the related posts are on screen; the close button and the arrows (each unset, shown). */
      from: z.enum(['third', 'start']).optional(),
      hideOverRelated: z.boolean().optional(),
      close: z.boolean().optional(),
      arrows: z.boolean().optional(),
      /** 3.28 — the card's width (px), colour, corners (px), and its title's size and weight. */
      width: z.number().int().min(200).max(480).optional(),
      background: z.string().trim().max(60).refine(isColorish, 'Not a colour').optional(),
      radius: z.number().int().min(0).max(32).optional(),
      titleSize: z.string().trim().max(40).refine(isLength, 'Not a valid CSS length').optional(),
      titleWeight: z.enum(['400', '500', '600', '700', '800']).optional(),
    })
    .optional(),

  /* ── The blog's archives (T20, 2.18) ─────────────────────────────────── */
  /** The "All" chip. */
  chipAll: z.boolean().optional(),
  /** The "Research" chip: only when there is research (`auto`), always, or never. */
  chipResearch: z.enum(['auto', 'show', 'hide']).optional(),
  /** Categories as chips, or one "Categories" menu. */
  filterStyle: z.enum(['chips', 'dropdown']).optional(),
  /** Home › Blog › Category above an archive's title. */
  archiveBreadcrumbs: z.boolean().optional(),
  /** What each card in an archive shows. Unset is what it always showed. */
  card: z
    .object({
      date: z.boolean().optional(),
      readingTime: z.boolean().optional(),
      category: z.boolean().optional(),
      readMore: z.boolean().optional(),
      ratio: z.enum(['16/9', '4/3', '3/2', '1/1']).optional(),
      /** 2.19 — how each card answers the pointer. */
      hover: cardHoverSchema.optional(),
      /** 3.22 — the card grid: each post's cover at the top of its card. */
      image: z.boolean().optional(),
      /** 3.23 — the excerpt: shown or left out; unset is as each layout draws it. */
      excerpt: z.boolean().optional(),
      /** 3.23 — the category in the line with the date (as the card grid has it), or as a chip under the title. */
      categoryPlace: z.enum(['line', 'under']).optional(),
      /** 3.24 — the title cut to two or three lines, with an ellipsis; unset is every line. */
      titleLines: z.union([z.literal(2), z.literal(3)]).optional(),
      /** 3.29 — the overlay cards: only the picture until the pointer is on it, then the words rise over a tint (always shown on touch screens). */
      reveal: z.boolean().optional(),
      /** 3.29 — the overlay's colour, fading up from the bottom (unset, black). */
      tint: z.string().trim().max(60).refine(isColorish, 'Not a colour').optional(),
      /** 3.29 — the overlay cards' height, e.g. 520px (unset 380px). */
      height: z.string().trim().max(40).refine(isLength, 'Not a valid CSS length').optional(),
      /** 3.29, 3.33 — the arrow, the words' types, the height on phones. */
      ...postCardExtras,
    })
    .optional(),
  /** A category's own heading: the name, or the name with its description and picture. */
  categoryHero: z.enum(['title', 'full']).optional(),
  /** 2.22 — the search box at the end of the category bar instead of below it. */
  searchInBar: z.boolean().optional(),
  /** 2.22 — the newest post as a large card, picture left, above the list on the blog's first page. */
  featured: z.boolean().optional(),
  /** 3.3 — the category bar (with the search, when it is in the bar) on every category and research page too. */
  archiveBar: z.boolean().optional(),
  /** 3.33.1 — false: no category bar on the blog's index either (unset, shown). */
  indexBar: z.boolean().optional(),
  /** 3.3 — with the search in the bar: on its own row under the chips, labelled, instead of at the end. */
  searchBelow: z.boolean().optional(),
  /** 3.22 — no search box on the blog's pages (searching by address still works). */
  searchOff: z.boolean().optional(),
  /** 3.22 — one row under the title: breadcrumbs on the left, the result count and the categories on the right. */
  toolbar: z.boolean().optional(),
  /** 3.22 — the chips' "Browse" label (unset or true, as before). */
  browseLabel: z.boolean().optional(),
  /** 3.23 — the built-in blog index's search title and description, when no page stands at its address. */
  indexSeo: z
    .object({ title: z.string().trim().max(300).optional(), description: z.string().trim().max(1000).optional(), exactTitle: z.boolean().optional() })
    .optional(),
  /** 3.23 — a category's page: the "Blog" eyebrow above its title (unset, as before), a label under it, or neither. */
  categoryLabel: z.enum(['eyebrow', 'subtitle', 'none']).optional(),
  /** 3.28 — the archive cards', the archives' and the post page's last details. Written by `blogCss`; each unset keeps the drawn look. */
  look: z.object({ card: cardLookSchema.optional(), archive: archiveLookSchema.optional(), post: postLookSchema.optional() }).optional(),
});

export type BlogSettings = z.infer<typeof blogSchema>;

/**
 * What a post card shows (2.18). Unset means what that layout always showed —
 * the card grid a date, the list layouts a category chip and a date — so the
 * options change a card only once somebody sets one.
 */
export type PostCardOptions = Partial<{ date: boolean; readingTime: boolean; category: boolean; readMore: boolean; ratio: '16/9' | '4/3' | '3/2' | '1/1'; hover: CardHover; image: boolean; excerpt: boolean; categoryPlace: 'line' | 'under'; titleLines: 2 | 3; reveal: boolean; tint: string; arrow: boolean | 'pointer'; arrowColor: string; arrowGlyph: string; arrowSize: number; height: string; heightMobile: string; textPadding: string; textPaddingMobile: string; titleType: TypeStyle; chipType: TypeStyle; excerptType: TypeStyle; textGap: string; textGapMobile: string; excerptLines: number; excerptWidth: string; tintStops: string; revealAt: CardTier[]; imageBox: { width?: string; height?: string }; imageBoxMobile: { width?: string; height?: string }; heightsMobile: string[]; titleUnderline: boolean }>;
export type ResolvedBlog = {
  index: BlogIndexLayout;
  pagination: 'none' | 'more' | 'pages';
  perPage: number;
  post: BlogPostLayout;
  progress: boolean;
  /** Undefined means "as before 2.13": 24 on the index, 48 elsewhere. */
  archivePerPage?: number;
  categoryPerPage?: number;
  archivePager: ArchivePager;
  resultCount: boolean;
  share: { position: PostSharePosition; networks: ShareNetwork[] };
  toc: { position: PostTocPosition; levels: 'h2' | 'h2h3'; title?: string };
  prevNext: PrevNextStyle;
  related: { source: RelatedSource; count: number; layout: 'grid' | 'carousel'; title?: string; cards: 'text' | 'archive' };
  eyebrowStyle: 'rule' | 'chip' | 'plain';
  meta: { show: boolean; author: boolean; readingTime: boolean; categories: boolean };
  excerpt: boolean;
  coverOverlap?: string;
  coverHeight?: string;
  coverHeightMobile?: string;
  coverTint?: string;
  upNext: {
    phones: boolean;
    dismiss: 'visit' | 'post';
    pick: 'nearest' | 'newer' | 'older';
    from: 'third' | 'start';
    hideOverRelated: boolean;
    close: boolean;
    arrows: boolean;
    width?: number;
    background?: string;
    radius?: number;
    titleSize?: string;
    titleWeight?: string;
  };
  authorBox: boolean;
  backLink: boolean;
  eyebrow?: string;
  chipAll: boolean;
  chipResearch: 'auto' | 'show' | 'hide';
  filterStyle: 'chips' | 'dropdown';
  archiveBreadcrumbs: boolean;
  card: PostCardOptions;
  categoryHero: 'title' | 'full';
  searchInBar: boolean;
  featured: boolean;
  archiveBar: boolean;
  indexBar: boolean;
  searchBelow: boolean;
  off: boolean;
  searchOff: boolean;
  toolbar: boolean;
  browseLabel: boolean;
  indexSeo: { title?: string; description?: string; exactTitle?: boolean };
  categoryLabel: 'eyebrow' | 'subtitle' | 'none';
  look: { card: CardLook; archive: ArchiveLook; post: PostLook };
};

export function resolveBlog(blog: BlogSettings | undefined): ResolvedBlog {
  return {
    index: blog?.index ?? 'grid',
    pagination: blog?.pagination ?? 'none',
    perPage: blog?.perPage ?? 9,
    post: blog?.post ?? 'standard',
    progress: blog?.progress ?? false,
    archivePerPage: blog?.archivePerPage,
    categoryPerPage: blog?.categoryPerPage,
    archivePager: blog?.archivePager ?? 'numbers',
    resultCount: blog?.resultCount ?? false,
    share: { position: blog?.share?.position ?? 'off', networks: blog?.share?.networks ?? ['facebook', 'x', 'pinterest', 'linkedin'] },
    toc: { position: blog?.toc?.position ?? 'off', levels: blog?.toc?.levels ?? 'h2h3', title: blog?.toc?.title },
    prevNext: blog?.prevNext ?? 'off',
    related: { source: blog?.related?.source ?? 'kind', count: blog?.related?.count ?? 3, layout: blog?.related?.layout ?? 'grid', title: blog?.related?.title, cards: blog?.related?.cards ?? 'text' },
    eyebrowStyle: blog?.eyebrowStyle ?? 'rule',
    meta: {
      show: blog?.meta?.off !== true,
      author: blog?.meta?.author !== false,
      readingTime: blog?.meta?.readingTime !== false,
      categories: blog?.meta?.categories !== false,
    },
    excerpt: blog?.excerpt !== false,
    coverOverlap: blog?.coverOverlap && isLength(blog.coverOverlap) ? blog.coverOverlap : undefined,
    coverHeight: blog?.coverHeight && isLength(blog.coverHeight) ? blog.coverHeight : undefined,
    coverHeightMobile: blog?.coverHeightMobile && isLength(blog.coverHeightMobile) ? blog.coverHeightMobile : undefined,
    coverTint: blog?.coverTint && isColorish(blog.coverTint) ? blog.coverTint : undefined,
    upNext: {
      phones: blog?.upNext?.phones === true,
      dismiss: blog?.upNext?.dismiss ?? 'visit',
      pick: blog?.upNext?.pick ?? 'nearest',
      from: blog?.upNext?.from ?? 'third',
      hideOverRelated: blog?.upNext?.hideOverRelated === true,
      close: blog?.upNext?.close !== false,
      arrows: blog?.upNext?.arrows !== false,
      width: blog?.upNext?.width,
      background: blog?.upNext?.background && isColorish(blog.upNext.background) ? blog.upNext.background : undefined,
      radius: blog?.upNext?.radius,
      titleSize: blog?.upNext?.titleSize && isLength(blog.upNext.titleSize) ? blog.upNext.titleSize : undefined,
      titleWeight: blog?.upNext?.titleWeight,
    },
    authorBox: blog?.authorBox ?? false,
    off: blog?.off ?? false,
    backLink: blog?.backLink ?? false,
    eyebrow: blog?.eyebrow || undefined,
    chipAll: blog?.chipAll ?? true,
    chipResearch: blog?.chipResearch ?? 'auto',
    filterStyle: blog?.filterStyle ?? 'chips',
    archiveBreadcrumbs: blog?.archiveBreadcrumbs ?? false,
    card: blog?.card ?? {},
    categoryHero: blog?.categoryHero ?? 'title',
    searchInBar: blog?.searchInBar ?? false,
    featured: blog?.featured ?? false,
    archiveBar: blog?.archiveBar ?? false,
    indexBar: blog?.indexBar !== false,
    searchBelow: blog?.searchBelow ?? false,
    searchOff: blog?.searchOff ?? false,
    toolbar: blog?.toolbar ?? false,
    browseLabel: blog?.browseLabel !== false,
    indexSeo: blog?.indexSeo ?? {},
    categoryLabel: blog?.categoryLabel ?? 'eyebrow',
    look: { card: blog?.look?.card ?? {}, archive: blog?.look?.archive ?? {}, post: blog?.look?.post ?? {} },
  };
}

/** `{category} · {minutes} min read` → the line above a post's title (2.18). */
export function fillEyebrow(template: string, values: { category: string; date: string; minutes: number; minRead: string }): string {
  return template
    .replace(/\{category\}/g, values.category)
    .replace(/\{date\}/g, values.date)
    .replace(/\{minutes\}/g, String(values.minutes))
    .replace(/\{minRead\}/g, values.minRead)
    .replace(/\s*[·—|-]\s*$/u, '')
    .trim();
}

/**
 * 3.22 — the line above a post's title in two halves around `{category}`,
 * for the chip style: "{category} · {minutes} min read" → "", "· 17 min read".
 * Null when the line names no category, which is then shown as plain text.
 */
export function eyebrowAroundCategory(
  template: string | undefined,
  values: { date: string; minutes: number; minRead: string },
): { before: string; after: string } | null {
  const line = template || '{category} — {date}';
  const at = line.indexOf('{category}');
  if (at < 0) return null;
  const fill = (part: string) => fillEyebrow(part, { ...values, category: '' });
  return { before: fill(line.slice(0, at)), after: fill(line.slice(at + '{category}'.length)) };
}

/** Posts per page on one archive: the setting, or what that archive showed before it existed. */
export function archivePerPage(blog: ResolvedBlog, archive: 'index' | 'category' | 'research'): number {
  if (archive === 'category' && blog.categoryPerPage) return blog.categoryPerPage;
  return blog.archivePerPage ?? (archive === 'index' ? LEGACY_INDEX_PER_PAGE : LEGACY_ARCHIVE_PER_PAGE);
}

export const BLOG_INDEX_LABELS: Record<BlogIndexLayout, { label: string; hint: string }> = {
  grid: { label: 'Card grid', hint: 'Three text cards to a row' },
  list: { label: 'List', hint: 'Cover beside each title and excerpt' },
  minimal: { label: 'Minimal', hint: 'Dates and large titles, one per line' },
  overlay: { label: 'Text over the cover', hint: 'Cards with the title on the picture' },
  compact: { label: 'Compact', hint: 'Small thumbnails, two columns' },
  wide: { label: 'Wide', hint: 'One post per row, large picture, alternating sides' },
};

export const BLOG_POST_LABELS: Record<BlogPostLayout, { label: string; hint: string }> = {
  coverThenTitle: { label: 'Cover, then a title card', hint: 'The cover full-width at its own shape, then a rounded card with the title and details' },
  coverThenColumn: { label: 'Cover, then the title in the article', hint: 'The cover full-width, then the title and details at the top of the article’s own column — no card' },
  standard: { label: 'Standard', hint: 'Title, excerpt and the article' },
  cover: { label: 'Cover image', hint: 'A wide cover image under the title' },
  fullscreen: { label: 'Full-screen cover', hint: 'The title over a full-width cover image' },
  split: { label: 'Title beside the cover', hint: 'Title and details on the left, cover on the right' },
  coverAside: { label: 'Cover card beside the article', hint: 'A card of the cover on the left with the title, excerpt, date and reading time over it; the article on the right' },
};

/* ── Category pages (T20, 2.18) ───────────────────────────────────────────
   Blocks above and below the list on every category archive — an intro
   band, a newsletter sign-up, a call to action. One `blogArchive` settings
   row per language, like the project template. Empty is what an archive
   always was. */
export const BLOG_ARCHIVE_SETTING_KEY = 'blogArchive';

export const blogArchiveSchema = z.object({
  before: z.array(z.unknown()).max(12).default([]),
  after: z.array(z.unknown()).max(12).default([]),
});

export type BlogArchiveTemplate = { before: unknown[]; after: unknown[] };

export function resolveBlogArchive(stored: unknown): BlogArchiveTemplate {
  const parsed = blogArchiveSchema.safeParse(stored ?? {});
  return parsed.success ? parsed.data : { before: [], after: [] };
}

/** 3.24 — a card list whose titles stop at two or three lines: its class and custom property, or nothing. */
export function titleClamp(card: { titleLines?: 2 | 3 } | undefined): { className?: string; style: Record<string, number> } {
  const lines = card?.titleLines;
  return lines === 2 || lines === 3 ? { className: 'has-title-lines', style: { '--he-card-lines': lines } } : { style: {} };
}
