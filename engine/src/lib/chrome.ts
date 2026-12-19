import { z } from 'zod';
import { UNIT_LENGTH_PATTERN } from './lengthGrammar';
import { typeStyleSchema } from './typeStyle';
import { SOCIAL_LABEL_STYLES, SOCIAL_NETWORKS, imageUrl, isSafeHref, type SocialLabelStyle, type SocialNetwork } from './navigation';

/** A hex colour — the one colour grammar this module needs, kept here so it does not import the theme (which imports it). */
const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
/** 3.23 — a colour: hex, or rgb()/hsl() with numbers only (the theme's grammar, repeated: the theme imports this file). */
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/deg-]+\))$/i;
/** 3.22 — a plain length (40px, 2.5rem, -0.02em, 0), for the few sizes set here; it lands in a style attribute. */
const LENGTH = /^(0|-?\d*\.?\d+(px|rem|em|vw|vh|%))$/;
/** 3.26 — a line height: a plain number (1.2) or a length (54px). */
const LINE = /^(\d*\.?\d+|\d*\.?\d+(px|rem|em))$/;
/** 3.28 — one to four lengths, as padding is written (7px 12px). */
const BOX = /^(0|-?\d*\.?\d+(px|rem|em|%))(\s+(0|-?\d*\.?\d+(px|rem|em|%))){0,3}$/;
/** 3.37 — a box shadow: offsets, a blur, an optional spread, a colour (the theme's grammar, repeated: the theme imports this file). */
const SHADOW = /^-?\d{1,3}(?:px)?\s+-?\d{1,3}(?:px)?\s+\d{1,3}(?:px)?(\s+-?\d{1,3}px)?\s+(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/deg-]+\))$/i;
/** 3.37 — a face's key in the font list (it reaches a stylesheet only through that list). */
const FACE = /^[A-Za-z][A-Za-z0-9]{0,47}$/;
/** 3.37 — a language code, as it is written in a `lang` attribute and a selector. */
const CODE = /^[a-z]{2,3}$/;

/** 3.28 — the grammars, for the stylesheet writer that checks every value again (`chromeCss.ts`). */
export const CHROME_GRAMMAR = { COLOR, LENGTH, LINE, BOX, SHADOW, FACE, CODE, GAP: UNIT_LENGTH_PATTERN } as const;

/* 3.28 — the small fields of the last round's details: each optional, each a checked value. */
const len = (hint = 'A size such as 16px') => z.string().trim().max(40).regex(LENGTH, hint).optional();
/** 3.38.1 — a gap that may be fluid: a size, or min()/max()/clamp()/calc() of sizes. */
const gapLen = () => z.string().trim().max(80).regex(UNIT_LENGTH_PATTERN, 'A size such as 24px, or min(24px, calc(10vw - 20px))').optional();
const colour = () => z.string().trim().max(60).regex(COLOR, 'A colour').optional();
const box = () => z.string().trim().max(60).regex(BOX, 'One to four sizes, such as 7px 12px').optional();
const ms = () => z.number().int().min(0).max(3000).optional();
const weight = () => z.enum(['300', '400', '500', '600', '700', '800']).optional();
/** 3.37 — top and bottom too, beside the sides. */
const sides = () => z.object({ left: len(), right: len(), top: len(), bottom: len() }).optional();

/** 3.28 — the desktop dropdown (the compact panel); every part unset keeps the drawn one. */
const dropdownSchema = z.object({
  /** Centred under its link (as before) or from the link's left edge. */
  align: z.enum(['center', 'start']).optional(),
  /** How far below the bar it opens, its width. */
  top: len(),
  width: len(),
  background: colour(),
  /** Blur behind it, px. */
  blur: z.number().int().min(0).max(40).optional(),
  /** false: no edge line. */
  border: z.boolean().optional(),
  radius: len(),
  padding: box(),
  itemHeight: len(),
  itemSize: len(),
  itemPadding: box(),
  itemColor: colour(),
  itemHoverColor: colour(),
  itemHoverBackground: colour(),
  itemRadius: len(),
  /** Opening and closing, ms: a fade with a small rise in, a fade out. Unset opens as before and closes at once. */
  duration: ms(),
  rise: len(),
});
export type DropdownLook = z.infer<typeof dropdownSchema>;

/** 3.28 — the phone drawer's details. */
const drawerSchema = z.object({
  /** The current page's link. */
  activeColor: colour(),
  /** An open item: a tint behind it, and its corners. */
  openBackground: colour(),
  openRadius: len(),
  /** The sub-items' size and indent. */
  subSize: len(),
  subIndent: len(),
  /** The page behind: colour, how much of it (0–100), the blur (px; 0 is none). */
  backdrop: colour(),
  backdropOpacity: z.number().int().min(0).max(100).optional(),
  backdropBlur: z.number().int().min(0).max(30).optional(),
});
export type DrawerLook = z.infer<typeof drawerSchema>;

/* ═══════════════════════════════════════════════════════════════════════════
   Site chrome
   ───────────────────────────────────────────────────────────────────────────
   Which header, menus and footer a site uses, plus the small site-wide
   features around them. Picked once per site in Appearance and stored inside
   the theme row, beside the colours and type it is styled by.

   Every choice is an enum or a boolean: the components switch on them, and
   none of these values is ever written into CSS. The few free-text fields
   (announcement, region bar) are rendered as text nodes, and their links go
   through the same allowlist as the menus.

   The patterns come from docs/patterns/package-1-notes.md; the ids in the
   comments (HD1, MN3 …) match the Package 1 Pattern Book.
   ═══════════════════════════════════════════════════════════════════════════ */

const href = z.string().trim().min(1).max(500).refine(isSafeHref, 'Use a path like /about or a full https:// URL');

/**
 * HD1 classic bar · HD2 centred logo + menu button · HD3 slim global bar · HD4 pill navigation ·
 * HD5 logo between split links · HD6 logo row over a links row · HD7 floating rounded box ·
 * HD8 wide left sidebar · HD9 narrow left rail. The last two sit beside the page from 1024px up.
 */
export const HEADER_VARIANTS = ['classic', 'centered', 'slim', 'pill', 'splitLogo', 'stacked', 'boxed', 'sidebar', 'rail', 'menuButtonInline', 'notch'] as const;
export type HeaderVariant = (typeof HEADER_VARIANTS)[number];

/** MM1 compact panel · MM2 full-width sheet · MM3 links + image cards · MM4 full-screen three-level. */
export const MEGA_VARIANTS = ['compact', 'sheet', 'cards', 'fullscreen'] as const;
export type MegaVariant = (typeof MEGA_VARIANTS)[number];

/**
 * MN1 full-screen drill-down · MN2 full-screen accordions · MN3 side drawer · MN4 push drawer ·
 * MN5 full-screen large list with + · MN6 full-screen centred capitals · MN7 full-screen huge type with a contact column.
 */
export const MOBILE_MENU_VARIANTS = ['drilldown', 'accordion', 'drawer', 'push', 'fullscreen', 'fullscreenCentered', 'fullscreenCreative'] as const;
export type MobileMenuVariant = (typeof MOBILE_MENU_VARIANTS)[number];

/** FT1 sitemap columns · FT2 brand block + columns · FT3 centred minimal · FT4 inset card. */
export const FOOTER_VARIANTS = ['sitemap', 'brand', 'centered', 'inset'] as const;
export type FooterVariant = (typeof FOOTER_VARIANTS)[number];

/**
 * The tier at which the header's links give way to the menu button. Named
 * after the tier that is the first to collapse: `tablet` collapses at 1024px
 * and below (Apple), `mobile` keeps the full links down to 769px (Resend).
 */
export const COLLAPSE_TIERS = ['laptop', 'tablet', 'mobile'] as const;
export type CollapseTier = (typeof COLLAPSE_TIERS)[number];

export const chromeSchema = z.object({
  header: z
    .object({
      variant: z.enum(HEADER_VARIANTS).optional(),
      /** Stays at the top while the page scrolls. On by default. */
      sticky: z.boolean().optional(),
      /** 3.17.1 — the notch header: its tab stays at the top of the screen on phones while the page scrolls. */
      stickyMobile: z.boolean().optional(),
      /** 3.17.2 — the notch header's tab stays at the top of wider screens (above 768px) too. */
      stickyDesktop: z.boolean().optional(),
      /** Sits transparent over a full-bleed hero and turns solid on scroll. */
      overlay: z.boolean().optional(),
      collapseAt: z.enum(COLLAPSE_TIERS).optional(),
      /** A search control in the header, linking to the site search. */
      search: z.boolean().optional(),
      /** Keep the header button beside the menu button on phones (XPeng). */
      ctaOnMobile: z.boolean().optional(),
      /** The word beside the menu icon on the centred header ("Menu"). */
      menuLabel: z.string().trim().max(20).optional(),
      /** HD9 — where the menu button sits on the rail. */
      railButton: z.enum(['top', 'center']).optional(),

      /* ── 2.18/2.19 (T25) ─────────────────────────────────────────────── */
      /** menuButtonInline — which end the round menu button sits at. */
      menuSide: z.enum(['left', 'right']).optional(),
      /** 2.21 notch — the tab's colour (unset: the page colour) and the radius of its curved corners, px. */
      notchBackground: z.string().trim().regex(HEX, 'A hex colour such as #000000').optional(),
      notchRadius: z.number().int().min(0).max(64).optional(),
      /** The bar's own background: solid (as before), none, or frosted glass over the page. */
      background: z.enum(['solid', 'transparent', 'glass']).optional(),
      /** Glass: how much the page behind is blurred, in px. */
      glassBlur: z.number().int().min(0).max(30).optional(),
      /** Glass: the tint laid over the blur, as a percentage of the page colour. */
      glassOpacity: z.number().int().min(0).max(100).optional(),
      /** 3.22 — glass: how much colour the blur keeps, in % (100 is the page's own; unset is 120). */
      glassSaturate: z.number().int().min(0).max(300).optional(),
      /** 3.22 — the thin line under the bar (unset or true, as before). */
      border: z.boolean().optional(),
      /** 3.22 — the page starts at the very top, under the bar, on every page (the bar stays over it). */
      under: z.boolean().optional(),
      /** 3.22 — the header button's own colours; each unset keeps the button style's. */
      ctaColors: z
        .object({
          text: z.string().trim().regex(HEX).optional(),
          background: z.string().trim().regex(HEX).optional(),
          border: z.string().trim().regex(HEX).optional(),
          hoverText: z.string().trim().regex(HEX).optional(),
          hoverBackground: z.string().trim().regex(HEX).optional(),
          hoverBorder: z.string().trim().regex(HEX).optional(),
        })
        .optional(),
      /** 3.22 — the header button drawn as the main button (unset, as before) or the outline one. */
      ctaStyle: z.enum(['primary', 'outline']).optional(),
      /** 3.23 — the header button's edge, px; unset is its button style's. */
      ctaBorderWidth: z.number().int().min(0).max(4).optional(),
      /** 3.30 — the classic header: its links centred (unset, as before) or at the right, beside the buttons and the language switcher. */
      navPlace: z.enum(['center', 'end']).optional(),
      /** 3.26 — which link is lit: the page's section, so a parent stays lit on its children (unset, as before), or only the page itself. */
      activeMatch: z.enum(['section', 'exact']).optional(),
      /** 3.28 — a menu item with a submenu: a button that opens it (unset, as before) or a link to its own page that opens it on hover and focus. */
      parentLink: z.enum(['button', 'link']).optional(),
      /** 3.28 — the desktop dropdowns' look and motion. */
      dropdown: dropdownSchema.optional(),
      /** 3.28 — the other top links dim while one is pointed at or open; how far, 0–100 (unset 50). */
      dimSiblings: z.boolean().optional(),
      dimOpacity: z.number().int().min(0).max(100).optional(),
      /** 3.28 — how long a top link's colour change takes, ms (unset 150). */
      linkDuration: ms(),
      /** 3.28 — the menu icon: three short lines (unset, as before) or two bars, long and short; their sizes, colour and hover. */
      menuIcon: z.enum(['lines', 'bars']).optional(),
      menuIconWidth: len(),
      menuIconShort: len(),
      menuIconThickness: len(),
      menuIconGap: len(),
      menuIconColor: colour(),
      menuIconHover: z.enum(['none', 'grow']).optional(),
      /** 3.28 — the bar's side padding per tier; each side unset keeps the stylesheet's. (3.37) Top and bottom too, inside the bar's height. */
      padding: z.object({ base: sides(), laptop: sides(), tablet: sides(), mobile: sides() }).optional(),
      /** 3.28 — the header button: height, padding, type, and how long its hover takes (ms); the same on phones. */
      ctaHeight: len(),
      ctaPadding: box(),
      ctaSize: len(),
      ctaWeight: weight(),
      ctaDuration: ms(),
      /** 3.28 — glass on phones too (unset, as before) or only above 768px. */
      glassPhones: z.boolean().optional(),
      /** 3.28 — the top links' colour on project pages. */
      projectLinkColor: colour(),
      /** 3.23 — the round menu button's own circle and icon colours (e.g. rgba(0,0,0,0.5)); unset is the surface. */
      menuButtonBackground: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
      menuButtonColor: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
      /** While scrolling: always there (as before), hide going down and return going up, or shrink. */
      behaviour: z.enum(['always', 'hide', 'shrink']).optional(),
      /** Phones: the logo at the left (as before), centred between the buttons, or (3.6) just after the menu button. */
      logoMobile: z.enum(['left', 'center', 'afterMenu']).optional(),
      /** 3.37 — the classic header: the space from the last link's words to what follows the links (languages, search, buttons), where the links show; on desktops up to 1440px its own. */
      actionsGap: len(),
      actionsGapLaptop: len(),
      /** 3.37 — the classic header: no empty grid track for a part that is hidden at a width, and (with no line under the bar) no edge left under it, so the side padding and the height are exact. */
      exactEdges: z.boolean().optional(),
      /** The bar's height per tier, in px; empty keeps the stylesheet's. */
      height: z
        .object({
          base: z.number().int().min(40).max(160).optional(),
          laptop: z.number().int().min(40).max(160).optional(),
          tablet: z.number().int().min(40).max(160).optional(),
          mobile: z.number().int().min(40).max(160).optional(),
        })
        .optional(),
    })
    .optional(),

  megaMenu: z.enum(MEGA_VARIANTS).optional(),

  mobileMenu: z
    .object({
      variant: z.enum(MOBILE_MENU_VARIANTS).optional(),
      /** Which edge a drawer slides in from. */
      side: z.enum(['left', 'right']).optional(),
      align: z.enum(['left', 'center']).optional(),
      /** Where the header buttons sit inside the open menu; (3.22) `off` leaves them out of it. */
      ctaPosition: z.enum(['top', 'bottom', 'off']).optional(),
      largeType: z.boolean().optional(),

      /* ── 2.19 (T26) — the full-screen menus, also opened by the menu button on wide screens ── */
      /** The header's own menu, or the separate Overlay menu from Menus. */
      source: z.enum(['main', 'overlay']).optional(),
      /** Item size in the full-screen menus: large (as before) or huge. */
      size: z.enum(['large', 'huge']).optional(),
      /** How the menu arrives. */
      entrance: z.enum(['none', 'fade', 'slide', 'stagger']).optional(),
      /** How much of the page shows through, 0–100 — 100 is the solid page colour (as before). */
      opacity: z.number().int().min(30).max(100).optional(),
      /** A picture beside the list, from the item under the pointer (Menus → an item's picture). */
      hoverImages: z.boolean().optional(),
      /** The contact column — its heading, and a phone number beside the email. */
      contactTitle: z.string().trim().max(60).optional(),
      phone: z.string().trim().max(40).regex(/^\+?[0-9 ()./-]{0,40}$/, 'A phone number').optional(),
      /** 3.17 — the close button where the menu button was, the logo where the header's is. */
      closeAtToggle: z.boolean().optional(),
      /** 3.17 — the service links in the menu's own type and colour (`rows`), rather than small grey text (`list`). */
      servicesLook: z.enum(['list', 'rows']).optional(),

      /* ── 3.22 — the full-screen menu, closer to a site's own ── */
      /** The service pages listed under the links (unset or true, as before). */
      services: z.boolean().optional(),
      /** The links' size in the full-screen menus, e.g. 40px; on phones its own. Unset keeps Link size. */
      itemSize: z.string().trim().max(40).regex(LENGTH, 'A size such as 40px').optional(),
      itemSizeMobile: z.string().trim().max(40).regex(LENGTH, 'A size such as 28px').optional(),
      itemWeight: z.enum(['300', '400', '500', '600', '700', '800']).optional(),
      itemTracking: z.string().trim().max(20).regex(LENGTH, 'A spacing such as 0 or -0.02em').optional(),
      /** 3.33 — the links' colour, the header bar's colour while the menu is open, and no mark on the current page's link. */
      itemColor: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
      barColor: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
      noCurrentMark: z.boolean().optional(),
      /** 3.33.1 — full-screen menus: the links' face, and capitals or as written. */
      itemFont: z.enum(['body', 'display']).optional(),
      itemTransform: z.enum(['none', 'uppercase']).optional(),
      /** What opens a link's sub-items: a + in a circle (as before), a plain +, or a chevron. */
      expandIcon: z.enum(['circle', 'plus', 'chevron']).optional(),
      /** The menu's own colour, instead of the page's. */
      background: z.string().trim().regex(HEX, 'A hex colour such as #000000').optional(),
      /** The contact details: a column at the side (the creative menu, as before), a row at the bottom left of any full-screen menu, or none. */
      contactPosition: z.enum(['column', 'row', 'off']).optional(),
      /** Which details it shows; each unset shows it when there is one. */
      contactEmail: z.boolean().optional(),
      contactAddress: z.boolean().optional(),
      contactSocial: z.boolean().optional(),

      /* ── 3.24 — the full-screen menu as a column beside the dimmed page ── */
      /** How wide the menu is, e.g. 380px; unset is the whole screen (as before). The page beside it is dimmed. */
      columnWidth: z.string().trim().max(40).regex(LENGTH, 'A size such as 380px').optional(),
      /** The links from the top (as before) or centred up and down. */
      verticalAlign: z.enum(['top', 'center']).optional(),
      /** The + at the row's far end (as before) or beside the words. */
      expandAt: z.enum(['end', 'beside']).optional(),
      /** The site's header out of sight while the menu is open; the close button stays. */
      hideHeader: z.boolean().optional(),
      /** The contact row's social links: icons, names or short labels, and which networks; unset follows Menus. */
      socialStyle: z.enum(SOCIAL_LABEL_STYLES).optional(),
      socialNetworks: z.array(z.enum(SOCIAL_NETWORKS)).max(20).optional(),
      /** Words before the phone number, e.g. "Ph:". */
      phoneLabel: z.string().trim().max(20).optional(),
      /** 3.25 — with a width: how dark the page beside the column is, 0–100 (unset is 50). */
      dim: z.number().int().min(0).max(100).optional(),
      /** 3.27 — the colour of that dim; unset is black. */
      dimColor: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
      /** 3.25 — with a width: the column in the menu's colour (as before) or none — the links stand on the dimmed page. */
      columnPanel: z.enum(['panel', 'none']).optional(),
      /** 3.25 — the contact row: the heading small and muted, the details large (as before), or the heading strong and the details muted. */
      contactEmphasis: z.enum(['value', 'title']).optional(),
      /** 3.25 — the social links in circles (as before) or as bare icons. */
      socialLook: z.enum(['circle', 'plain']).optional(),
      /** 3.26 — the links' line height and the space above and below each (full-screen menus); the column's side padding; the social links under the contact details (as before) or beside them. */
      itemLineHeight: z.string().trim().max(20).regex(LINE, 'A line height such as 1.2 or 54px').optional(),
      itemPadding: z.string().trim().max(40).regex(LENGTH, 'A size such as 8px').optional(),
      columnPadding: z.string().trim().max(40).regex(LENGTH, 'A size such as 54px').optional(),
      socialPlace: z.enum(['below', 'beside']).optional(),

      /* ── 3.28 — the full-screen menu's last details ── */
      /** A link's sub-items open under it (as before) or as a second column beside the list, the other links dimmed. */
      submenuLayout: z.enum(['inline', 'beside']).optional(),
      /** Under the pointer: the accent colour (as before) or the link keeps its colour and moves right. */
      itemHover: z.enum(['colour', 'shift']).optional(),
      shiftBy: len(),
      /** How long the menu takes to fade in and out, ms; unset arrives as before and goes at once. */
      duration: ms(),
      /** The space above the list. */
      listTop: len(),
      /** The contact row's text size and colour. */
      contactSize: len(),
      contactColor: colour(),
      /** The side drawer's details (side and push drawers, and the phones' drawer). */
      drawer: drawerSchema.optional(),
      /** 3.37 — the close button's X drawn in two lines: their length, thickness and colour (unset, the drawn 22px icon). */
      closeIcon: z.object({ size: len(), thickness: len(), color: colour() }).optional(),

      /* ── 3.24 — phones: a menu of their own ── */
      onPhones: z
        .object({
          /** The menu style on phones; unset uses the one above at every width (as before). */
          variant: z.enum(MOBILE_MENU_VARIANTS).optional(),
          /** Up to which width: phones (768px, unset) or tablets too (1024px). */
          upTo: z.enum(['mobile', 'tablet']).optional(),
          side: z.enum(['left', 'right']).optional(),
          /** A drawer's width, e.g. 320px. */
          width: z.string().trim().max(40).regex(LENGTH, 'A size such as 320px').optional(),
          itemSize: z.string().trim().max(40).regex(LENGTH, 'A size such as 18px').optional(),
          itemWeight: z.enum(['300', '400', '500', '600', '700', '800']).optional(),
          /** Which menu: the header's (unset), the Overlay menu or (3.25) the Phone menu from Menus. */
          source: z.enum(['main', 'overlay', 'phone']).optional(),
          /** The header button as the last link of the list, instead of a button. */
          ctaInList: z.boolean().optional(),
          /** 3.25 — the logo at the top (unset, shown), the lines between the links (unset, shown), what opens sub-items. */
          logo: z.boolean().optional(),
          dividers: z.boolean().optional(),
          expandIcon: z.enum(['chevron', 'plus']).optional(),
          /** 3.26 — the links' line height, the space above and below each, their colour. */
          itemLineHeight: z.string().trim().max(20).regex(LINE, 'A line height such as 1.2 or 24px').optional(),
          itemPadding: z.string().trim().max(40).regex(LENGTH, 'A size such as 8px').optional(),
          itemColor: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
          /** 3.27 — the space above the list, under the close button. */
          listTop: z.string().trim().max(40).regex(LENGTH, 'A size such as 48px').optional(),
        })
        .optional(),
    })
    .optional(),

  footer: z
    .object({
      variant: z.enum(FOOTER_VARIANTS).optional(),
      /** A "Share this page" chip on the footer's top edge (Unilever). */
      shareChip: z.boolean().optional(),
      /** 2.19 (T29) — the page lifts off the footer, which waits underneath. */
      reveal: z.boolean().optional(),
      /** Keep the reveal on phones too; off by default, where it costs more than it shows. */
      revealOnMobile: z.boolean().optional(),
      /** The footer's own background, when it should differ from the page's — a hex colour. */
      background: z.string().trim().regex(HEX, 'A hex colour such as #000000').optional(),
      /** 3.1 — what stands at the head of the footer: the built-in mark and the site name (as before), the uploaded logo, or nothing. */
      logo: z.enum(['mark', 'image', 'none']).optional(),
      /** 3.1 — the uploaded logo's height in the footer, px. */
      logoHeight: z.number().int().min(16).max(120).optional(),
      /** 3.13 — the footer logo's height on phones, px; unset keeps the height above. */
      logoHeightMobile: z.number().int().min(16).max(120).optional(),
      /** 3.1 — the footer as a panel: inset, in the panel colour and corners set in Appearance → Shape. */
      panel: z.boolean().optional(),
      /** 3.11 — false leaves the contact email out of the footer. */
      email: z.boolean().optional(),
      /** 3.11 — the copyright line in capitals like the rest of the bottom row (as before), or as written. */
      copyrightCase: z.enum(['upper', 'asWritten']).optional(),
      /** 3.22 — between the social links written as names or short labels: nothing (as before), a slash or a dot. */
      socialSeparator: z.enum(['none', 'slash', 'dot']).optional(),
      /** 3.23 — between the legal links in the bottom row: nothing (as before), a bar, a slash or a dot. */
      legalSeparator: z.enum(['none', 'bar', 'slash', 'dot']).optional(),
      /** 3.27 — the site's tagline under the logo (unset, shown) or not; the social and contact links in the head column, in its place, or below the columns (unset, as before). */
      tagline: z.boolean().optional(),
      /** 3.29 — `middle`: the social links as a column of their own between the head column and the menus. */
      socialPlace: z.enum(['head', 'below', 'middle']).optional(),
      /** 3.27 — on phones: each menu a list that opens (unset, as before) or open lists; the bottom row from the left (unset) or centred. */
      accordionMobile: z.boolean().optional(),
      bottomAlignMobile: z.enum(['left', 'center']).optional(),
      /** 3.22 — these social links as a list of icon and name under the others (phone, messengers), instead of among them. */
      contactLinks: z.array(z.enum(SOCIAL_NETWORKS)).max(12).optional(),

      /* ── 3.28 — the footer's last details ── */
      /** The social and contact icons: lines (as before) or filled. */
      iconSet: z.enum(['line', 'filled']).optional(),
      /** The contact links' size and weight. */
      contactSize: len(),
      contactWeight: weight(),
      /** The link columns: the first wider (as before) or all equal. */
      columns: z.enum(['auto', 'equal']).optional(),
      /** The menus' links: line height and the space between them; the column titles' letter spacing. */
      linkLineHeight: z.string().trim().max(20).regex(LINE, 'A line height such as 17px or 1.2').optional(),
      linkGap: gapLen(),
      titleTracking: len('A spacing such as -0.4px'),
      /** 3.38.1 — the links' letter spacing. */
      linkTracking: len('A spacing such as -0.3px'),
      /** The current page's link: its weight and colour. */
      activeWeight: weight(),
      activeColor: colour(),
      /** The separators between social and legal links: colour and space; the line above the bottom row. */
      separatorColor: colour(),
      separatorGap: len(),
      dividerColor: colour(),
      /** The reveal from this width up, px; unset follows the phone switch. */
      revealMinWidth: z.number().int().min(320).max(2560).optional(),

      /* ── 3.29 ── */
      /** An email sign-up in the head column: a heading, a line, the field with a round arrow (words in Site translations). */
      newsletter: z.boolean().optional(),
      /** A huge wordmark along the bottom edge — the uploaded logo, a picture of its own or the site name — cropped by the page's end. */
      wordmark: z.enum(['off', 'logo', 'image', 'name']).optional(),
      /** The wordmark's own picture, a /media/… address. */
      wordmarkImage: imageUrl.optional(),
      /** Its width, e.g. 34% or 460px (unset 34%); on phones its own (unset 80%). */
      wordmarkWidth: len('A size such as 34% or 460px'),
      wordmarkWidthMobile: len('A size such as 80%'),
      /** How much of it the page's end cuts off, % of its height (unset 45). */
      wordmarkCrop: z.number().int().min(0).max(90).optional(),
      /** Centred (unset) or from the left. */
      wordmarkAlign: z.enum(['center', 'left']).optional(),
      /** The name's colour (the logo keeps its own). */
      wordmarkColor: colour(),
      /** The bottom row — copyright and legal links (unset, shown). */
      bottomRow: z.boolean().optional(),
      /** On phones: the menus before the head column (unset, after it). */
      linksFirstMobile: z.boolean().optional(),
      /** On phones: the menus side by side in one row, open (unset, one under another). */
      linksRowMobile: z.boolean().optional(),

      /* ── 3.33 ── */
      /** The sign-up: the field with the arrow inside it (unset) or the field and the button as two separate things, with a gap. */
      newsletterLook: z.enum(['inline', 'split']).optional(),
      newsletterGap: len(),
      newsletterFieldFill: colour(),
      newsletterFieldText: colour(),
      newsletterFieldRadius: len('A size such as 30px'),
      newsletterSendFill: colour(),
      newsletterSendText: colour(),
      newsletterSendRadius: z.string().trim().max(40).regex(BOX, 'One to four sizes, e.g. 0 16px 0 16px').optional(),
      newsletterSendWidth: len(),
      newsletterTitle: typeStyleSchema.optional(),
      /** The social icons' colour. */
      socialColor: colour(),

      /* ── 3.33.1 ── */
      /** The links' size; the footer's padding (and on phones); the space between its parts on phones. */
      linkSize: len(),
      padding: z.string().trim().max(60).regex(BOX, 'One to four sizes, e.g. 60px or 40px 24px').optional(),
      paddingMobile: z.string().trim().max(60).regex(BOX, 'One to four sizes, e.g. 40px 24px').optional(),
      gapMobile: gapLen(),
      /** The social icons: the glyph's size, its box, and the space between them. */
      socialSize: len(),
      socialBox: len(),
      socialGap: gapLen(),
      /** The sign-up's sentence. */
      newsletterText: typeStyleSchema.optional(),
      /** The space between the link columns and a language row under them. */
      languagesGap: gapLen(),
      /** How far the wordmark rides up over what is above it, and on phones. */
      wordmarkPull: len(),
      wordmarkPullMobile: len(),

      /* ── 3.34 ── */
      /** The sign-up's width: a size, 100% (its whole column) or none; unset is the drawn 320px. On phones its own. */
      newsletterWidth: z.union([z.literal('none'), z.string().trim().max(40).regex(LENGTH, 'A size such as 420px or 100%, or none')]).optional(),
      newsletterWidthMobile: z.union([z.literal('none'), z.string().trim().max(40).regex(LENGTH, 'A size such as 100%, or none')]).optional(),
      /** The space between the menus' links on phones; unset follows linkGap. */
      linkGapMobile: gapLen(),
      /** The space between the language names on phones. */
      languagesGapMobile: gapLen(),

      /* ── 3.34.1 ── */
      /** The social icons in a ring (unset, as drawn) or bare, on every width; their box and glyph sizes still apply. */
      socialLook: z.enum(['circle', 'plain']).optional(),

      /* ── 3.37 ── */
      /** How much of the wordmark the page's end cuts off on phones, % of its height; unset keeps wordmarkCrop. */
      wordmarkCropMobile: z.number().int().min(0).max(90).optional(),
      /** The wordmark moved right (negative: left) from its aligned place, and on phones. */
      wordmarkOffset: len('A size such as 12px or -12px'),
      wordmarkOffsetMobile: len('A size such as 12px or -12px'),
      /** Wider than a tablet: the head column, the middle column and the menus as three equal parts (the menus at the end of theirs, the middle's content centred). */
      layoutDesktop: z.enum(['auto', 'thirds']).optional(),
      /** Wider than a tablet: the space between the footer's columns; with thirds, between the three parts. */
      columnGap: gapLen(),
      /** With thirds: the space between the menus; on phones, between the menus side by side (unset 16px). */
      menusGap: gapLen(),
      menusGapMobile: gapLen(),
      /** The space under the sign-up's heading (unset 6px). */
      newsletterTitleGap: gapLen(),
      /** The sign-up field's shadow: none, or its own; unset follows Fields. */
      newsletterFieldShadow: z.union([z.literal('none'), z.string().trim().max(120).regex(SHADOW, 'Such as 0 4px 20px rgba(0,0,0,0.1), or none')]).optional(),
    })
    .optional(),

  /** 3.29 — the language switcher, on a site with more than one language. */
  languages: z
    .object({
      /** A menu (the code and a chevron, opening the languages' names — as before) or the codes in a row, the current one marked. */
      look: z.enum(['menu', 'inline']).optional(),
      /** What each language is called in the row, e.g. { "ru": "РУ" }; unset is its code in capitals. */
      labels: z.record(z.string().regex(/^[a-z]{2,3}$/), z.string().trim().min(1).max(12)).optional(),
      /** The row's order, as language codes; unset follows the site's languages. */
      order: z.array(z.string().regex(/^[a-z]{2,3}$/)).max(20).optional(),
      /** The current language in the row: underlined (unset) or only in the active colour. */
      mark: z.enum(['underline', 'colour']).optional(),
      /** The space between the codes, e.g. 16px. */
      gap: len(),
      /** Also in the open menu, under the links; the header bar's copy then folds away with the links. */
      inMenu: z.boolean().optional(),
      /** In the footer: never (unset), always, or on phones only. */
      inFooter: z.enum(['off', 'always', 'phones']).optional(),
      /** 3.33 — where in the footer: with the head column (unset), or under the link columns at the right. */
      footerPlace: z.enum(['head', 'links']).optional(),
      /** 3.33.1 — with `links`, on phones: under everything else at the left, rather than under the links at the right. */
      footerPlaceMobile: z.enum(['below']).optional(),
      /** 3.33 — in the open menu: the codes' size. */
      menuSize: z.string().trim().max(40).regex(LENGTH, 'A size such as 20px').optional(),
      /** 3.38.3 — in the open menu: the space between the codes; unset, the header's `gap`. */
      menuGap: z.string().trim().max(40).regex(LENGTH, 'A length such as 16px').optional(),
      /** 3.37 — the colour of the codes that are not the current one (header, open menu, footer); unset is the nav colour. */
      color: colour(),
      /** 3.37 — a face per language code for its own name, e.g. { "el": "notoSerif" } (keys from the font list). */
      faces: z.record(z.string().regex(CODE), z.string().trim().regex(FACE, 'A face from the font list')).optional(),
      /** 3.37 — in the open full-screen menu: at the menu's foot (unset) or straight after the links. */
      menuPlace: z.enum(['foot', 'afterLinks']).optional(),
      /** 3.45 — the header bar's own look; unset follows `look`. The open menu's and the footer's copies keep `look`. */
      headerLook: z.enum(['menu', 'inline']).optional(),
      /** 3.45 — how the menu look is drawn: a plain button and a bordered list (unset), or a pill with the current code that grows down into a panel listing the others. */
      menuStyle: z.enum(['pill']).optional(),
      /** 3.45 — the pill's details; each unset keeps the drawn look. */
      pill: z
        .object({
          /** The pill's and the open panel's colour, padding (one to four sizes), corners and shadow. */
          background: colour(),
          padding: box(),
          radius: len('A size such as 20px'),
          shadow: z.union([z.literal('none'), z.string().trim().max(120).regex(SHADOW, 'Such as 0 6px 10px rgba(0,0,0,0.06), or none')]).optional(),
          /** The space between the code and the chevron. */
          gap: len('A length such as 12px'),
          /** The current language's code: its colour (unset, the active colour) and line height. */
          codeColor: colour(),
          line: z.string().trim().max(40).regex(LINE, 'A line height such as 1.25 or 20px').optional(),
          /** The chevron: width and height (px), line weight (px) and colour (unset, the code's). */
          chevronWidth: z.number().int().min(4).max(40).optional(),
          chevronHeight: z.number().int().min(2).max(40).optional(),
          chevronStroke: z.number().min(0.5).max(6).optional(),
          chevronColor: colour(),
          /** A chevron-sized space before the code too, so the code sits in the pill's middle. */
          chevronBalance: z.boolean().optional(),
          /** The other languages in the open panel: their colour (unset, the row's `color`), line height (unset, `line`) and the space between them. */
          itemColor: colour(),
          itemLine: z.string().trim().max(40).regex(LINE, 'A line height such as 1.12').optional(),
          itemGap: len('A length such as 12px'),
          /** The space from the code's line to the first of them, and under the last. */
          listGap: len('A length such as 12px'),
          listEnd: len('A length such as 8px'),
        })
        .optional(),
    })
    .optional(),

  /** 2.19 (T27) — a pointer of the site's own, on fine pointers only. */
  cursor: z
    .object({
      style: z.enum(['off', 'dotRing', 'dot', 'ring', 'blend']).optional(),
      /** The word over pictures and films ("View"); empty shows none. */
      mediaLabel: z.string().trim().max(16).optional(),
      /** 3.24 — over a picture that is a link: nothing more (as before), the word above, or a disc with an arrow. */
      linkedMedia: z.enum(['off', 'word', 'arrow']).optional(),
      /** 3.24 — that disc's size, px, and colour. */
      discSize: z.number().int().min(24).max(160).optional(),
      discColor: z.string().trim().max(60).regex(COLOR, 'A colour').optional(),
      /** 3.28 — the disc's arrow drawn in a line (as before) or filled, its size (px); the disc's blur (unset, a light one); pictures that open the lightbox too; how long the ring takes to catch up (ms, unset about 250). */
      arrowStyle: z.enum(['stroke', 'filled']).optional(),
      arrowSize: z.number().int().min(8).max(64).optional(),
      discBlur: z.boolean().optional(),
      lightbox: z.boolean().optional(),
      follow: z.number().int().min(0).max(1000).optional(),
    })
    .optional(),

  /** 2.19 (T28) — how one page gives way to the next. */
  transition: z
    .object({
      style: z.enum(['off', 'fadeUp', 'fade', 'slide', 'curtain']).optional(),
      /** The logo over the page on the very first load, for at most a second and a half. */
      preloader: z.boolean().optional(),
      /** 3.22 — the first page of a visit arrives the way the others do. */
      firstLoad: z.boolean().optional(),
      /** 3.22 — how a page leaves: fading (as before), or fading and moving up, as long as its arrival. */
      leave: z.enum(['fade', 'fadeUp']).optional(),
      /** 3.28 — the loading screen's own picture (an animated GIF too) and colour; unset, the logo on the page colour. */
      preloaderImage: imageUrl.optional(),
      preloaderBackground: colour(),
      preloaderSize: len('A size such as 180px'),
      /** 3.28 — the loading screen between every two pages, not only on the first load (needs a page-change style). */
      preloaderEvery: z.boolean().optional(),
      /** 3.28 — the header fades out and in with the page. */
      headerFade: z.boolean().optional(),
    })
    .optional(),

  /** 2.19 (T30) — fixed rails down the sides of wide screens. */
  rails: z
    .object({
      enabled: z.boolean().optional(),
      /** Scroll-to-top with a progress bar: on which side, or none. */
      scrollSide: z.enum(['left', 'right', 'none']).optional(),
      scrollLabel: z.string().trim().max(30).optional(),
      /** The site's social links, with a label: on which side, or none. */
      socialSide: z.enum(['left', 'right', 'none']).optional(),
      socialLabel: z.string().trim().max(30).optional(),
      /** Appear only once the reader is a screen down. */
      afterFirstScreen: z.boolean().optional(),
      /** Invert against whatever is behind them, so they read over light and dark sections alike. */
      autoContrast: z.boolean().optional(),
      /** Pages to leave them off — paths, `*` at the end for everything under one. */
      hideOn: z.array(z.string().trim().max(200).regex(/^\/[A-Za-z0-9._~\-/%]*\*?$/)).max(20).optional(),
      /** The width they appear from, in px. */
      minWidth: z.number().int().min(768).max(2560).optional(),
      /* ── 3.22 — how they read ── */
      /** The labels' face (unset, Appearance → Labels), the text's, or the headings'. */
      font: z.enum(['label', 'body', 'display']).optional(),
      /** Capitals (unset, as the labels) or as written. */
      case: z.enum(['label', 'upper', 'none']).optional(),
      /** px */
      size: z.number().int().min(8).max(24).optional(),
      weight: z.enum(['400', '500', '600', '700']).optional(),
      /** Between the social links: nothing (as before), a slash or a dot. */
      separator: z.enum(['none', 'slash', 'dot']).optional(),
      /** Up and down the middle of the screen (as before), or down at the bottom. */
      position: z.enum(['center', 'bottom']).optional(),
      /** Each part stacked (as before), or the whole rail one line written up the edge. */
      orientation: z.enum(['stacked', 'row']).optional(),
      /** 3.23 — which social links the rail shows, in this order; unset is every one. */
      networks: z.array(z.enum(SOCIAL_NETWORKS)).max(20).optional(),
      /** 3.28 — the progress line: above or below the words (as drawn: after them), its track and fill colours, which way it fills; the rails' distance from the edge. */
      barPlace: z.enum(['above', 'below']).optional(),
      barTrack: z.union([z.literal('transparent'), z.string().trim().max(60).regex(COLOR, 'A colour')]).optional(),
      barFill: colour(),
      barDirection: z.enum(['down', 'up']).optional(),
      inset: len('A size such as 48px'),
    })
    .optional(),

  /** GL4 — one line above the header. */
  announcement: z
    .object({
      enabled: z.boolean().optional(),
      text: z.string().trim().max(160).optional(),
      linkLabel: z.string().trim().max(40).optional(),
      href: href.optional(),
      dismissible: z.boolean().optional(),
    })
    .optional(),

  /** GL5 — suggests another regional or language version of the site. */
  regionBar: z
    .object({
      enabled: z.boolean().optional(),
      message: z.string().trim().max(200).optional(),
      buttonLabel: z.string().trim().max(30).optional(),
      options: z
        .array(z.object({ label: z.string().trim().min(1).max(60), href }))
        .max(12)
        .optional(),
    })
    .optional(),

  /** GL1 — floating button back to the top of the page. */
  backToTop: z.boolean().optional(),
  /** 3.22 — the pause buttons over background and ambient films (unset or true, as before). Off, films are moving pictures only. */
  videoControls: z.boolean().optional(),
  /** GL3 — a footer switch that stops animation for this visitor. */
  motionToggle: z.boolean().optional(),
  /** 2.20 — stops animation for every visitor: the site-wide answer to the switch above. */
  reduceMotion: z.boolean().optional(),
  /** GL6 — lets visitors choose light or dark; needs the dark palette. */
  themeToggle: z.boolean().optional(),
});

export type Chrome = z.infer<typeof chromeSchema>;
/** 3.45 — the language menu drawn as a pill. */
export type LanguagePill = NonNullable<NonNullable<Chrome['languages']>['pill']>;

/** The chrome with every default filled in, which is what components read. */
export type ResolvedChrome = {
  header: {
    variant: HeaderVariant;
    sticky: boolean;
    stickyMobile: boolean;
    stickyDesktop: boolean;
    overlay: boolean;
    collapseAt: CollapseTier;
    search: boolean;
    ctaOnMobile: boolean;
    menuLabel: string;
    railButton: 'top' | 'center';
    menuSide: 'left' | 'right';
    notchBackground?: string;
    notchRadius: number;
    background: 'solid' | 'transparent' | 'glass';
    glassBlur: number;
    glassOpacity: number;
    glassSaturate: number;
    border: boolean;
    under: boolean;
    ctaColors: { text?: string; background?: string; border?: string; hoverText?: string; hoverBackground?: string; hoverBorder?: string };
    ctaStyle: 'primary' | 'outline';
    ctaBorderWidth?: number;
    activeMatch: 'section' | 'exact';
    parentLink: 'button' | 'link';
    /** 3.28 — the rest of the header's details are written by `chromeCss`; these few change the markup. */
    dropdown?: DropdownLook;
    menuIcon: 'lines' | 'bars';
    menuButtonBackground?: string;
    menuButtonColor?: string;
    behaviour: 'always' | 'hide' | 'shrink';
    logoMobile: 'left' | 'center' | 'afterMenu';
    height: { base?: number; laptop?: number; tablet?: number; mobile?: number };
  };
  megaMenu: MegaVariant;
  mobileMenu: {
    variant: MobileMenuVariant;
    side: 'left' | 'right';
    align: 'left' | 'center';
    ctaPosition: 'top' | 'bottom' | 'off';
    largeType: boolean;
    services: boolean;
    itemSize?: string;
    itemSizeMobile?: string;
    itemWeight?: string;
    itemTracking?: string;
    expandIcon: 'circle' | 'plus' | 'chevron';
    background?: string;
    contactPosition: 'column' | 'row' | 'off';
    contactEmail: boolean;
    contactAddress: boolean;
    contactSocial: boolean;
    source: 'main' | 'overlay';
    size: 'large' | 'huge';
    entrance: 'none' | 'fade' | 'slide' | 'stagger';
    opacity: number;
    hoverImages: boolean;
    contactTitle?: string;
    phone?: string;
    closeAtToggle: boolean;
    servicesLook: 'list' | 'rows';
    columnWidth?: string;
    verticalAlign: 'top' | 'center';
    expandAt: 'end' | 'beside';
    hideHeader: boolean;
    socialStyle?: SocialLabelStyle;
    socialNetworks?: SocialNetwork[];
    phoneLabel?: string;
    dim?: number;
    dimColor?: string;
    columnPanel: 'panel' | 'none';
    contactEmphasis: 'value' | 'title';
    socialLook: 'circle' | 'plain';
    itemLineHeight?: string;
    itemPadding?: string;
    columnPadding?: string;
    socialPlace: 'below' | 'beside';
    submenuLayout: 'inline' | 'beside';
    itemHover: 'colour' | 'shift';
    duration?: number;
    drawer?: DrawerLook;
    /** 3.37 — the close X drawn in two lines (its sizes are written by `chromeCss`). */
    closeIcon: boolean;
    onPhones?: {
      variant: MobileMenuVariant;
      upTo: 'mobile' | 'tablet';
      side: 'left' | 'right';
      width?: string;
      itemSize?: string;
      itemWeight?: string;
      source: 'main' | 'overlay' | 'phone';
      ctaInList: boolean;
      logo: boolean;
      dividers: boolean;
      expandIcon: 'chevron' | 'plus';
      itemLineHeight?: string;
      itemPadding?: string;
      itemColor?: string;
      listTop?: string;
    };
  };
  footer: {
    variant: FooterVariant;
    shareChip: boolean;
    reveal: boolean;
    revealOnMobile: boolean;
    background?: string;
    logo: 'mark' | 'image' | 'none';
    logoHeight?: number;
    logoHeightMobile?: number;
    panel: boolean;
    email: boolean;
    copyrightCase: 'upper' | 'asWritten';
    socialSeparator: 'none' | 'slash' | 'dot';
    legalSeparator: 'none' | 'bar' | 'slash' | 'dot';
    tagline: boolean;
    socialPlace: 'head' | 'below' | 'middle';
    accordionMobile: boolean;
    bottomAlignMobile: 'left' | 'center';
    contactLinks: SocialNetwork[];
    iconSet: 'line' | 'filled';
    columns: 'auto' | 'equal';
    /** 3.28 — the current page's link is marked only when it is styled. */
    activeLink: boolean;
    revealMinWidth?: number;
    newsletter: boolean;
    wordmark: 'off' | 'logo' | 'image' | 'name';
    wordmarkImage?: string;
    wordmarkWidth?: string;
    wordmarkWidthMobile?: string;
    wordmarkCrop: number;
    wordmarkAlign: 'center' | 'left';
    wordmarkColor?: string;
    bottomRow: boolean;
    linksFirstMobile: boolean;
    linksRowMobile: boolean;
    newsletterLook: 'inline' | 'split';
  };
  languages: {
    look: 'menu' | 'inline';
    labels: Record<string, string>;
    order?: string[];
    mark: 'underline' | 'colour';
    gap?: string;
    inMenu: boolean;
    inFooter: 'off' | 'always' | 'phones';
    footerPlace: 'head' | 'links';
    footerPlaceMobile?: 'below';
    menuPlace: 'foot' | 'afterLinks';
    /** 3.45 — set only when chosen. */
    headerLook?: 'menu' | 'inline';
    menuStyle?: 'pill';
    pill?: LanguagePill;
  };
  cursor: {
    style: 'off' | 'dotRing' | 'dot' | 'ring' | 'blend';
    mediaLabel?: string;
    linkedMedia: 'off' | 'word' | 'arrow';
    discSize?: number;
    discColor?: string;
    arrowStyle: 'stroke' | 'filled';
    arrowSize?: number;
    discBlur: boolean;
    lightbox: boolean;
    follow?: number;
  };
  transition: {
    style: 'off' | 'fadeUp' | 'fade' | 'slide' | 'curtain';
    preloader: boolean;
    firstLoad: boolean;
    leave: 'fade' | 'fadeUp';
    preloaderImage?: string;
    preloaderBackground?: string;
    preloaderSize?: string;
    preloaderEvery: boolean;
    headerFade: boolean;
  };
  rails: {
    scrollSide: 'left' | 'right' | 'none';
    scrollLabel: string;
    socialSide: 'left' | 'right' | 'none';
    socialLabel: string;
    afterFirstScreen: boolean;
    autoContrast: boolean;
    hideOn: string[];
    minWidth: number;
    font: 'label' | 'body' | 'display';
    case: 'label' | 'upper' | 'none';
    size?: number;
    weight?: '400' | '500' | '600' | '700';
    separator: 'none' | 'slash' | 'dot';
    position: 'center' | 'bottom';
    orientation: 'stacked' | 'row';
    networks?: SocialNetwork[];
    barPlace?: 'above' | 'below';
    barTrack?: string;
    barFill?: string;
    barDirection?: 'down' | 'up';
    inset?: string;
  } | null;
  announcement: { text: string; linkLabel?: string; href?: string; dismissible: boolean } | null;
  regionBar: { message: string; buttonLabel: string; options: { label: string; href: string }[] } | null;
  backToTop: boolean;
  videoControls: boolean;
  motionToggle: boolean;
  reduceMotion: boolean;
  themeToggle: boolean;
};

/**
 * Fill in the defaults. A site that has never touched these settings gets the
 * header, menus and footer it shipped with: classic bar, compact dropdowns,
 * full-screen drill-down on phones, sitemap footer.
 */
export function resolveChrome(chrome: Chrome | undefined): ResolvedChrome {
  const c = chrome ?? {};
  const announcement = c.announcement?.enabled && c.announcement.text ? c.announcement : null;
  const region = c.regionBar?.enabled && c.regionBar.message ? c.regionBar : null;

  const variant = c.header?.variant ?? 'classic';
  /* A header down the side of the page has no hero to lie over, and its
     dropdowns open beside it, so the wide panels cannot apply. */
  const beside = variant === 'sidebar' || variant === 'rail';
  /* 2.21 — the notch is cut into the first section; it neither sticks nor lies over a hero. */
  const notch = variant === 'notch';

  return {
    header: {
      variant,
      sticky: notch ? false : (c.header?.sticky ?? true),
      stickyMobile: notch ? (c.header?.stickyMobile ?? false) : false,
      stickyDesktop: notch ? (c.header?.stickyDesktop ?? false) : false,
      overlay: beside || notch ? false : (c.header?.overlay ?? false),
      collapseAt: c.header?.collapseAt ?? 'tablet',
      search: c.header?.search ?? false,
      ctaOnMobile: c.header?.ctaOnMobile ?? false,
      menuLabel: c.header?.menuLabel || 'Menu',
      railButton: c.header?.railButton ?? 'top',
      menuSide: c.header?.menuSide ?? 'left',
      notchBackground: c.header?.notchBackground && HEX.test(c.header.notchBackground) ? c.header.notchBackground : undefined,
      notchRadius: c.header?.notchRadius ?? 32,
      background: c.header?.background ?? 'solid',
      glassBlur: c.header?.glassBlur ?? 14,
      glassOpacity: c.header?.glassOpacity ?? 60,
      glassSaturate: c.header?.glassSaturate ?? 120,
      border: c.header?.border !== false,
      // Beside the page or cut into the first section, there is nothing for the page to run under.
      under: beside || notch ? false : (c.header?.under ?? false),
      ctaColors: Object.fromEntries(Object.entries(c.header?.ctaColors ?? {}).filter(([, v]) => typeof v === 'string' && HEX.test(v))),
      ctaStyle: c.header?.ctaStyle ?? 'primary',
      ctaBorderWidth: c.header?.ctaBorderWidth,
      activeMatch: c.header?.activeMatch ?? 'section',
      parentLink: c.header?.parentLink ?? 'button',
      dropdown: c.header?.dropdown,
      menuIcon: c.header?.menuIcon ?? 'lines',
      menuButtonBackground: c.header?.menuButtonBackground && COLOR.test(c.header.menuButtonBackground) ? c.header.menuButtonBackground : undefined,
      menuButtonColor: c.header?.menuButtonColor && COLOR.test(c.header.menuButtonColor) ? c.header.menuButtonColor : undefined,
      behaviour: c.header?.behaviour ?? 'always',
      logoMobile: c.header?.logoMobile ?? 'left',
      height: c.header?.height ?? {},
    },
    megaMenu: beside ? 'compact' : (c.megaMenu ?? 'compact'),
    mobileMenu: {
      variant: c.mobileMenu?.variant ?? 'drilldown',
      side: c.mobileMenu?.side ?? 'right',
      align: c.mobileMenu?.align ?? 'left',
      ctaPosition: c.mobileMenu?.ctaPosition ?? 'top',
      largeType: c.mobileMenu?.largeType ?? false,
      source: c.mobileMenu?.source ?? 'main',
      size: c.mobileMenu?.size ?? 'large',
      entrance: c.mobileMenu?.entrance ?? 'none',
      opacity: c.mobileMenu?.opacity ?? 100,
      hoverImages: c.mobileMenu?.hoverImages ?? false,
      contactTitle: c.mobileMenu?.contactTitle || undefined,
      phone: c.mobileMenu?.phone || undefined,
      closeAtToggle: c.mobileMenu?.closeAtToggle ?? false,
      servicesLook: c.mobileMenu?.servicesLook ?? 'list',
      services: c.mobileMenu?.services !== false,
      itemSize: c.mobileMenu?.itemSize && LENGTH.test(c.mobileMenu.itemSize) ? c.mobileMenu.itemSize : undefined,
      itemSizeMobile: c.mobileMenu?.itemSizeMobile && LENGTH.test(c.mobileMenu.itemSizeMobile) ? c.mobileMenu.itemSizeMobile : undefined,
      itemWeight: c.mobileMenu?.itemWeight,
      itemTracking: c.mobileMenu?.itemTracking && LENGTH.test(c.mobileMenu.itemTracking) ? c.mobileMenu.itemTracking : undefined,
      expandIcon: c.mobileMenu?.expandIcon ?? 'circle',
      background: c.mobileMenu?.background && HEX.test(c.mobileMenu.background) ? c.mobileMenu.background : undefined,
      contactPosition: c.mobileMenu?.contactPosition ?? 'column',
      contactEmail: c.mobileMenu?.contactEmail !== false,
      contactAddress: c.mobileMenu?.contactAddress !== false,
      contactSocial: c.mobileMenu?.contactSocial !== false,
      columnWidth: c.mobileMenu?.columnWidth && LENGTH.test(c.mobileMenu.columnWidth) ? c.mobileMenu.columnWidth : undefined,
      verticalAlign: c.mobileMenu?.verticalAlign ?? 'top',
      expandAt: c.mobileMenu?.expandAt ?? 'end',
      hideHeader: c.mobileMenu?.hideHeader ?? false,
      socialStyle: c.mobileMenu?.socialStyle,
      socialNetworks: c.mobileMenu?.socialNetworks?.length ? c.mobileMenu.socialNetworks : undefined,
      phoneLabel: c.mobileMenu?.phoneLabel || undefined,
      dim: c.mobileMenu?.dim,
      dimColor: c.mobileMenu?.dimColor && COLOR.test(c.mobileMenu.dimColor) ? c.mobileMenu.dimColor : undefined,
      columnPanel: c.mobileMenu?.columnPanel ?? 'panel',
      contactEmphasis: c.mobileMenu?.contactEmphasis ?? 'value',
      socialLook: c.mobileMenu?.socialLook ?? 'circle',
      itemLineHeight: c.mobileMenu?.itemLineHeight && LINE.test(c.mobileMenu.itemLineHeight) ? c.mobileMenu.itemLineHeight : undefined,
      itemPadding: c.mobileMenu?.itemPadding && LENGTH.test(c.mobileMenu.itemPadding) ? c.mobileMenu.itemPadding : undefined,
      columnPadding: c.mobileMenu?.columnPadding && LENGTH.test(c.mobileMenu.columnPadding) ? c.mobileMenu.columnPadding : undefined,
      socialPlace: c.mobileMenu?.socialPlace ?? 'below',
      submenuLayout: c.mobileMenu?.submenuLayout ?? 'inline',
      itemHover: c.mobileMenu?.itemHover ?? 'colour',
      duration: c.mobileMenu?.duration,
      drawer: c.mobileMenu?.drawer,
      closeIcon: Boolean(c.mobileMenu?.closeIcon && Object.values(c.mobileMenu.closeIcon).some((v) => typeof v === 'string' && v !== '')),
      onPhones: c.mobileMenu?.onPhones?.variant
        ? {
            variant: c.mobileMenu.onPhones.variant,
            upTo: c.mobileMenu.onPhones.upTo ?? 'mobile',
            side: c.mobileMenu.onPhones.side ?? c.mobileMenu?.side ?? 'right',
            width: c.mobileMenu.onPhones.width && LENGTH.test(c.mobileMenu.onPhones.width) ? c.mobileMenu.onPhones.width : undefined,
            itemSize: c.mobileMenu.onPhones.itemSize && LENGTH.test(c.mobileMenu.onPhones.itemSize) ? c.mobileMenu.onPhones.itemSize : undefined,
            itemWeight: c.mobileMenu.onPhones.itemWeight,
            source: c.mobileMenu.onPhones.source ?? 'main',
            ctaInList: c.mobileMenu.onPhones.ctaInList ?? false,
            logo: c.mobileMenu.onPhones.logo !== false,
            dividers: c.mobileMenu.onPhones.dividers !== false,
            expandIcon: c.mobileMenu.onPhones.expandIcon ?? 'chevron',
            itemLineHeight: c.mobileMenu.onPhones.itemLineHeight && LINE.test(c.mobileMenu.onPhones.itemLineHeight) ? c.mobileMenu.onPhones.itemLineHeight : undefined,
            itemPadding: c.mobileMenu.onPhones.itemPadding && LENGTH.test(c.mobileMenu.onPhones.itemPadding) ? c.mobileMenu.onPhones.itemPadding : undefined,
            itemColor: c.mobileMenu.onPhones.itemColor && COLOR.test(c.mobileMenu.onPhones.itemColor) ? c.mobileMenu.onPhones.itemColor : undefined,
            listTop: c.mobileMenu.onPhones.listTop && LENGTH.test(c.mobileMenu.onPhones.listTop) ? c.mobileMenu.onPhones.listTop : undefined,
          }
        : undefined,
    },
    footer: {
      variant: c.footer?.variant ?? 'sitemap',
      shareChip: c.footer?.shareChip ?? false,
      reveal: c.footer?.reveal ?? false,
      revealOnMobile: c.footer?.revealOnMobile ?? false,
      background: c.footer?.background && HEX.test(c.footer.background) ? c.footer.background : undefined,
      logo: c.footer?.logo ?? 'mark',
      logoHeight: c.footer?.logoHeight,
      logoHeightMobile: c.footer?.logoHeightMobile,
      panel: c.footer?.panel ?? false,
      email: c.footer?.email ?? true,
      copyrightCase: c.footer?.copyrightCase ?? 'upper',
      socialSeparator: c.footer?.socialSeparator ?? 'none',
      legalSeparator: c.footer?.legalSeparator ?? 'none',
      tagline: c.footer?.tagline !== false,
      socialPlace: c.footer?.socialPlace ?? 'below',
      accordionMobile: c.footer?.accordionMobile !== false,
      bottomAlignMobile: c.footer?.bottomAlignMobile ?? 'left',
      contactLinks: c.footer?.contactLinks ?? [],
      iconSet: c.footer?.iconSet ?? 'line',
      columns: c.footer?.columns ?? 'auto',
      activeLink: Boolean(c.footer?.activeWeight || c.footer?.activeColor),
      revealMinWidth: c.footer?.revealMinWidth,
      newsletter: c.footer?.newsletter ?? false,
      wordmark: c.footer?.wordmark ?? 'off',
      wordmarkImage: c.footer?.wordmarkImage || undefined,
      wordmarkWidth: c.footer?.wordmarkWidth && LENGTH.test(c.footer.wordmarkWidth) ? c.footer.wordmarkWidth : undefined,
      wordmarkWidthMobile: c.footer?.wordmarkWidthMobile && LENGTH.test(c.footer.wordmarkWidthMobile) ? c.footer.wordmarkWidthMobile : undefined,
      wordmarkCrop: c.footer?.wordmarkCrop ?? 45,
      wordmarkAlign: c.footer?.wordmarkAlign ?? 'center',
      wordmarkColor: c.footer?.wordmarkColor && COLOR.test(c.footer.wordmarkColor) ? c.footer.wordmarkColor : undefined,
      bottomRow: c.footer?.bottomRow !== false,
      linksFirstMobile: c.footer?.linksFirstMobile ?? false,
      linksRowMobile: c.footer?.linksRowMobile ?? false,
      newsletterLook: c.footer?.newsletterLook ?? 'inline',
    },
    cursor: {
      style: c.cursor?.style ?? 'off',
      mediaLabel: c.cursor?.mediaLabel || undefined,
      linkedMedia: c.cursor?.linkedMedia ?? 'off',
      discSize: c.cursor?.discSize,
      discColor: c.cursor?.discColor && COLOR.test(c.cursor.discColor) ? c.cursor.discColor : undefined,
      arrowStyle: c.cursor?.arrowStyle ?? 'stroke',
      arrowSize: c.cursor?.arrowSize,
      discBlur: c.cursor?.discBlur !== false,
      lightbox: c.cursor?.lightbox ?? false,
      follow: c.cursor?.follow,
    },
    transition: {
      style: c.transition?.style ?? 'off',
      preloader: c.transition?.preloader ?? false,
      firstLoad: c.transition?.firstLoad ?? false,
      leave: c.transition?.leave ?? 'fade',
      preloaderImage: c.transition?.preloaderImage || undefined,
      preloaderBackground: c.transition?.preloaderBackground && COLOR.test(c.transition.preloaderBackground) ? c.transition.preloaderBackground : undefined,
      preloaderSize: c.transition?.preloaderSize && LENGTH.test(c.transition.preloaderSize) ? c.transition.preloaderSize : undefined,
      preloaderEvery: Boolean(c.transition?.preloader && c.transition.preloaderEvery && (c.transition.style ?? 'off') !== 'off'),
      headerFade: Boolean(c.transition?.headerFade && (c.transition.style ?? 'off') !== 'off'),
    },
    rails: c.rails?.enabled
      ? {
          scrollSide: c.rails.scrollSide ?? 'left',
          scrollLabel: c.rails.scrollLabel || 'Scroll to top',
          socialSide: c.rails.socialSide ?? 'right',
          socialLabel: c.rails.socialLabel || 'Follow us —',
          afterFirstScreen: c.rails.afterFirstScreen ?? false,
          autoContrast: c.rails.autoContrast ?? false,
          hideOn: c.rails.hideOn ?? [],
          minWidth: c.rails.minWidth ?? 1181,
          font: c.rails.font ?? 'label',
          case: c.rails.case ?? 'label',
          size: c.rails.size,
          weight: c.rails.weight,
          separator: c.rails.separator ?? 'none',
          position: c.rails.position ?? 'center',
          orientation: c.rails.orientation ?? 'stacked',
          networks: c.rails.networks?.length ? c.rails.networks : undefined,
          barPlace: c.rails.barPlace,
          barTrack: c.rails.barTrack === 'transparent' || (c.rails.barTrack && COLOR.test(c.rails.barTrack)) ? c.rails.barTrack : undefined,
          barFill: c.rails.barFill && COLOR.test(c.rails.barFill) ? c.rails.barFill : undefined,
          barDirection: c.rails.barDirection,
          inset: c.rails.inset && LENGTH.test(c.rails.inset) ? c.rails.inset : undefined,
        }
      : null,
    announcement: announcement
      ? {
          text: announcement.text!,
          linkLabel: announcement.linkLabel,
          href: announcement.href,
          dismissible: announcement.dismissible ?? true,
        }
      : null,
    regionBar: region
      ? {
          message: region.message!,
          buttonLabel: region.buttonLabel || 'Continue',
          options: region.options ?? [],
        }
      : null,
    languages: {
      look: c.languages?.look ?? 'menu',
      labels: c.languages?.labels ?? {},
      order: c.languages?.order?.length ? c.languages.order : undefined,
      mark: c.languages?.mark ?? 'underline',
      gap: c.languages?.gap && LENGTH.test(c.languages.gap) ? c.languages.gap : undefined,
      inMenu: c.languages?.inMenu ?? false,
      inFooter: c.languages?.inFooter ?? 'off',
      footerPlace: c.languages?.footerPlace ?? 'head',
      footerPlaceMobile: c.languages?.footerPlaceMobile,
      menuPlace: c.languages?.menuPlace ?? 'foot',
      // 3.45 — written only when set, so an untouched site's switcher is given exactly what it was.
      ...(c.languages?.headerLook ? { headerLook: c.languages.headerLook } : {}),
      ...(c.languages?.menuStyle ? { menuStyle: c.languages.menuStyle } : {}),
      ...(c.languages?.menuStyle && c.languages.pill ? { pill: c.languages.pill } : {}),
    },
    backToTop: c.backToTop ?? false,
    videoControls: c.videoControls !== false,
    // With motion off for everyone, a switch to turn it off is a switch that does nothing.
    motionToggle: (c.motionToggle ?? false) && !c.reduceMotion,
    reduceMotion: c.reduceMotion ?? false,
    themeToggle: c.themeToggle ?? false,
  };
}

/** Labels for the admin, in the words the Pattern Book uses. */
export const HEADER_VARIANT_LABELS: Record<HeaderVariant, { label: string; hint: string }> = {
  classic: { label: 'Classic bar', hint: 'Logo left, links, buttons right' },
  centered: { label: 'Centred logo', hint: 'Menu button left, logo centre, icons right' },
  slim: { label: 'Slim global bar', hint: 'A thin bar; pair it with a sub-nav block' },
  pill: { label: 'Pill navigation', hint: 'Links in a rounded capsule, utility row above' },
  splitLogo: { label: 'Logo between the links', hint: 'Half the links each side of a centred logo' },
  stacked: { label: 'Logo over the links', hint: 'Logo on its own row, links centred below' },
  boxed: { label: 'Floating box', hint: 'The whole bar in a rounded box off the page edge' },
  sidebar: { label: 'Sidebar', hint: 'The full menu in a column down the left, from 1024px up' },
  rail: { label: 'Narrow rail', hint: 'A slim strip down the left with the menu button, from 1024px up' },
  menuButtonInline: { label: 'Menu button and links', hint: 'A round menu button, the logo, links and a button; the menu button opens the full-screen menu everywhere' },
  notch: { label: 'Notch', hint: 'Logo and links in a tab cut into the top of the first section — make that section a Panel' },
};

export const MEGA_VARIANT_LABELS: Record<MegaVariant, { label: string; hint: string }> = {
  compact: { label: 'Compact panel', hint: 'Opens under its link: link columns and preview cards' },
  sheet: { label: 'Full-width sheet', hint: 'First group in large type; the page blurs behind' },
  cards: { label: 'Links and image cards', hint: 'Links left, image cards with descriptions right' },
  fullscreen: { label: 'Full-screen, three levels', hint: 'Dark layer: sections, their links, a featured pane' },
};

export const MOBILE_MENU_LABELS: Record<MobileMenuVariant, { label: string; hint: string }> = {
  drilldown: { label: 'Full screen, drill-down', hint: 'Items with › open a second screen' },
  accordion: { label: 'Full screen, accordions', hint: 'Items expand in place' },
  drawer: { label: 'Side drawer', hint: 'Slides over a dimmed page' },
  push: { label: 'Push drawer', hint: 'Pushes the page aside' },
  fullscreen: { label: 'Full screen, large list', hint: 'Big type; + opens the sub-items in place' },
  fullscreenCentered: { label: 'Full screen, centred', hint: 'Centred capitals, vertically centred' },
  fullscreenCreative: { label: 'Full screen, with contact details', hint: 'Huge type beside email, address and social links' },
};

export const FOOTER_VARIANT_LABELS: Record<FooterVariant, { label: string; hint: string }> = {
  sitemap: { label: 'Sitemap columns', hint: 'Grouped link columns and a legal row' },
  brand: { label: 'Brand block and columns', hint: 'Name, address and socials beside the links' },
  centered: { label: 'Centred minimal', hint: 'Mark, one row of links, socials' },
  inset: { label: 'Inset card', hint: 'A rounded card inside the page margin' },
};
