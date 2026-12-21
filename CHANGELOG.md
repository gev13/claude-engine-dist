# Changelog

Every release of the engine, newest first. A site reads the machine-readable
version of this from `releases.json`; this file is for people.

Versions follow semver, read this way since 3.0: the patch digit (x.x.1)
for a fix or a very small change, the minor (x.1.x) for a medium or large
change, the major (1.x.x) for a large release of new features and
improvements.

---

## 3.46.0 — 2026-12-21

**Each row's language in the admin lists.**

On a site with more than one language, every translation is a row of its own,
so the home page in three languages was three rows that read the same. Now
(admin only; the public site is unchanged):

- **A Language column** in Pages, Posts, Projects, Roles, Categories and
  Projects → Categories & tags: each row's code in capitals (EN, RU, HY) as a
  badge like the template and status ones, with the language's name on hover.
- **The real address**: a page's path, a post's, a role's and a project
  category's or tag's address are shown as a visitor uses them, with the
  language's prefix (`/ru`, `/ru/about`), by the router's own rule.
- **A language filter** beside *All statuses* on Pages, Posts, Projects and
  Roles: *All languages*, then each of the site's languages in its order. It
  combines with the search and the other filters. The list routes take
  `?locale=` (`all` or nothing keeps every row; a code that is not one is
  refused).
- **Translations sit together**: rows that tie on a list's own sort (a page's
  order and path, say) follow the site's language order, so EN, RU and HY of
  `/` are next to each other. The main sort is unchanged.

A site with one language sees no column, badge or filter and the stored
addresses: its admin lists are as in 3.45.0 (compared in the browser).

---

## 3.45.0 — 2026-12-19

**The language menu as a pill that opens into a panel.**

New (nothing changes until it is chosen):

- **Appearance → Header → Language switcher → Look in the header bar**
  (`headerLook`): the header bar's own look, a menu or the codes in a row;
  empty, it follows *Look*. The open full-screen menu's and the footer's
  copies keep *Look* and all their own options.
- **How the menu is drawn → A pill that opens into a panel of the other
  codes** (`menuStyle: 'pill'`): the current language's code (its label and
  face from the row) and a thin chevron in a rounded box, which grows down
  over the page into a panel listing the other languages, centred, in the
  row's order. The header keeps its height; the panel keeps the pill's width,
  colour, corners and shadow, and fades in unless less motion is asked for.
- **The pill's fields** (`pill`): colour, padding, corners, shadow or none;
  the code's colour and line height; the space to the chevron; the chevron's
  width, height, line and colour; a chevron-sized space before the code to
  keep it centred (`chevronBalance`); the other codes' colour, line height and
  the space between them, the space above the first and under the last.
- Escape now puts the keyboard back on the language button, in either menu
  style.

---

## 3.44.0 — 2026-12-18

**List items drawn as tiles, or as ruled rows.**

New (nothing changes until it is chosen):

- **Pictures with text over them → Bullet points drawn as tiles**
  (`pointsLook: 'tiles'`, `pointsTile`): each bullet point a tile with no
  marker or indent — its colour (any CSS colour), padding (one or two
  lengths) and corners (leaf or cut, per corner and on phones; empty,
  square). The tiles of a row are equally tall, their words centred, in the
  cards' text type; *Space between bullet points* is the space between tiles.
- **Bullet columns → Filling the width** (`pointsColumnWidth: 'fit'`): the
  columns share the words' box, and a column whose longest point does not fit
  its share grows to it, wherever the points then fit side by side whole;
  elsewhere (a narrower card, a phone) equal columns, where a long point
  wraps.
- **Text → The bullet list in the rich text** (`listLook`, `listLookMobile`):
  the rich text's bullet list drawn as full-width tiles (`listTile`: colour,
  padding, corners, the space between them) or as rows with a line between
  them (`listRule`: padding, the line's colour and width), with a look of its
  own on phones (or the plain list). The list stays in the one translated
  rich-text field.
- **The items' type** (`listType`: face, size and phone size, weight, line
  height, letter spacing, colour), with either look or none, and **the space
  above the list** (`listSpace`).

---

## 3.43.0 — 2026-12-07

**Arrows above a sliding row.**

New (nothing changes until it is chosen):

- **Design → Swipe sideways → Arrows → Above the cards, on the right**
  (`swipeArrows: 'aboveRight'`): the ‹ › pair side by side over the row's
  top right corner, out of the page's flow — the row's height and the page
  around it are unchanged, and the buttons sit in the room the block above
  leaves.
- **Arrows in from the right end** (`swipeArrowInset`, and `…Tablet`,
  `…Mobile`): the pair's distance in from the row's right end; empty is 0.
- **Space under the arrows** (`swipeArrowLift`, and `…Tablet`, `…Mobile`):
  between the buttons and the row's top; empty is 10px.
- No arrows on phones, dimmed or hidden ends, the fill, the look and the box
  work as for the other placements; the keyboard order is unchanged.

## 3.42.1 — 2026-12-04

**Background sizes and places can be worked out.**

Changed (values written before are drawn exactly as before):

- **Design → Background → Image size / Image place, written** (and their
  phone fields), and an overlay card's **underlay size and place**: each of
  the one or two values may now be `calc()` (lengths joined by + and −),
  `min()`, `max()` or `clamp()` of lengths, besides `auto`, a side, a length
  or a percentage — for example `max(600px, calc(100% + 120px)) auto`, a
  picture never narrower than 600px that otherwise grows with its section.
  Every number but 0 needs a unit; each worked-out value is at most 40
  characters and nothing may nest deeper than a `calc()` inside the others.
  The field takes up to 90 characters.
- The same check runs again where the CSS is written (including a gradient
  laid under or over the picture), so a value that never passed it is left
  out of the page.

---

## 3.42.0 — 2026-12-04

**Gallery pictures that widen under the pointer.**

Added (off until set):

- **Gallery, even grid → Widen the picture pointed at:** `expand` (1.05–4),
  `expandDuration` (ms) and `expandEasing`, with the card grid's meaning and
  checks. From tablets up, with a pointer that hovers, the picture under the
  pointer (or focused with the keyboard) is that much wider than each of the
  others; phones and touch screens are unchanged. The pictures keep their
  height (the one set, or the shape's at rest) and stay filled, with their
  own zoom and focus; corners, the magnifier and the viewer follow.
  - On its own, the gallery lays the pictures shown in one row.
  - In a sliding row (*Swipe sideways*), the row keeps its length: the picture
    pointed at takes its share from the others, so the scroll position, the
    arrows and their hiding at the ends stay. Snapping pauses while a picture
    is wide, so a row scrolled to its end is not pulled back.
  - With the option unset, every page draws as before.

---

## 3.41.0 — 2026-12-04

**The live chat can walk a visitor through a short conversation.**

New, opt-in (Live chat → How it works → *A guided conversation*; the help
panel stays the default, so every existing site is unchanged):

- **The conversation.** The greeting, then the visitor's name and email
  (typed at the foot of the panel, the email checked), then *What would you
  like to know about?* with a button per topic. A topic lists its services;
  a service shows its text, a link to its page and its own questions, with
  *Request a quote*. *Something else*, *Not sure? Ask a question* and
  *Another question* lead to the right questions or straight to writing.
  *Back* steps back one choice; after sending, *Back to the topics* or
  *Start over*.
- **Topics**, a new list on the Live chat screen; each service gets a topic
  and each question a service, a topic or neither (*Shown with*).
- **The message goes through the chat's own form**, with the name and email
  already given, so bot protection, emails, the reply to the sender, hidden
  fields and webhooks work as before. The submission also carries
  `chatIntent` (quote, question, other), `chatTopic` and `chatService`, by
  name in the main language — in Form submissions, in the email and in the
  webhook's `data.hidden`. A form that requires more than a name, an email
  and a message ends the conversation on the form itself.
- **Nothing is sent until the visitor sends their message.** The
  conversation is kept for the browser tab, so following a service's link
  and opening the chat on that page carries on where it was.
- Every line can be changed on the screen and translated in Site
  translations, with the topics. See `docs/live-chat.md`.

---

## 3.40.1 — 2026-12-03

**The live chat's button moves up out of a cookie notice's way.**

Fixed:

- **A cookie notice along the bottom of the screen covered the live chat's
  button** (on phones, where the notice spans the width) until a visitor
  answered it. The button now sits just above a notice in its column and
  drops back once the notice is gone; a notice elsewhere, or a modal one,
  leaves it where it is. On phones an open chat panel sits over the notice,
  which is back when the panel closes. Sites without the live chat are
  unchanged.

---

## 3.40.0 — 2026-12-03

**A live chat widget: your services, answers to common questions and a message form, in a corner of the site.**

New:

- **Live chat** (Design → Live chat). A button in a corner of the site opens
  a small help panel with three parts: the services, each with a short text
  and a link; questions and answers, optionally in groups; and "Didn't find
  your answer? Send us a message", which opens a form inside the panel. No AI
  and nobody has to be online: it shows only what is written on the screen.
  - The form is an ordinary form block, so CAPTCHA, the email, the
    autoresponder, hidden fields and webhooks work as for any form. Messages
    arrive in Enquiries → Form submissions; a webhook filtered on the form's
    name sends them on (the request is described in `docs/live-chat.md`).
  - Pages, screens, corner, colours (the site's, an alternative scheme or its
    own), icon and every word are set on the screen; other languages are
    translated in Site translations → Live chat.
  - Groups of questions fold under their names, and from eight questions a
    search box finds an answer as you type. On phones the panel slides up
    from the bottom of the screen.
  - Keyboard and screen readers: focus moves to the panel's title on opening,
    Escape closes it and returns focus to the button. A link to `#chat` opens
    it; `#chat-message` opens it on the form.
  - The services and questions load when a visitor first points at or presses
    the button, so a page carries only the button and the form (about 6 KB).
- **Settings → Features → Live chat.** A site has the live chat only once an
  administrator switches it on here; until then the *Live chat* entry is left
  out of the menu and the site loads nothing for it. Then the widget itself
  is switched on on its own screen.

Unchanged: a site that does not switch it on draws exactly as before. The
widget's settings and translations travel with a content export.

---

## 3.39.1 — 2026-12-01

**An overlay card's narrowed words follow its alignment.**

Fixed:

- **A card grid's overlay card with a text width of its own** (`textWidth`,
  `textWidthMobile`) and its own alignment (`style.align`): centred, the text
  box now sits in the middle of the card (`margin-inline: auto`); set right,
  at its right edge. Before, only the words were centred, inside a box that
  stayed at the card's left edge. Applies on every screen, the phone width
  included, also when a card has only a phone width. Left or unset, and a
  card without a text width, draw as before; a card whose words are placed
  at a side (`textPlace`, `textPlaceTablet` or `textPlaceMobile` left or
  right) keeps its box there.

---

## 3.39.0 — 2026-12-01

**Whole words, post-card titles without the underline, and autofilled fields.**

Added (off until set):

- **Whole words:** `theme.wholeWords` (every language) or
  `localeTypography.<locale>.wholeWords` (one language; Appearance → Fonts).
  Headings, eyebrows and labels, card titles, buttons and the header, menu
  and footer links never break inside a word (no mid-word cut, no automatic
  hyphens). A word still wider than its box is not cut: the element is drawn
  smaller, just enough for that word, by a factor on top of the size it
  already has (so it multiplies with a language's heading scale), never
  below 0.6 and never larger. Measured once the page is drawn, again when
  its faces have loaded and whenever the window's width changes, and taken
  off again when the box grows. Only an element that overflows changes. On
  phones the footer's link columns (side by side) are never narrower than
  their longest word: the other columns give up room first, and the columns
  wrap only when even that does not fit.
- **Post cards:** `card.titleUnderline`. `false` leaves out the underline a
  post card's title takes under the pointer. Set on the blog's own cards
  (`theme.blog.card.titleUnderline`, Appearance → Blog), it is the default
  for every post list on the site: the blog index, related posts drawn as
  the archive's cards, and every post list block, the news cards included.
  A post list block's own `card.titleUnderline` wins over it, `true` keeping
  the underline where the blog leaves it out. Unset is underlined on hover,
  as before.
- **Team:** `columnsMobile` (1 or 2). 1 puts one person to a row on phones,
  each card the full width, with the phone gap kept, in every layout. Unset
  is two, as before.

Fixed:

- **Lightbox and video dialog on Windows:** with scrollbars that take room
  (Windows, or "always show scroll bars"), opening a gallery's lightbox or a
  video dialog changed the page's width: the lock took the page's scrollbar
  away and the body drew one of its own. A pinned row (scroll pin) then took
  the change for a keyboard move and scrolled the page to the pin's start,
  where it stayed after closing. The locked page now keeps its width (padded
  by the scrollbar's room, the body's overflow let go), the header's menu
  lock keeps it too, and a pinned row moves the page only for focus inside
  the row.
- **Forms:** a field the browser fills in (autofill) keeps its own
  background and text colour instead of the browser's, on every form the
  site draws: the form block, the contact form, the careers application,
  the newsletter block and footer sign-up, and the searches. A see-through
  field stays see-through. Text boxes and drop-downs too.

---

## 3.38.4 — 2026-11-27

**A button arrow that turns.** Off until set.

Added:

- **Buttons:** `buttons.arrowHover: 'turn'`. Under the pointer and on
  keyboard focus, a diagonal arrow (`arrow: 'diagonal'`) turns to point
  right, on every arrow button and the careers card's (whose arrow is drawn
  diagonal, so it turns with any arrow setting). A short turn, at once with
  less motion; the arrow's size and line (3.38.2) are kept. The turned
  arrow is drawn at the diagonal's size (1.3 times its drawing) unless
  `buttons.arrowTurnScale` (0.5–3) says otherwise.

---

## 3.38.3 — 2026-11-26

**A text block's heading placed as one group, and the language codes' gap
in the open menu.** Both are off until set.

Added:

- **Text block:** `headPlace` / `headPlaceMobile` (`start` or `center`).
  Centred, the eyebrow and title form one group in the middle, their words
  still at the group's start; the paragraphs keep their place.
- **Languages:** `chrome.languages.menuGap`, the space between the codes in
  the open menu, apart from the header's `gap`.

---

## 3.38.2 — 2026-11-26

**Dates in the page's language, card shadows outside their corners, the
button arrow's line in screen pixels, list markers and a picture's shadow.**

Fixed:

- **Dates in other languages:** post cards, a post's cover and meta line and
  a closed job's "deadline was" wrote the month in English on every
  language. A date is now written in its post's language (the page's for a
  job): the month in its own words, with that language's order and
  punctuation, in the format Settings names or the old one. English is
  written exactly as before; the all-number formats stay as chosen.
- **Card shadows and clipped corners:** a clip cuts a card's own shadow
  away. A leaf-cornered card with a shadow (careers cards, plain and project
  cards with a hover shadow, lifted floating cards) is now drawn by its
  radius alone, clipping its contents to the same curve, so the shadow
  shows. Cut careers cards take the shadow from their list
  (`filter: drop-shadow`) when it has no spread.

Added:

- **Buttons:** `buttons.arrowLine`, the arrow's line in screen pixels at any
  arrow size (a size alone thinned the line in proportion).
- **Icon lists:** the marker's size and colour (`markerSize`,
  `markerColor`); the words stay where they were.
- **Rich text:** the bullet's size and colour (`richText.listMarkerSize`,
  `listMarkerColor`); a disc with a size is drawn as an exact dot.
- **Image block:** `shadow`, up to four drop shadows that follow the
  picture's own outline, for a cut-out.

Every addition is off until set.

---

## 3.38.1 — 2026-11-26

**A face filled from another keeps its own Latin, the footer links' letter
spacing, fluid footer gaps, and a language code's own face on every page.**

Fixed:

- **A face's missing alphabets (`theme.fontFill`):** the copies from the
  other face were declared at that face's weights, which the browser took
  for ordinary text, and with no Latin in them Chromium drew every Latin
  letter in the next face of the stack. They now carry the face's own
  weights, with no italic copy for a face without an italic.
- **A language code's own face** (`chrome.languages.faces`) now wins over a
  language's one face (`localeFonts.<locale>.all`).

Added:

- **Footer:** the links' letter spacing; its gaps take `min()`, `max()`,
  `clamp()` and `calc()`.

---

## 3.38.0 — 2026-11-26

**Google Sans Flex at its own optical sizes, one face's missing alphabets
from another, zoomed section backgrounds, layers on a card's picture, post
covers framed, and `calc()` in sizes.** Every option is off until set.

Added:

- **Appearance → Typography → A face's missing alphabets:** a catalogue face
  takes the letters it does not have (Cyrillic, Greek, Armenian) from another
  face, wherever it is named — so a Latin-only face can be the site's face in
  every language.
- **Design → Background → Image zoom:** the section's picture covers it, then
  is zoomed about a point that also anchors it, on wide screens and phones; a
  gradient can lie under or over it.
- **Pictures with text over them:** a gradient over one card's picture (and
  on phones), a colour or picture under it, and the picture's fit per screen.
- **Post covers:** a post's own cover zoom and focus (its colours panel),
  used on its cards and its cover card; the blog post's cover zoom per screen
  (Appearance → Blog); post card sizes take `min()`, `max()` and `calc()`.
- **Gallery pictures and the image block** take zoom and focus.
- **Sizes take `calc()`** of plain lengths with `+` and `−`, also inside
  `min()`, `max()` and `clamp()`.
- The pinned counter set in from the row's end; bullet columns as wide as
  their words; the careers card button's own arrow size and line; the theme's
  card text size now reaches plain cards too.

Fixed:

- **Google Sans Flex** is carried with its optical-size axis, so text sets at
  each size's own drawing — about 2–3 % wider at text sizes, a little
  narrower at large headings, as the face is designed. Sites using it change.
- **A blog post's first heading** no longer takes the space set above
  headings (Appearance → Blog → space above a heading), counting rich text
  hidden on that screen as not there.

---

## 3.37.0 — 2026-11-26

**A design matched without custom CSS: pictures placed per screen, the
theme's paragraph sizes, Google Sans Flex, a header and footer to the pixel,
and a long list of smaller options.** Every option is off until set; the
fixes are listed apart.

Added:

- **Pictures placed per screen:** a media band's picture and a card's
  (pictures with text over them, image cards, tiles) take a zoom (100–300 %)
  about a focus point, and a fit, on wide screens, tablets and phones. A
  section background takes a written size and place (`1200px auto`,
  `-240px 20px`), on phones too, and a gradient laid under or over its
  picture, with written stops and a phone gradient of its own.
- **Text sizes:** Appearance → Typography → Text inside blocks gains the
  bands' and panels' paragraphs and the cards' words, each with a phone size.
- **Google Sans Flex** in the font catalogue (Latin; Google Fonts carries no
  Cyrillic or Armenian for it).
- **Header and menus:** the space after the links, exact edges (no empty
  track or edge), top and bottom padding per screen, the phone logo drawn,
  the close mark's size, thickness and colour; the language codes' colour,
  a face per language name, and the open menu's languages straight after
  the links.
- **Footer:** columns in thirds with the menus at the end, the gaps between
  menus (and on phones), the wordmark's crop on phones and a sideways nudge,
  the sign-up heading's gap and field shadow; a footer link's own colour and
  place on phones; a social network's own uploaded mark.
- **Type:** word spacing and line breaking per screen, `normal` line height,
  the eyebrow's space per screen, every type style's face from the whole
  catalogue (or the system's), buttons' arrow thickness, a section's button
  colours on phones.
- **Blocks:** a media band's inset, paragraph width and button gap on phones,
  and paragraphs split at blank lines; pictures with text over them get the
  part gap inside the words, a label gap, a head inset, a bullet indent and
  two-length bullet gaps; one card's own title size, spacing and width; a
  sliding row's exact card width and side arrows' inset; link rows' word
  width and rules between or below; a heading's subtitle gap on phones and a
  section's heading width per screen; a text block's title gap; the team's
  show-all gap and turned arrow; the gallery magnifier's offsets apart.
- **Contact, forms and fields:** the info panel list's icon tile, glyph,
  corners, label and value type, gaps and alignment; the form's title and
  send-button gaps; every field's placeholder colour and spacing, and a text
  box's corners, top padding and grip.
- **Careers advert:** the eyebrow gap, heading inset, detail icons and gaps,
  the cover picture placed and faded, dates side by side on phones, the
  application card's top and bleed, field order and shadow, drop zone sizes,
  the send button's arrow and gap, a spaced date suffix.
- **Blog post (cover beside the article):** the panel's margin as a whole box
  and on phones, the gap and the article's padding where they stack, the
  cover card's text gap, lead and meta type, dot and padding, the tint on
  phones; rich text shown on some screens only (`he-hide-<tier>` classes);
  two more date formats.
- **Post cards:** the gap between their words, the excerpt's lines and width,
  a tint from stops, the screens where words wait for the pointer, the
  picture's own box, heights in turn on phones.
- **Saved blocks in other languages:** a synced saved block is translated
  like a page (the translations API's `savedBlock` kind, and the block's
  editor); a page draws the version in its own language.

Fixed:

- Post and project lists on a translated page listed the main language's
  posts; translated posts now also count in their originals' categories.
- A phone fade over a band with a phone picture was wiped.
- A band's own eyebrow gap lost to the site-wide one.
- A card's own height lost to the grid's card height.
- A card's phone corner sizes were ignored.
- The card number did not take Card labels' type.
- Buttons stacked on phones in a centred band went to the left.
- The open menu's top bar shrank on short screens; an untitled footer column
  drew an empty heading; the cookie notice's button padding never applied;
  the mobile logo was never drawn.
- The cover-beside-article post: a three- or four-value panel margin was
  dropped, and the article's first block kept a 48px top margin.

---

## 3.36.0 — 2026-11-18

**A held column that rises into the middle, a floor under headings, and line
heights per screen size for type styles.** All off until set.

Added:

- **Rows → a held column → Reaching the middle → Rising from their place:**
  the column's blocks start at their written place, level with the column
  beside them, move up with the page until their middle is the visible
  part's, and are held there until the row ends. The column is as tall as
  its blocks; a small script measures it. Without the script, or for a
  column taller than the screen, it holds at the top as before.
- **Appearance → Layout → Space under a heading, at least:** on the screens
  ticked, every heading followed straight away by paragraph text — section
  headings, text blocks, every kind of card, steps, team members, post and
  job cards, rich text, page heads — has at least this much space before
  the text. Larger spaces stay; nothing gets smaller, and a site's own
  margins still count.
- **Type styles → Line height on tablets and on phones:** each falls back to
  the wider screen's when unset.

---

## 3.35.0 — 2026-11-18

**A column held in view while its row scrolls, and one face for every text
in a language.** Both off until set.

Added:

- **Rows → a column held in view:** on the screens chosen, a column stays
  put under room for a sticky header while the other columns scroll past,
  and leaves with the row. It can keep its blocks in the middle of the
  visible part. It does nothing where the columns stack. CSS only; a row
  that clips its overflow clips without stopping it.
- **Appearance → Fonts by language → Whole language:** one face for every
  text on that language's pages — headings, body, every block's own face,
  header, menus, buttons, forms, cards, footer and the cookie notice. Code
  keeps its own face; weights, sizes and spacing stay as set.

---

## 3.34.3 — 2026-11-16

**A typed headline never shows half an emoji.**

Fixed:

- **Heading → typed words:** an emoji in a typed word flashed as a broken
  character for one step while it was typed or deleted, because the words
  were counted and cut in UTF-16 units. They are now typed one visible
  character at a time, so emoji, flags, skin tones and joined emoji appear
  and disappear whole. The changing-words heading sizes its box by visible
  characters too.

---

## 3.34.2 — 2026-11-11

**Corners of their own size, each, and on phones.** Off until set.

Added:

- **Design → Corners** (cut, or rounded on chosen corners): a size for each
  corner over the size, a size on phones, and a size for each corner on
  phones, so nested panels can keep concentric curves. With any of these
  set, a rounded corner's radius is written as well as its clip, so a border
  follows the curve. A panel's own corners win over the theme's panel
  corners on every screen; a panel set aside on phones stays square there.

---

## 3.34.1 — 2026-11-11

**The footer's social icons bare on every screen, and a pinned section that
follows the sliding row shown on the screen.**

Added:

- **Footer:** the social icons in a ring (as before) or bare, on every
  width; their box and glyph sizes still apply. Until now the middle
  column dropped the ring from desktops up only.

Fixed:

- **Pin to the scroll:** a section holding one sliding row for desktops and
  another for phones now drives the one shown on the current screen, and
  switches when the screen changes, instead of the first in the section even
  when it was hidden.

---

## 3.34.0 — 2026-11-11

**A section pinned to the scroll, a tuned card lift, cards that widen, and
the footer's spacing on phones.** Every one is off until set.

Added:

- **Design → Pin to the scroll:** on the screens chosen, a section holds at
  the top while scrolling down moves its first sliding row from the first
  card to the last, then the page goes on. Room for a sticky header, an
  optional counter (01 / 07) and progress line, each with its own look. The
  ordinary sliding row before the script runs, on other screens and for
  visitors who ask for less motion.
- **Card grid, hover Lift:** how far the card rises, the shadow it gains,
  how far its picture zooms, the lengths and the easing; for pointers that
  hover only.
- **Card grid, pictures with text over them:** one row where the card
  pointed at, focused or tapped widens while the others narrow, by a factor
  of your choosing; optionally its words appear as it widens. Phones keep the
  stacked cards.
- **Footer:** the sign-up's width (and on phones), the space between links
  and between language names on phones.

Changed:

- **Footer:** a space between parts on phones, when set, is now the only
  space between them there; the head's and the middle column's own padding
  and the menus' margin under them come off.

---

## 3.33.1 — 2026-11-11

**The last details of a design: the blog index, the full-screen menu, the
footer, the job advert and link rows.** Every one is off until set.

Added:

- **Blog:** the category bar can be left off the blog's index.
- **Full-screen menu:** the links' face, and capitals or as written.
- **Footer:** the links' size, padding (and on phones), the space between
  parts on phones, the social icons' glyph, box and gap, the sign-up
  sentence's type, the space above a language row, the language row under
  everything else on phones, and a wordmark that rides up over what is above
  it.
- **Careers:** the details in an order of their own, the send button its own
  width on phones, and the drop zone's edge, fill, words, corners and label.
- **Icon lists:** the link rows' link colour.

Changed:

- A language row under the footer's link columns now sits in the same
  columns as the links, rather than in a row of its own across the footer.

---

## 3.33.0 — 2026-11-11

**A design that needed custom CSS can now be built from the admin.** Layout
per screen, cards, sliders, the gallery viewer, the blog, careers, the
cookie notice, the footer, the team block, media bands, forms and lists all
gained opt-in options. Every one is off until set; an untouched site is
drawn as before.

Added — layout (Design tab, row and column editors):

- **Exact widths for a row** on each screen, written as fractions and
  lengths (`592fr 584fr`, `230px 1fr`), over the twelfths.
- **A column's own alignment** per screen, and its blocks spread from the
  top to the foot.
- **A background of its own on phones**, or none.
- **Text alignment and colour on tablets and phones**; a heading's alignment
  on phones, its subtitle's width and the space above it; a paragraph width
  on the Text block.
- **A narrower section need not be centred**; a width on phones.
- **A panel can stop being one on phones**, or take its own inset.
- The eyebrow can lose its rule, line up as asked, and have its own space
  under it.

Added — blocks:

- **Card grid, pictures with text over them:** the words' inset, each card's
  height, words' width, phone picture and anchor, bullet lists in one or two
  columns, and exact widths for each row.
- **Sliders:** no arrows on phones while wider screens keep them.
- **Gallery:** a picture height of its own, and on phones; a magnifier on
  touch screens only; the viewer's blur, picture
  width and height, corners, arrows beside the picture or under it on
  phones, and the close button over the next arrow.
- **Post list:** the pointer itself becomes a round arrow, generated from a
  colour and a size; each word's type; height and padding on phones.
- **Team portraits:** padding, the photo's fit and anchor, card shape per
  screen, a name colour per member, a number shown on phones of its own and
  the "show all" button's look.
- **Media band:** a second-line indent, a centred text group with an end
  inset, text at the top on phones, a picture anchor and a colour fade on
  phones.
- **Forms:** the space between questions; the send button its own width on
  phones. **Fields:** frosted, with a shadow.
- **Icon lists:** ruled rows with a shared link at the right.

Added — site-wide:

- **Careers** (Appearance → Careers): the listing as a section, the cards in
  full, the Explore button in the site's look, a new centred advert layout,
  and the panel, dates, details, cover and application card per screen. The
  eyebrow's words are in Site translations.
- **Blog** (Appearance → Blog → Details): the category bar and its chips;
  the cover-aside post's columns, height, tint stops, title, section panel
  and article spacing.
- **Cookie notice:** corners one by one, distance from the left, centred on
  phones, line height, the buttons' shape and words, and no wrapping.
- **Footer:** the sign-up's field and button apart, social icon colour, the
  language switcher under the link columns.
- **Phone menu:** link colour, the bar's colour while open, no mark on the
  current link, the language row's size.
- **A heading scale per language** (Appearance → Typography), on phones too,
  for languages with longer words.
- The site-wide entrance can include the footer.

Fixed:

- The post list's *All writing* link switch was ignored by the list,
  featured and carousel layouts.
- A centred Buttons block went to the left on phones when its buttons kept
  their own width.
- Long words no longer run past a narrow screen in headings, card titles and
  figures.
- The site-wide entrance now reaches the sections inside posts, job adverts
  and projects, which entered as one piece.
- An eyebrow's alignment set in the Design tab now moves it.

---

## 3.32.0 — 2026-11-10

**The platform's name leaves your pages unless you want it there, and
security.txt.**

Changed:

- **The platform credit tags are off by default.** `<meta name="generator">`
  and `<meta name="creator">` no longer appear in every page's source; turn
  them back on with **Settings → SEO → Name the platform in each page's
  source**. A security review asked for this: the tags named the platform
  for anybody looking for an exploit, and a person's name sat on a client's
  production pages with no way to remove it. Neither tag affects search.
  Settings still shows the platform, its creator and the version.

Added:

- **`/.well-known/security.txt`** (RFC 9116), from a new **Settings →
  security.txt** panel: a contact, an expiry date, preferred languages, an
  encryption key and a disclosure policy, with `Canonical` filled in from the
  site's address. The panel previews the file. Nothing is served until there
  is a contact and an expiry date, and it stops being served once that date
  has passed — a stale file advertises a channel nobody is watching.

---

## 3.31.1 — 2026-11-09

**A webhook can change text on its way out.**

Added:

- **Replace in every value** (Enquiries → Webhooks, custom body): rows of
  text to swap inside what a visitor sent before it leaves, in order. A
  receiver that refuses `&` can be sent "Design and Build" while the form
  still reads "Design & Build" on the site — replace ` & ` with ` and `.
  The template's own words are never changed, and the preview shows the
  result.

---

## 3.31.0 — 2026-11-09

**Webhooks speak the receiver's language, and the contact form sends
again.** A webhook saved before this release sends exactly what it did.

Added:

- **Request headers on a webhook** (Enquiries → Webhooks): up to five
  name/value pairs sent with every delivery — a CRM's `X-API-Key` or
  `Authorization`. Values are kept encrypted and never shown again; a stored
  one reads *a value is stored — type a new one to replace it*. The engine's
  own headers (`X-Engine-*`, `Host`, `Content-Type`, `Content-Length`) and
  line breaks are refused.
- **A custom body**: instead of the engine's envelope, a flat object of the
  receiver's own field names, each filled from a template such as
  `{{message}} — {{company}}`, so one field can combine several. The screen
  lists each event's fields and previews the body; a form's answers are
  `{{answers.<field id>}}`.
- **The receiver's reason in the delivery log.** When a receiver refuses a
  delivery, the start of its answer is kept and shown beside the status
  code, so a rejected field is diagnosable from the panel.

Fixed:

- **The contact form block sends.** Since 2.16 pressing Send threw in the
  browser and nothing arrived; enquiries sent straight to the endpoint were
  unaffected.

Security:

- **Dependencies updated for published advisories**, within their existing
  ranges: Next.js 15.5.29 (cache poisoning of static and ISR pages, among
  others), zod 4.6.7, TinyMCE 8.10.1, Nodemailer 10.4.0 and sanitize-html
  2.18.1. Rebuild after updating.

Includes a database migration: one column on the webhook delivery log. Take
the backup the Updates screen offers.

---

## 3.30.3 — 2026-10-13

**The language switcher follows the page you are on.** Nothing changes on
a site with one language.

Fixed:

- **The language switcher goes to the same page in the other language**
  after moving around the site. It read the page's languages once, so after
  following a link inside the site it kept the first page's and sent readers
  to the home page. Its links are now paths on the site, not full addresses.
- **The blog index and the research archive in another language say which
  language they are in.** Their canonical address was the main language's,
  which tells search engines the page is a copy; they also listed no other
  languages, so the switcher sent readers to the home page from them.
- **The careers listing names its own language** in its list of languages, as
  search engines require.

---

## 3.30.2 — 2026-10-13

**The careers listing keeps its roles after a build.**

Fixed:

- **A page at /careers no longer hides the roles.** A site with a page at
  /careers (for the listing's heading) had that address built twice, to the
  same file — once as the page alone, once as the listing — and whichever
  finished last was served. A build could show the heading with no roles
  under it, in every language. The careers routes now own their addresses.

---

## 3.30.1 — 2026-10-13

**Links stay in the visitor's language.** Nothing changes on a site with
one language, or on the main language's pages.

Fixed:

- **On a page in another language, the links the engine writes keep its
  prefix**: the logo, post and job cards, back links, breadcrumbs, buttons
  and menu links go to `/ru/…` from a Russian page, not to the main
  language's page. A link already written with a language (`/ru/…`, the
  language switcher's) is left as it is.
- **A page with no translation goes to the main language's page** (a
  temporary redirect) instead of "page not found", so a site translated in
  part has no dead links. Redirects set in the admin still come first.

---

## 3.30.0 — 2026-10-13

**The type, colours and places a brand site's last details asked for.**
Every option is off, or draws what it drew before, until it is set.

Added:

- **Appearance → Careers → Type**: a role's title in the listing and the
  advert's section headings each take a face (the text's or the headings'),
  a size and a size on phones, a weight, a line height, a letter spacing and
  a colour. **Space under the form's heading** keeps "Apply for this role"
  off the first field.
- **Appearance → Typography → Rich text**: the headings in posts and
  rich-text fields can take a face, size, weight, line height, spacing and
  colour of their own, apart from the theme's h2 and h3.
- **Appearance → Header & menus → The links** at the right of the classic
  header, beside the buttons and the language switcher.
- **Cookies**: the filled button's own fill, text and edge colours, and
  under the pointer.
- **Stats band, figures**: the numbers' weight and colour.
- **Card grid, pictures with text over them**: where each card's words sit
  on tablets and on phones, apart from wider screens.
- **Media band → Text on phones**: at the bottom centred, or in the middle
  centred, instead of bottom left.

---

## 3.29.0 — 2026-10-12

**Rounded corners on two sides, languages in a row, a careers section to
design with, and the cards, sliders and forms a brand site asks for.** Every
option is off, or draws what it drew before, until it is set.

Fixed:

- **The application form's send button is filled** in the main button's
  colours. It used a class no stylesheet defines, so it was drawn without a
  background.
- **Every word on the careers pages and in the application form can be
  translated** (Site translations → careers). They were written in English
  in the components, so a Russian or Armenian page showed English.

Added:

- **Appearance → Shape → Rounded on chosen corners only**, for cards,
  buttons, fields, chips, pictures, panels, a section's own corners and a
  card's own: the ticked corners rounded (top right and bottom left unless
  chosen), the others square.
- **Header & menus → Language switcher**: the codes in a row (РУ ՀՅ EN) with
  labels and an order of their own, the current one underlined or coloured;
  in the open menu under the links; in the footer, always or on phones only.
- **Navigation → Underline the current page's link**, in the header and in
  the open menu.
- **Footer**: an email sign-up in the head column (words in Site
  translations), the social links as a column of their own, a huge wordmark
  along the bottom edge (the logo, a picture or the site name) cropped by the
  page's end, the bottom row left out, and on phones the menus first and side
  by side.
- **Media band**: the text in a frosted or solid panel; the heading on the
  left, the text and buttons on the right.
- **Design → Swipe sideways → At every width**, so a grid is a sliding row
  on desktops too; the arrows can hide at their ends and take the main
  button's colours.
- **Gallery**: a round magnifier over the picture under the pointer, and the
  pictures in the cards' corners.
- **Post cards over their cover**: only the picture until the pointer is on
  the card, the overlay in a colour, a round arrow, a height of their own —
  in the post list and on the blog's Overlay index.
- **Blog → Cover card beside the article**: the title, excerpt, date and
  reading time over the cover in a card on the left, tinted from the bottom.
- **Card grid, pictures with text over them**: each card's width (twelfths)
  and rows, where its words sit and where its picture is held; the shade
  gone or in a colour, dark words, running numbers, a height of their own.
  **Picture rows** alternate sides and can drop the card behind them.
- **Figures** as cards with the label above the number, staggered, from the
  left.
- **Team → Name above, portrait at the foot**, a colour per card, and the
  first so many members with a button that shows the rest.
- **Info panel → One row each**, with an icon in a tile and a link
  (tel:, mailto:).
- **Form**: a file question as a drop zone, a wrong answer marked at its
  own question, buttons under the thanks (`#again` shows the form again).
- **Appearance → Careers**: the roles as cards (location and working time
  above the title, an Explore button), the advert with its cover beside a
  panel, icons beside the details, the posted date and deadline in full
  ("May 25, 2026 (12 days left)"), the form's words inside its fields, the
  CV as a drop zone, two buttons after applying, and a saved block after
  every advert.
- **Fonts**: Alice and Google Sans in the self-hosted catalogue.

---

## 3.28.1 — 2026-10-07

**Fixes to 3.28's options, and a security update.** Nothing changes on a
site that has not set these options, except a pill cookie notice with
buttons on phones (below).

Fixed:

- **Spacing options are the whole space.** An archive's *Space above the
  title*, *Row to first cards* and *Under the cards*, a post's *Space under
  the cover*, and a project's *Hero to categories*, archive *Space above the
  title* and *Archive title to cards* used to add to the section's own
  padding; each now replaces it. **A value set to make up for that is now
  too small or too large — check it again.** The archive row has its own
  space too (*The row's own space*).
- **Full-screen menu, sub-items beside the list**: in a column menu the list
  keeps the column's width and its vertical place, and the sub-items open to
  the right of the column. A full-width menu stays centred up and down.
- **Blog card titles take a negative letter spacing** (it refused the theme).
- **A pill cookie notice with buttons on phones** gives its words the whole
  line and puts the buttons under them (the words were squeezed to a few
  letters per line).
- **Security: sharp 0.35.5.** sharp's bundled SVG renderer (librsvg) had a
  high-severity flaw (CVE-2026-96889, GHSA-wq5f-xc86-pv6w).

Added:

- **Up next → Which post**: the older one only (none on the oldest post).
- **Cookie notice → The policy link**: after the sentence, in its line.
- **Projects → Page template → Tags column starts at** (twelfths).

---

## 3.28.0 — 2026-10-06

**The final round: the header, menus, footer, motion, buttons, sliders, the
blog, projects, forms and the cookie notice.** Every option is off, or draws
what it drew before, until it is set.

Fixed:

- **Card dates follow Settings → Date format** on the blog's archives, the
  post list and related posts (they were always "24 Sept 2026").
- **The post list's cards show the reading time** when asked.
- **The Text block's top space** can go when it has no heading above it
  (Appearance → Layout).
- **The FAQ** can open with no question open.
- **A menu item with a submenu can be a link** to its own page that opens
  the submenu on hover and focus.
- **The phone menu sits above the cookie notice.**
- **The projects block's link** takes its arrow, padding and a size.
- **A card grid's "Learn more"** can be a link of its own, as wide as its
  words.
- **Redirect rules answer with their own status** (301) — *Redirects answer
  before pages* in Settings — in one hop, also for an address ending in a
  slash; **addresses with a file extension** (`/index.php`,
  `/post-sitemap.xml`) reach the rules; **addresses in capitals** can 301
  to lowercase.
- **Imported posts keep their modified date** (WordPress imports).
- **A region for the language** (`en-US`): `<html lang>` and `og:locale`.
- **The home page's canonical keeps its slash** when permalinks end in one.
- **Project card pictures** carry the project's title as their alt text.
- **The main language's own words** ("Read more" → "Read More") are edited
  in Site translations, and travel in a content transfer.

Added:

- **Header and menus**: the desktop dropdown's alignment, glass, corners,
  padding, item size and hover, and a fade in and out; the other top links
  dim; a two-bar menu icon; side padding per tier; the header button's size,
  padding, type and hover; no glass on phones; link colour on project pages;
  link hover per area (header, menu, footer, footer contacts, cards). The
  full-screen menu: sub-items in a column beside the list, a hover that
  slides, a fade in and out, the list's place and the contact text. The
  drawer: the current page's colour, an open item's tint, sub-item size and
  indent, the backdrop.
- **Footer**: filled icons, contact link type, equal columns, link rhythm,
  title spacing, the current page's link, separator and divider colours, the
  reveal from a width up, a bottom-row type role.
- **Motion**: entrance distance, length, easing, start point and replay; a
  slow fade; a block's parts entering one by one; the loading screen's own
  picture and colour, between every two pages, the header fading with the
  page; the pointer's arrow, disc blur, lightbox pictures and follow speed;
  the rails' line place, colours and direction, and their inset; a parallax
  band's own size and speed.
- **Buttons**: the arrow's drawing, size, gap and a slide on hover; "Text"
  buttons' hover; a true large size; a section's own button colours; buttons
  keeping their width on phones.
- **Sliders, cards and grids**: carousel arrow boxes, fill, colour, gap and
  disabled faintness; no lift on linked slides; desktop slides per view at
  1024px; a rolling counter; a block reaching into the gutter; swipe width
  per tier from 20% and bare swipe arrows; tablet columns on card grids and
  reviews; projects that load as you scroll, the title gap, the reveal size,
  a card body panel; the logo wall's row gap; review padding, photo and type;
  an image at its own size or a cap of its own; a Text block's paragraph gap.
- **Blog** (Appearance → Blog → Details): the "contained" archive card and
  its type, gap and tablet columns; the archive's title, label, breadcrumbs
  (without the blog on categories), a select-like category menu naming the
  current category, a "Filters" button on phones, the pager; a post's width,
  title, category line, contents (shown once it sticks, the FAQ questions
  too), solid share icons on a panel, tablets keeping the sidebar, phone
  placement, links, tables, list markers, related posts; **blocks inside the
  article** (`[[block:2]]` in a paragraph of its own); heading spacing on
  phones; the post list drawn as the archive's cards, without "All writing".
- **Projects**: the hero zooming on scroll, a round back button, a tags
  column, title sizes per tier, head spacing; archive head spacing; compare
  corners and handle; a video player that loads with the page; the gallery's
  masonry in turn, its own gap, one batch at a time, and the viewer's look.
- **Form card**: into the gutter, fields past its padding, edge to edge on
  phones, the outline send button's edge. **Cookie notice**: text size and
  weight, the place, padding and phone insets.

Checked with a computed-style diff against 3.27.0 of 40 engine demo,
library and template pages and of a live site's copy (15 addresses), at
1440/1024/375: no change. The admin walk and the menus on that copy, and
the smoke suite, pass.

---

## 3.27.0 — 2026-10-06

**Pictures, slides, forms and the footer.** Every option is off, or draws
what it drew before, until it is set.

Fixed:

- **Image blocks carry the picture's width and height** from the library, so
  a lazy picture keeps its space before it loads and the page no longer
  jumps (layout shift, anchors landing short).
- **A block's body colour no longer reaches a slider's counter, dots, arrows
  or pause button.**

Added:

- **Sliders in columns** start at the column's edge (with *Blocks inside a
  row's columns without their own space*).
- **Card slides**: padding per side, the title-to-text gap, the picture's
  width (centred with centred words) and no box behind it.
- **Form**: labels for screen readers only, and an outline send button.
  **Form fields** (Appearance): height, corners, side padding, text box
  height.
- **Footer**: no tagline; the social and contact links in the head column;
  two menus stacked in one column; footer link and social-name type roles;
  on phones, open lists and a centred bottom row.
- **Menus**: the colour of a column menu's dim; space above the phone list.

Checked with a computed-style diff against 3.26.0 of 54 engine demo,
library and template pages (1440/375) and of a live site's copy (15
addresses, 1440/1024/375): no change.

---

## 3.26.0 — 2026-10-06

**Rich text, text sliders and the details.** Every option is off, or draws
what it drew before, until it is set.

Fixed:

- **An import could leave a picture missing.** A file whose bytes matched one
  already on the site was skipped and its address rewritten only in the same
  import; pages arriving in a later batch still named the skipped address.
  It is now kept at its own address when the archive carries it.
- **The menu's close button** with *Close button where the menu button is*
  sat off the menu button in a full-screen menu, by the menu's side padding.

Added:

- **Rich text** (Appearance → Typography): the Body role's size, headings at
  the theme's exact size, paragraph and heading spacing, disc or no bullets,
  list indent and item spacing. Plain Text paragraphs can run the full width.
- **Card sliders**: slides without a picture box, the slide's colour, padding
  and spacing, bare chevrons, and autoplay that stops by itself without a
  pause button when it does not loop.
- **Project cards**: the title's size, weight and spacing, the category's
  size, the space under the picture, column and row gaps.
- **Card grid**: the space after the picture, apart from the other parts.
- **Design → Typography → Card links** per block.
- **Menus**: link line height and spacing, the column's side padding, social
  links beside the contact details; the phone menu's spacing and colour.
- **Header**: a menu link lit on its own page only.

Checked with a computed-style diff of a live site's copy (15 addresses) at
1440, 1024 and 375px against 3.25.0 **and against 3.22.0**, and of 54
engine-demo, library and template pages against 3.25.0: no change. (The
page diffs reported for 3.23.0–3.25.0 had run on one address because of a
shell quoting mistake; the 3.22.0 comparison covers those releases.)

---

## 3.25.0 — 2026-09-30

**Menus and sliders, the details.** Every option is off, or draws what it
drew before, until it is set.

Fixed: a project card's “View project” line sat below its card, over the
next row's space; it now sits inside the card, right under the title.

Added:

- **Full-screen menu as a column**: how dark the page beside it is, and a
  column with no colour of its own (the links on the dimmed page).
- **Contact row**: the heading or the details stand out; bare social icons.
- **Menu on phones**: no logo, no lines between links, a plain + for
  sub-items, and its own list — **Menus → Phone menu**.
- **Card sliders**: no “Learn more” line under linked slides; bare arrows
  ← → at a size of their own.

Checked with a computed-style diff against 3.24.0 of 28 pages and the 26
block library and template pages at 1440 and 375px, and of a copy of a live
site's 14 pages at 1440, 1024 and 375px: no change.

---

## 3.24.0 — 2026-09-30

**Pictures, cards and menus, closer: linked pictures, project cards, a menu
column and a menu for phones.** Every option is off, or draws what it drew
before, until it is set.

- **Image → Link**: the whole picture links, with an optional slow zoom.
- **Project cards** (the block and the archives): picture shape and corners,
  zoom amount, plain categories, and a hover that slides the category line
  away and a “View project” line in, with a short line after it.
- **Pointer over a linked picture**: the word, or a translucent disc with an
  arrow, with its size and colour.
- **Card grid**: space between a card's parts per screen size, a title that
  stays as it is under the pointer, and the theme's “Read more” arrow for the
  card link.
- **Full-screen menu**: a column beside the dimmed page, links centred up and
  down, the + beside the words, the header hidden while it is open, its own
  social style and networks, words before the phone number.
- **Menu on phones**: its own style (a left drawer, say), width, link size
  and weight, list, and the header button as the last link.
- **Cookie notice**: a cookie before the text, a plain ✕, the policy link's
  weight.
- **Links, pointed at**: an underline, or a line sweeping out and back in.
- **Card titles**: at most two or three lines, with an ellipsis.
- **Card sliders**: the arrows under the slides beside the indicator, the
  picture shape and corners, centred words, no box behind a slide.
- A card slide's “Learn more” is a Site translation now.

Checked with a computed-style diff against 3.23.0 of 28 pages and the 26
block library and template pages at 1440 and 375px, and of a copy of a live
site's 14 pages at 1440, 1024 and 375px: no change.

---

## 3.23.0 — 2026-09-30

**The main pages, closer: the blog index with a page, headers, pagers and
the details.** Every option is off, or draws what it drew before, until it
is set.

Fixed:

- **A page at the blog's address kept page 1 empty.** Page 1 now shows the
  page's blocks and then the built-in list, as later pages already did.
- **A column's Design settings reached every column with the same id** in
  other rows. Hiding one hid them all. The rules now name their row.
- **Cards on the blog's pages printed “Read more” twice** when it was ticked.
- **Lines between sections off** now reaches project and post sections.
- **Post list → How many** reads *Posts on each page* when the list pages on
  the server, which is what it always meant there.

Added:

- **Blog**: card excerpt off; the category as a chip under the title; posts
  per category page; a category's label as eyebrow, subtitle or none, and
  the categories menu on category pages; the index's search title and
  description when no page stands there; a post layout *Cover, then the
  title in the article*, and a cover height (and on phones); page numbers
  as rounded squares with their own colours and face.
- **Projects**: hero height (and on phones), a narrow title and intro
  column, categories as plain text.
- **Gallery**: pictures per row on tablets and phones (one allowed), and
  the pictures' corners.
- **Layout**: blocks in a row's columns without their band's space (off by
  default); the space under an eyebrow.
- **Header**: the header button's edge width; the menu button's circle and
  icon colours. **Footer**: a bar, slash or dot between the legal links.
  **Rails**: which networks they show.
- **Cookie notice**: a slim-line look, a centred bottom position, its own
  width, colours and corners, and a ✕ instead of the buttons in notice mode.

Checked with a computed-style diff of 28 pages at 1440 and 375px against
3.22.0 (no change), and of a copy of a live site's 14 pages at 1440, 1024
and 375px (no change).

---

## 3.22.0 — 2026-09-30

**A finished design, closer: labels, widths, swipe and the details.** Every
option is off, or draws what it drew before, until it is set.

- **Labels** (Appearance → Typography): the small text around the content —
  chips, dates, meta rows, card eyebrows, captions, form labels, the footer's
  bottom row, rails — has a role of its own (face, size per screen, weight,
  case, spacing, colour), with **Footer column titles** and **Card links**
  on top. Section eyebrows follow it until their own role is set.
- **Container width per screen** (desktop, tablet, phones).
- **Headings keep typed line breaks**; **Heading → Size → Theme**.
- **Card grid**: icons at a height of their own (illustrations, GIFs);
  image cards in each file's own shape, whole, with a height cap.
- **Swipe on small screens works on every grid** — card grids of every
  layout, logos, reviews, projects, post lists, gallery, team, stats,
  pricing — with a card width and optional arrows.
- **Logo wall**: size per screen, own colours, opacity, hover, per-row counts.
- **FAQ**: heading above, full-width list, box corners, no open tint.
- **Carousel counter**: 1 — 3, a thin line or “of”, the text's face.
- **Media band** height of its own; **hero** title highlight; **review**
  photo size; **masonry row by row** (reviews, gallery), adding below
  without moving anything.
- **A second alternate palette** for pages, posts, projects and sections;
  a section in an alternate palette now takes its headings, links and
  buttons with it.
- **Header**: line under the bar off, glass saturation, the page under the
  bar, the header button outlined or in its own colours.
- **Full-screen menu**: link size, weight and spacing; plain + or chevron;
  its own colour; header button and service lists off; contact details as a
  bottom-left row. Its words are Site translations.
- **Footer**: separators between short social labels, and a contact list of
  icon and name. **Rails**: face, case, size, separator, position, one line
  up the edge; *From a width of* now works.
- **Page changes**: the first page can arrive the same way; leave fading up;
  the reveal footer no longer shows through.
- **Video**: pause buttons off site-wide or per section; an ambient film
  without controls shows no button; films load only near the screen; a
  second format on slides, gallery tiles and section films; ambient films
  edge to edge with no space; a Choose button for the video field.
- **Posts**: the eyebrow as a chip or plain; the meta row and excerpt off;
  a reading time of the post's own; share buttons in a column beside the
  article; the chosen network order kept; related posts as the archive's
  cards; the corner card on phones and closed per post; the cover card's
  overlap. Pictures in a post's text get their width and height (and a
  srcset with responsive images on).
- **Blog pages**: search off, one toolbar row, “Browse” off, cover cards;
  the Categories menu closes on an outside click and on Escape.
- **Project pages**: the page colour reaches every section, and the page
  template has a default colour for all projects.
- **Duplicate** keeps a page's or post's colours, keeps slug and path in
  step, gives the home page's copy a unique address, and refuses trashed
  items.
- **Addresses**: the home canonical ends in / under *always*; `/page/1` and
  `/page/02` are 301s; `/page/0` is not found; the research page and empty
  or noindex categories leave the sitemap; a Blog page without a paged list
  still has page 2.
- **Imports**: an unknown post layout or term taxonomy is refused, a missing
  saved block is taken out with a note, a merge replaces a post's links,
  files skipped as duplicates no longer take a same-named file with them,
  and imported SVGs, films and pictures get what an upload gives them.
- **Fixes**: `/api/projects` takes up to 100 (Load more with a larger limit
  got a 400); the cursor's lag is timed, not per frame; `/preview` and
  `/install` have a content security policy; JSON-LD pasted as an `@graph`
  document or with several types is kept; the nginx `/media` block is in the
  distribution's INSTALL.md.

---

## 3.21.0 — 2026-09-29

**www to the bare domain.** Settings → *Redirect www to the bare domain*:
every request to www.yoursite.com — pages, pictures, files, sitemaps —
answers with a permanent redirect to the same address without www. Only the
site's own domain is redirected, always to the site's own address; it does
nothing when the site's address is itself the www form. Off until switched
on, and set per server (not exported). Saving Settings now also refreshes
the routing cache at once.

---

## 3.20.1 — 2026-09-29

**The whole status bar takes the pinned menu's colour on iPhone.** The strip
that 3.19.4 kept above a pinned notch header was only as wide as the tab, so
the signal and battery side still showed the page. It now spans the screen;
it still ends at the top of the tab, so the notch's shape beside it is
unchanged.

---

## 3.20.0 — 2026-09-29

**Structured data you manage.** A new **Structured data** screen for the
whole site: the organization's type, topics, areas served, other profiles,
contact points and registration numbers; service defaults (category,
audience, areas, currency) and an offer catalogue listing every service;
switches for site navigation and speakable hints; the default article type;
and a preview of any published page's structured data with a copy button for
validators that cannot fetch the site. A **Schema panel** in every page,
post and project editor: page type (About, Contact, Collection…), the
page's Service with price and audience, the services list, the article type
and byline, breadcrumbs and FAQ switches, and the page's own JSON-LD (moved
out of SEO → Advanced). Pages now state their language, share picture and
main entity; the page the service pages sit under lists them; the site
navigation names each link. Untouched sites emit what they did, apart from
those three additions and the navigation's clearer shape.

---

## 3.19.4 — 2026-09-29

**Fix: nothing shows above a pinned notch header on iPhone.** Safari on
iPhone shows the page scrolling past under its status bar and never draws a
pinned element there, so 3.19.2 and 3.19.3 could not cover it. A strip of
the tab's colour, at the tab's width, now travels with the scroll just above
the tab — under the status bar, and over any gap above the tab. Nothing is
added beside the tab.

---

## 3.19.3 — 2026-09-29

**Fix: a pinned notch header keeps its shape.** 3.19.2 put the pinned tab on
a full-width band, which squared off the notch design. The tab now keeps
its own width and curves while the page scrolls; only the space above it
(a phone's status bar, the gap it starts at) is filled with its colour.

---

## 3.19.2 — 2026-09-29

**Fix: a pinned notch header no longer shows the page around it.** Once the
page has scrolled, a notch header set to stay on top stands on a solid band
in its own colour — across the full width and up under a phone's status
bar, where Safari on iPhone showed the content through.

---

## 3.19.1 — 2026-09-29

**Fix: a setting that looks like a number kept its value.** A value saved
as text that is also valid JSON — a founding year such as "2026", a postcode
such as "75008", the word "true" — was read back as a number or a boolean
and then thrown away as invalid, so it never reached the page. JSON from the
database is now decoded once.

---

## 3.19.0 — 2026-09-29

**Sitemaps.** Two switches in Settings, both off until turned on. *Readable
sitemap in browsers* gives the sitemaps an XSL stylesheet: opened in a
browser, the index is a table of sitemaps and each sitemap a table of its
addresses, picture counts and last changes, in the theme's primary colour,
with its words under Site translations. Search engines read the same XML.
*List pictures in the sitemap* adds an image sitemap entry for every picture
on each page, post and project, found in its blocks, body and cover. Both
travel with a content export. Chrome is removing XSLT (version 158), after
which Chrome shows the plain XML; Firefox and Safari keep the table.

---

## 3.18.0 — 2026-09-29

**Search engines.** Settings gain the organization's details for structured
data (legal name, other name, founding year, phone, address, and a raster
logo search engines accept), the Google, Bing and Yandex verification codes,
and the site's X account. The WebSite search box is offered only while the
blog is on; the manifest and home-screen icon use the site's favicon and
page colour. A content export now carries the title format, the default
share picture, the search-console codes and the missing-page settings —
never "discourage search engines". Fixed: "Use exactly this title" on a page
never saved.

---

## 3.17.2 — 2026-09-29

**A notch header that stays on top on wider screens too.** Beside the phone
option from 3.17.1, a notch header's tab can stay at the top of desktop and
tablet screens while the page scrolls. Off until chosen.

---

## 3.17.1 — 2026-09-28

**Fixes and two small options.** Twenty-eight bundled variable fonts
(Manrope, JetBrains Mono, Open Sans, Lora, Nunito and others — 147 faces)
were declared as a 400 and a 700 on the same file, so medium and semibold text drew as regular; each is now declared once
across its own weight range, which also leaves 4 MB fewer font files. The
"Read more" links take a weight of their own, and a notch header can stay at
the top of a phone's screen while the page scrolls.

---

## 3.17.0 — 2026-09-28

**The phone menu, and a few finishing touches.** The open phone menu can
mirror the header — its close button where the menu button was, the logo
where the header has it — and can show its service links in its own type.
The page under an open menu now stays still on iPhones. On phones, the space
under the first section can differ from the rest. A card's button can take a
colour of its own. Fixes: button labels are centred between the edge and
the arrow's divider, and a contained FAQ with cut corners keeps its border
along the cuts.

---

## 3.16.0 — 2026-09-28

**Parts that enter on their own, hero pictures that keep their shape, and
card buttons.** With a site-wide entrance chosen, each part of a section —
heading, text, card, list item, picture, buttons — can enter on its own as
it scrolls into view. An edge-to-edge hero picture can keep its shape, its
width following the hero's height, so short laptop screens no longer slide
it under the text. Cards take a button of their own under the text. The
phone space between a section's parts also reaches a list's title. All off
until chosen.

---

## 3.15.1 — 2026-09-28

**Fixes.** The phone space between sections now also replaces the padding
of the classic blocks (it sat on their inner column, so those gaps were
larger than set); a two-column block's heading adds no margin of its own
to the phone space between parts; a see-through button with cut corners no
longer shows a faint cross (its fill is now one shape); and the sitemap
index lists the blog, careers and projects only when they have something
in them — the careers sitemap is empty with no open role.

---

## 3.15.0 — 2026-09-28

**Phones.** Appearance → Layout gains the phone side padding, the space
between sections and the space between a section's parts. Heroes, picture
rows and media bands take a picture of their own for phones, with the box
shape it fills; a section can lay its buttons out for phones (as wide as
their labels, or full width); ruled figures can keep a cross on phones.
Two fixes: picture rows showed no pictures on iPhones, and see-through
buttons with cut corners were drawn filled with their edge colour. All new
options are empty until set.

---

## 3.14.0 — 2026-09-28

**One button's own padding, per screen.** Any button in a block — hero, call
to action, band, the Buttons block, a form's send button — can have its own
top-and-bottom and side padding, for all screens, tablets and phones, over
the site's. Empty until set.

---

## 3.13.2 — 2026-09-28

**Fix: a block hidden with the older "this size and smaller" setting can be
shown again.** Its visibility boxes showed ticked, but unticking one saved
nothing — the editor cleared the old setting and wrote the new one as two
changes from the same starting point, so the old setting came back and kept
the block hidden.

---

## 3.13.1 — 2026-09-28

**Line height with the size, and a form card's padding on phones.** A
section's typography roles take a line height and letter spacing on tablets
and phones, so a fixed line height no longer stays desktop-tall under a
smaller phone size; a form card takes its own padding on phones. Both empty
until set.

---

## 3.13.0 — 2026-09-28

**Per-device values across the admin.** Buttons' padding and text size per
device (laptop, tablet, phone); the site gap and block text size on smaller
screens; stats figure sizes, row and card-grid gaps, row least height, band
padding, item padding and the footer logo per device; the alternate theme
colours; background repeat, parallax, line height and capitals in a
section's design; and section typography now reaches FAQ questions, the
classic hero's kicker and stat labels. All empty until set, so existing
sites look the same.

---

## 3.12.0 — 2026-09-27

**Pictures that stand clear, document cards, and card labels of their own.**
An edge-to-edge hero picture can stand clear of the panel's top and bottom;
a section can be no wider than a set width, centred, which with a background
and corners makes a document card; and a section can style its cards' labels
and "/01" numbers apart from its eyebrow. All off until chosen.

---

## 3.11.0 — 2026-09-27

**A media band's text box, and the footer's bottom line.** A media band can
set the space around its text, how far in it starts, its paragraph's width
and the gaps above the paragraph and the buttons. The footer can leave out
the contact email and write the copyright as typed rather than in capitals.
The smoke suite now recognises a blog that is switched off. All off until
chosen.

---

## 3.10.0 — 2026-09-26

**Two-column sections that line up with their heading.** Prose in two
columns and the FAQ can start their second column level with the heading
rather than the eyebrow above it; the FAQ can set its heading column's
width and, contained, stop its lines short of the edges; a section's card-
title typography now reaches its questions. All off until chosen.

---

## 3.9.0 — 2026-09-26

**Split heroes that sit as designed, and button arrows in their own colour.**
A split hero run to the edges under a notch header can centre its text in
the whole panel, set its paragraphs' width apart from its heading, and show
its kicker as plain small text; each button style can give its arrow a
colour of its own. All off until chosen.

---

## 3.8.0 — 2026-09-26

**What a close comparison with a finished design asked for.** Headings can
fill their lines instead of balancing them, and a section can set how wide
its heading runs; the introduction under a heading has its own gap and
width. Buttons can draw a solid line before their arrow and set their
label's weight. A section's typography reaches its cards' labels, numbers
and text. Picture rows take a picture-column width, image cards a picture
shape, card grids a line between cards, figures a size, and a media band's
dark text its own colour with the main arrow in the fade's colour. Fixed: a
section's body size no longer reaches its eyebrow, and a form's send button
takes the arrow compartment. All else off until chosen.

---

## 3.7.0 — 2026-09-26

**A blog that can be switched off, a drop-down of several choices, and more
design details.** Appearance → Blog can switch the blog off: its index,
categories, posts, search and feeds answer "not found" and its sitemap is
empty until it is switched back on — nothing is deleted. Forms gain *Drop-
down, several choices*. Image cards can set their text further in than their
picture and colour the words after a title; the buttons' arrow can point up
and right; "Read more" can be words alone. All off until chosen.

---

## 3.6.0 — 2026-09-26

**Details a finished design asks for.** A section can colour and size its
eyebrow and its card titles on their own; card grids, picture rows and the
category list can number "/01"; an icon list can show every entry as a card
behind a slash in the list's own colour; a split hero can put its picture
above the text on phones, reaching up behind a notch header's tab; and the
logo can follow the menu button on phones. All off until chosen.

---

## 3.5.0 — 2026-09-26

**Every section can enter as it scrolls into view, and glitch text runs on a
timer.** Appearance → Spacing and motion → *Every section enters with* gives
each top-level section of every page an entrance (fade, fade and rise, zoom,
slide, blur), sections added later included; a section can still choose its
own, or *None*. Glitch text gains *In bursts, every few seconds* with its own
interval and burst length, and *How the colours show*: the torn copies can
be painted in the chosen colours, where before a change of colour only
tinted a thin edge that a large heading hardly showed. All off until chosen.

---

## 3.4.3 — 2026-09-26

**The page builder opens every page.** Since 2.15 the builder's check for a
synced block used twice read every block's `columns` as a row's list of
columns; on a page whose card grid or post list set a number of columns,
it stopped with "Application error" ("number 3 is not iterable"). It now
looks inside rows only.

---

## 3.4.2 — 2026-09-26

**A content import reaches the server whole.** The admin API no longer
passes through the site's middleware, which added nothing there. Behind
nginx, Next's copy of a request body for the middleware could hand an
import an upload without its file ("Choose an export file first" although
one was chosen). Admin API routes check the session themselves, as before.

---

## 3.4.1 — 2026-09-26

**An upload is recognised by what it is, not by which class carried it.**
Content imports, WordPress imports, media, form attachments and CVs accept
any uploaded file that reads like a file, instead of refusing one that a
different copy of the server's fetch machinery produced as if nothing had
been attached. When an import still arrives without its file, the message
says what did arrive (field names and size, never contents), and the same
line is written to the server log.

---

## 3.4.0 — 2026-09-26

**A form can look like the design it came from.** Four options, all off
until chosen: leave "(optional)" off the questions that need no answer, put
an arrow on the send button, size the choice chips to their text, and set
the space inside the form card. A card form now follows the site's card
corners, as the contained FAQ does, so on a site with cut cards the form
card is cut too.

---

## 3.3.3 — 2026-09-26

**The edge-to-edge hero keeps its proportions.** Its picture can be shown
whole, at the section's full height against the edge, instead of filling
its box; the hero can hold a least height; and the text beside it stops at
a reading measure, so a heading keeps its lines on a wide screen.

---

## 3.3.2 — 2026-09-26

**The edge-to-edge hero picture takes the width you give it.** A split
hero run to the section's edges can set how much of the width its picture
takes (72% as before when empty), and the text beside it widens to match,
never narrower than half the row.

---

## 3.3.1 — 2026-09-26

**Two fixes.** A card set to rounded corners now stays rounded when the
site's cards are cut — a short card's text was clipped by the cut. And the
contents column beside an article no longer takes the page's side padding a
second time, which left it narrow, and very narrow on a wide-margined site.
The search row under the blog's category bar shows its label once.

---

## 3.3.0 — 2026-09-26

**Finishing touches from a full site build.** A section's own heading and
text sizes can be set for tablets and phones. The contained FAQ follows cut
card corners. A panel's content can line up with the rest of the page, for a
full-width site of panels. The blog's category bar can appear on every
category and research page, with that page's chip lit and the search on its
own row. And an edge-to-edge split hero now fills the space beside the notch
header. Nothing changes until chosen.

---

## 3.2.0 — 2026-09-26

**Form fields and post cards, as a design draws them.** Appearance →
Colours gains the fill, edge and text of every form field (and of the
choice chips until one is chosen). A Form block can run the full width of
its section. A Post list in the Cards layout can show each post's cover
above its title, at a shape you choose. Nothing changes until chosen.

---

## 3.1.0 — 2026-09-26

**Five options for building a site of panels.** The footer can carry the
uploaded logo instead of the built-in mark, and can be drawn as a panel. A
split hero can run its picture to the section's edges, behind the text's
side. Buttons in the hero, the call to action, the media band, split media
and quotes can each have an arrow or not. And from Appearance → Layout, the
thin line under each section can be switched off, and section headings can
be allowed to run wider before they wrap. Nothing changes until chosen.

---

## 3.0.1 — 2026-09-26

**An update no longer reports a failed reload that worked.** pm2 stops the
old process together with everything it started — including the update's
own `pm2 reload` command — so a successful update could end with “Command
failed: pm2 reload …” while the site was already running the new version.
The reload is now read from the version the restarted site reports, and a
record left by an earlier update is settled the same way. The release list
is also held to the limits every site checks, so an over-long description
can no longer hide updates (“The release feed is not in the expected
shape”).

---

## 3.0.0 — 2026-09-25

**A new major version.** 3.0 gathers everything since 2.12 — permalinks and
redirects (2.13), projects (2.14), saved blocks and duplicates (2.15), tags,
consent, CAPTCHA and form routing (2.16), video and SVG (2.17), blog and SEO
parity (2.18), headers, menus and motion (2.19), checked and merging imports
with a WordPress importer (2.20), cut corners, panels and the notch header
(2.21) and the 2.22 sections — and adds:

**Glitch text.** A block's Design tab → Effects → *Glitch on the heading*:
*noise*, *psycho* or *split*, on the first heading or every heading, all the
time or only on hover, in colours of your choosing. It runs only while on
screen, is read once by screen readers, and stays still for anybody who
asked for less motion. Off until chosen.

**Platform credits.** Every page names the platform and its creator in two
meta tags (`generator`, `creator`) that are not ranking signals and change
nothing a search engine reads about the site; Settings shows the same, with
the version, read-only.

**One name.** The last traces of the project the engine grew out of are
gone from the code and the documentation. Admin sign-ins are signed under
the engine's own name now, so everybody signed in is asked to sign in once
more after updating.

No database changes in this release. A site updating from 2.12 or earlier
runs the migrations of 2.13–2.19 on the way, and needs Node 22.12 or later.

---

## 2.22.1 — 2026-09-25

**Nothing fixed that should be editable.** Every “Read more” on cards,
posts, related posts, search results and picture rows now comes from Site
translations (`block.readMore`, `blog.readMore`) instead of fixed English.
The media band's fade starts from the site's accent colour instead of a
fixed one, and the space the notch header leaves above the first section
follows the header's own height setting. Sample names in the shipped tests
are neutral.

---

## 2.22.0 — 2026-09-25

**Picture rows.** A Card grid layout for a list of services: a large
picture, a running number, the title, text and a *Read more* link. The
Card grid can also hold its cards in **rows of mixed widths** — two, then
three — and number them.

**Stats** can glow in the accent colour and stand apart with thin lines.
**Check lists** can put their marker on a tinted circle, use hairline rules
and sit in a card. **Forms** take a short line beside the send button.

**Category index** — a new block listing the blog's categories (or the
projects') as numbered cards, each linking to its archive.

**Blog** — the search box can sit at the end of the category bar, and the
newest post can open the blog as a large card. **“Read more” links** can
carry their arrow on a small circle, everywhere. Every hero layout now shows
its kicker line.

---

## 2.21.0 — 2026-09-25

**Cut corners.** Cards, buttons, form fields, chips and pictures can have
their corners cut on the diagonal instead of rounded — the length and which
corners, per kind of element, under Appearance → Shape. A section's corners
and a single card's are set in its own style. Buttons keep their glow and
border along the cut; chips and fields keep a line along it.

**Panels.** Tick *Panel* in a section's Design tab and it sits on the page
as an inset panel in the panel colour and corners, set once in Appearance.
A section with rounded corners can clip the pictures inside it.

**The notch header.** A new layout: the logo and links in a tab cut into the
top of the first panel, with curved inner corners. Header links gain their
own font, size, weight, case, spacing and colours.

**Buttons** gain a font of their own, a glow, and an arrow in a compartment
of its own. **Section labels** can open with a dot instead of a line, or
nothing. The **media band** can fade a colour in from one side, with dark
text and buttons for a light colour.

**Fonts.** Chakra Petch joins the catalogue. A section's own typography can
use any catalogue face — choosing one there failed to save before.

---

## 2.20.0 — 2026-09-25

**Imports are checked.** Every row of a content archive now passes the
checks the editor's own save applies — blocks no page could draw, HTML,
slugs and paths, redirects, settings, and every reference — before anything
is written. The screen lists each refused row with its reason; stop, or
import the rest without them. Reading times are recounted, the search index
rebuilt when Meilisearch is on, and the caches cleared. The report — created,
updated, skipped, refused — downloads as a CSV.

**Merge.** An import can now add and update instead of replacing: a row
updates the one here with the same id, or the same address in the same
language; nothing is deleted; a media file already here (same bytes) is not
copied again. Content can arrive in batches, and new projects later. The
archive format is documented, with a JSON Schema for every table, for tools
that write archives (`docs/transfer-format.md`).

**Import from WordPress** (Administration). Read an export file or a live
site's REST API, map each content type and taxonomy — posts, pages, a
portfolio type into Projects — and check what that would do before doing
it. Page builders' shortcodes become clean HTML, accordions become an FAQ
block, Yoast titles and descriptions become the SEO fields, featured images
and the files the content uses are downloaded and pointed at, and every
address that changes gets a 301. Running it again updates what the first
run made.

**Appearance → Motion.** The pointer, page changes, the reveal footer and
the side rails in one place, with a new *Reduce motion for everyone*.

---

## 2.19.0 — 2026-09-25

**The header.** A new layout — a round menu button, the logo, links and a
button, the menu button opening the full-screen menu at every width. Any
header can now be solid, see-through or frosted glass; hide going down and
come back going up, or shrink; have its own height per screen size; and
centre the logo on phones.

**The full-screen menu** can list a separate Overlay menu (Menus), whose
links carry pictures shown beside the list under the pointer; its links can
be huge, arrive one after another, and let the page show through. The
creative menu's contact column takes a heading and a phone number. Focus
stays inside the open menu.

**Site-wide motion**, each off until chosen (Appearance → Site-wide): the
site's own pointer (dot, ring, both, or an inverting disc, with a word over
pictures); page transitions (fade, rise, slide or a curtain); a logo
preloader on the first page of a visit; and side rails with scroll-to-top
progress and the social links. **The footer** can wait underneath the page
and be revealed, and take its own background.

**One page's colours.** A page, post or project can have its own
background and use the site's alternate palette; a section can use the
alternate palette from its Design tab.

**Blocks.** Hide a block on any screen size on its own, not only "this size
and smaller". Put a column first (or second…) per screen size. Cards in post
lists, the blog's archives and projects can lift, grow, cast a shadow or
tilt in 3D with a glare, and zoom their picture. Reviews take a role and a
company, a logo on a coloured circle, no stars, and their own card
background, corners and quote mark — the Quotes slider too. Galleries hold
200 pictures and can show a few with *Load more* or load as the visitor
scrolls; the viewer swipes; several pictures can be added from the library
at once.

**Also fixed.** The blurred video play button had lost its blur in Chrome.

Includes a database migration: a colours column on pages and posts. Take the
backup the Updates screen offers.

---

## 2.18.0 — 2026-09-25

**Around each post.** Appearance → Blog now offers, each off until chosen:
share buttons above or below the article or as a bar down the left side
(Pinterest is new); a contents list that follows the reader in a side column
and marks the section being read, or sits above the article; previous and
next posts, as two links or an *Up next* card in the corner; *Keep reading*
from the same category or any shared one, two to six, as a grid or a
carousel, with its own heading; an author box with the picture, bio and links
each author sets in their Profile; a *Back to the blog* link; your own line
above the title (`{category} · {minutes} min read`); and a new opening —
the cover at its own shape, then a title card.

**The blog's archives.** Categories as chips or one *Categories* menu; the
All and Research chips optional (Research now shows only when there is
research); breadcrumbs; what each card shows — date, category, reading time,
*Read more* — and its picture shape, on archives and in the Post list block;
a category heading with its picture; and blocks above and below every
category's posts (Posts → Category pages).

**RSS.** `/feed` for the blog and `…/category/<name>/feed` for each
category, the addresses WordPress used. Blog pages announce their feed.
Permalinks → Feeds changes or switches them off.

**SEO fixes.** The Open Graph picture chosen in a page's SEO panel is finally
used — else its hero or cover, else a new default in Settings — with its real
size. Structured data typed into the SEO panel is now added to the page.
Pages, posts and projects marked `noindex` leave the sitemap. Titles can drop
the site name, change the separator, or — per page — be used exactly as
written. The Organization lists the site's social profiles and its logo.

**The 404 page** can be any page (Settings → Pages); it keeps the 404 status
and stays out of search. The built-in one's words are in Site translations,
and its "All services" button appears only where there is a services page.

**Social links** gain Behance, Dribbble, Vimeo, Pinterest, Telegram,
WhatsApp, Discord, Threads, Reddit, Twitch, Medium, email and phone, and can
show as names or short labels ("Fb. / Ig. / Lk.") in the header menu and the
footer.

**Services follow their pages.** Links and structured data use each service
page's real address, not `/services/<slug>`; the Services index block's
"Core" and "Specialist" labels can be renamed or hidden.

**Also fixed.** One unreadable value on the Settings screen no longer resets
every setting to the defaults.

Includes a database migration: author details on accounts and a picture on
categories. Take the backup the Updates screen offers.

---

## 2.17.0 — 2026-09-25

**Video that plays on iPhones.** The site now answers the partial requests
iOS Safari makes before it plays an MP4 — before, a hero or band video could
sit there as a still. It also tells browsers when a file has not changed, so
they stop downloading it again.

**Moving pictures.** The video block has a new way to play: *as a moving
picture* — an uploaded film, muted and looped, with no player, like an
animated image. It plays only while it is on screen, never by itself for
somebody who asked for less motion (they get the poster and a play button),
and its box takes the film's own shape from the start, so nothing jumps as
it loads. Add a WebM beside the MP4 and browsers pick the lighter one.
Gallery pictures can be films too, and open in the viewer with controls.
Background videos everywhere — heroes, bands, slides — now pause when they
scroll out of view.

**A film behind any section.** Design → Background → Video, on any block or
row: a film under the overlay colour and the content, with a lighter file or
just the poster for phones. Visitors with data saver on get the poster.

**SVG uploads.** Logos, icons, the header logo and the favicon can be SVG.
Each upload is rebuilt with only its drawing — no scripts, no links out —
and served so nothing in it can run. Security → SVG uploads decides who may
upload one (administrators and managers to begin with).

**Picture sizes.** Media → Picture sizes → *Responsive images* makes smaller
copies of every picture (up to six widths, WebP and optionally AVIF), and
every image on the site then offers them, so a phone downloads a
phone-sized picture. It runs in the background for the pictures you already
have, with progress on the screen. Off until switched on.

Uploading a video now records its size and length, shown in Media.

INSTALL.md has an optional nginx setup for serving media directly.

Includes a database migration: two new columns on media. Take the backup the
Updates screen offers.

---

## 2.16.0 — 2026-09-25

**Integrations.** Settings → Integrations switches on tracking and marketing
tags by their id: Google Tag Manager, Google Analytics 4, Google Ads, Meta
Pixel, LinkedIn Insight, Yandex Metrica, Microsoft Clarity, Hotjar and TikTok
Pixel. The engine writes each vendor's loader — nothing is pasted — checks
every id, and puts each tag in a consent category. Google Consent Mode v2 is
one tick. Custom snippets, for anything else, stay hidden until an
administrator allows them. A GA4 id from *Custom code* moves here; that
screen is now *Custom CSS*.

**A content policy built from what is on.** The public site's
Content-Security-Policy now lists exactly the hosts the switched-on tags,
snippets and CAPTCHA need, and nothing else — so a site without analytics
no longer allows Google Analytics' hosts, as every site did before. The
Security screen names every third party the public site talks to.

**Cookie consent.** The cookie notice can now ask: *Accept all* and *Reject
all*, equally prominent, and *Preferences* with a switch per category. Tags
wait for their category. Change the categories, or press *Ask everyone
again*, and visitors are asked afresh; withdrawing consent removes those
tags' cookies. It can ask only where the law requires it (from your CDN's
country header), and keep an anonymous daily count of the answers. The
notice mode stays the default.

**Bot protection.** Security → Bot protection adds Cloudflare Turnstile,
reCAPTCHA v2 or v3, or hCaptcha to form blocks, the contact form, newsletter
sign-ups and job applications — each on or off, and per form block. The
secret key is kept encrypted, test keys are one click, the widget loads only
when a form comes into view, and you choose what happens when the provider
is down.

**Forms that do something when they are sent.** A form block can:

- email up to ten addresses of its own, with a subject built from the
  answers, Reply-To set to the visitor, and — if you choose — every answer in
  the email as a table, files as links into the admin;
- send the visitor an automatic reply;
- open a thank-you page, and send the conversion to your tags
  (`generate_lead`, a Google Ads conversion, a Yandex goal, a LinkedIn
  conversion) — the contact form can too;
- carry hidden fields — a fixed value, the campaign the visitor arrived with
  (`utm_*`, `gclid`, `fbclid`), the referrer, the landing page — stored with
  the answers and exported as columns;
- show a question only when an earlier answer calls for it.

**Webhooks.** Enquiries → Webhooks hands each submission to a CRM, Zapier or
Make as signed JSON, with retries, a delivery log and Resend. Administrators
only; addresses on private networks are refused.

**Also fixed.** The cookie notice in the *centre* position left a tall empty
gap under its text, and on a phone its buttons could wrap out of sight.

Nothing changes until it is switched on: a form sends the same count-only
email it always did, and a site with no tags loads nothing new.

Includes a database migration: two new tables and a column on form
submissions. Take the backup the Updates screen offers.

---

## 2.15.0 — 2026-09-25

**Saved blocks.** Design a block once and use it anywhere. Every block's new
**⋯** menu has *Save as a saved block…* — a whole row, columns and all, too.
A **synced** block is the same on every page that uses it: edit it once and
every page changes. A **template** pastes an independent copy each time.
Both appear under *Add block → My blocks*, with search and folders.

A synced block sits in a page as a locked card with *Edit the original* and
*Detach*, which turns that one place into its own copy while the others stay
synced. Its Design tab there sets only its outer spacing and where it shows.
Design → **My blocks** lists them with how many places use each, and edits
one in a full builder with its last 30 revisions. One still in use cannot
simply be deleted — *Detach everywhere, then delete* gives every page its own
copy first. A saved block cannot contain itself, nests at most three deep,
follows the page's language, and a form or an FAQ inside one works — the
form accepts submissions and the FAQ becomes structured data — as if it were
on the page.

**Duplicate.** Pages, posts, projects, saved blocks and popups can be
duplicated — from their lists and their editors. The copy is a draft that
renders exactly like the original, with new ids for every block, forms
renamed "(copy)" so their submissions are filed apart, the same categories
and tags, no canonical address, and you as its author. It opens straight
away; the original is not touched.

**Copy and paste between pages.** *Copy block* or *Copy row* from the ⋯ menu,
then *Paste above*, *Paste below* or the *Paste* button in any other builder —
a page, a post, a project, a popup or a saved block. Pasted blocks are checked
and get new ids.

**Also fixed.** Duplicating a row in the builder gave the copy's columns and
the blocks inside them the same ids as the original's, so styling one
restyled both. Every copy — duplicate, paste, template — now gets new ids
all the way down.

Includes a database migration: two new tables and a new revision type. Take
the backup the Updates screen offers.

---

## 2.14.0 — 2026-09-25

**Projects.** A portfolio, as content: each project is a page of its own,
built from blocks, filed under categories and tags, with a cover for cards, a
picture it swaps to on hover, and a full-width header picture or video. It has
drafts, scheduled publishing, a preview link, revisions and a trash, like a
post. Content → Projects; an author writes them and an editor publishes them.

Every project page shares one layout, set once under Projects → Page template:
a full-width hero, the title beside the hero, or the title alone; category
chips and the client, year and live link, each optional; then the project's
own blocks; then **More projects** from the same category (topped up with the
newest when there are too few), as a grid or a carousel; then any blocks you
want after every project — usually a call to action. A project can leave
"More projects" off, or give its page a background colour of its own.

Categories and tags each have an archive page, paged on the server, with the
description you write for them. Projects have their own sitemap, `CreativeWork`
structured data, a section in `llms.txt`, and can appear in the site's search.
They travel with Export & import and with backups.

**Lists that fill themselves.** A Projects block can now take its cards *from
Projects* instead of a typed list: some categories or tags, featured only,
leave out the project whose page this is, in your order, newest first or
shuffled — so the home page's highlights, a listing page and a service page's
related work update themselves when a project is published. Past the first
few: a **Load more** button, or real pages (`/work/page/2/`). Each card shows
its categories as links, and the filter buttons are the real categories.

A typed list is unchanged, and can now hold 200 and show a few at a time.

**Addresses.** Settings → Permalinks gains the three project addresses —
`/projects/<slug>` and its category and tag archives by default, or
`/portfolio`, `/portfolio-category` and `/portfolio-tag` for a site moving
from a WordPress portfolio theme — and the 301s from old addresses cover
projects too.

**Also fixed.**

- `npm run release:merge` refused every merge into a site that had changed a
  file of its own, reporting the site's copies as lost when they had
  survived. It compared the files from the wrong directory.
- The posts list in the admin shows each post's real address, not `/blog/…`.
- Backups have a test that fails when a new table is neither backed up nor
  deliberately left out.

Includes a database migration: three new tables and a new revision type. Take
the backup the Updates screen offers.

---

## 2.13.0 — 2026-09-25

**The blog's addresses are a setting.** Settings → Permalinks decides where a
post lives — under the blog (`/blog/<slug>`, what every site has today), under
its category (`/<category>/<slug>`) or at the top level (`/<slug>`) — where
category archives live (`/blog/category` by default, `/category` if you
prefer), where the blog index is, and the word in `/page/2`. A site moving
from WordPress keeps every address it had.

Every link the engine writes follows it: cards, lists, the search box,
breadcrumbs, the sitemap, `llms.txt`, canonicals and structured data. A post
reached through the wrong category is sent to its own address. Changing the
permalinks on a live site offers to write a 301 from every old address to its
new one, in the same save; the screen shows how many addresses move before
you commit.

**Trailing slashes.** *Never* (today) or *Always*: every address the site
writes ends in `/`, and the other spelling answers with a 301. It is a
setting, not a rebuild.

**Archives page on the server.** The blog, each category and research have
real pages — `/blog/page/2/` — rendered on the server, so every post is
reachable without a script and by a search engine. Each page has its own
canonical and a `rel="prev"`/`rel="next"` pair; `/page/1` redirects to the
archive itself, and a page past the last is a 404. Appearance → Blog → Archive
pages sets how many per page, whether the links are numbers, previous/next or
a "Load more" button (a real link underneath, so it works without a script),
and an optional "Showing 1–12 of 110 results". Left alone, the blog still
shows 24 and a category 48 — past that they now page instead of stopping.

A Post list block can do the same on any page ("Real pages" under *Show*), so
a `/news` page built from blocks gets `/news/page/2` too.

**Posts can show their blocks.** A post's Blocks tab was saved and never shown
on the live post — only in the preview. Now each post chooses: the article
only (as before), its blocks only, the article then its blocks, or the blocks
then the article. The preview uses the same component as the live post, so
what you check is what goes live. An FAQ block in a post adds FAQPage to its
structured data beside the Article, and a form block inside a post accepts
submissions. The post builder leaves out heroes unless the blocks come first.

A post's article can now carry an inline video from the media library and a
YouTube or Vimeo player, and every h2 and h3 gets a stable id when it is
saved, so a table of contents can link to it.

**Redirects: prefixes, patterns, queries, and CSV.** A rule can match a path
exactly (as before), a path and everything under it (`/portfolio-tag/*`,
optionally keeping the rest of the path), a regular expression (administrators
only; patterns that could hang the server are refused), or a query
(`/?s=*` → `/blog?q=$1`). Import a CSV — the engine's own `from,to,status,note`
or Yoast's export — see exactly what it will create, update, skip or refuse,
then import it in one go; export the lot the same way. Chains are saved as one
hop (A→B, B→C becomes A→C) and a loop is refused with the loop named.

A redirect still never hides a live page. Rules now also apply to missing
category and post addresses, which they used to skip.

**Also fixed.**

- The current page is marked in the header menu on every page. It was only
  ever marked on the blog, because the server and the browser disagreed about
  the address.
- An import (Export & import) now clears the page cache when it finishes.
- A saved change to a page now clears the cached copy under its language
  prefix too.
- A search of the blog is `noindex`, as search result pages should be.

**Under the hood.** The middleware runs on Node instead of the Edge runtime,
so it can read settings; if you run the engine behind something that only
supports Edge middleware, say so before updating.

Includes a database migration: two columns on redirects, one on posts. Take
the backup the Updates screen offers.

---

## 2.12.0 — 2026-09-18

**A converging diagram can have more than two sources.** Add a fourth or a
fifth label and you get a fourth or fifth box, with its own curve into the
destination. The last label is always what everything meets at; everything
before it is a source.

Until now the diagram was two boxes and two curves drawn at fixed positions, so
a third name was something you could type and save and never see. It works out
its own layout now: the sources spread evenly, stay centred on the
destination, and the drawing grows rather than letting the boxes collide.

Three labels still draws exactly the diagram you have today, to the pixel.

**And you can change how it looks.** Under *How the diagram is drawn*: the
colour of the lines, the background grid, the source outlines and their text,
the destination's fill and its text; the two text sizes; how thick the lines
are; and rounded corners. Empty means the colour it is drawn with now, so a
diagram you do not touch is unchanged.

Space around the diagram stays where all spacing is — the block's Design tab.

No database changes.

---

## 2.11.2 — 2026-09-18

**The other place that diagram comes from.** A hero can draw the converging
diagram beside its heading, from its *own* labels — a separate setting from
the figure block that draws the same picture. 2.11.1 fixed the figure block's
empty label list and left the hero's exactly as it was, so if your diagram
comes from a hero you were typing into a box that was never driving it, and
the page quite correctly did not change.

Both now show the words that are on the page, ready to be typed over.

**A fourth label on a converging diagram no longer offers itself.** That
diagram draws three — two sources and what they meet at — so a fourth box was
somewhere to type that could never appear. The layer stack still takes five.

No database changes.

---

## 2.11.1 — 2026-09-18

**The words in a diagram can be edited.** The figure block draws “SOURCE A”,
“SOURCE B” and “OUTCOME”, and its label list in the admin started empty — so
there was no box anywhere containing the words on the page, and the diagram
looked like something you were not allowed to change. You were; nothing said
where.

The list now holds those words, ready to be typed over. Nothing is stored
until you change one, so a page you do not touch stays exactly as it is.

Switching between the two diagrams brings the right words with it — a layer
stack no longer arrives labelled “SOURCE A” — while anything you wrote
yourself is kept. And a new figure block starts with its labels filled in
rather than blank.

No database changes.

---

## 2.11.0 — 2026-09-18

**Space between items, and how fast things move — for the whole site or for
one block.** Both appear in Appearance → Layout, and again in every block's
Design tab where they override the site-wide setting.

Left empty, every block keeps the spacing and timing it was drawn with. Those
differ between blocks on purpose, so there is no single default imposed on
them — nothing in this release changes how your site looks.

**Space between items** means the cards, tiles and list entries a block lays
out. It deliberately does not touch the spacing *inside* things: an icon beside
a word keeps the distance it was drawn with, because widening that to match a
card grid would look broken. A gap set on a row also stops at that row — the
blocks inside its columns keep their own.

**Animation speed** is a multiple rather than a duration: normal, twice as
fast, twice as slow, or off. A block usually has several timings — a quick
hover and a slower entrance — and one duration for both would flatten a
difference somebody chose. Setting it to off stops that block animating; the
reduced-motion setting a visitor's own device asks for still wins over all of
it.

No database changes.

---

## 2.10.0 — 2026-09-18

**Nothing on your site changes in this release.** Every default below is the
value that was already compiled in. What changes is that you can now alter
them.

**Status colours are yours.** The green of an “open now”, the amber of a
warning, the red of a closed sign, the gold of a star — and the six colours a
chart cycles through. Appearance → Colours. They are kept apart from your
palette on purpose: a success green that follows your brand accent stops
meaning success, so they are not tied to it. Change them only if they clash.

**Text sizes inside blocks are yours.** Intro paragraphs, card text and small
print were fixed at 17, 16 and 15 pixels, written into the components in a way
that silently overrode Appearance. They are now three fields under Typography.
They are deliberately not merged into the body role — doing so would have moved
every intro paragraph on every site by a pixel without anybody asking.

**The words inside blocks can be translated.** Slider arrows, the close button
on a picture viewer, page and breadcrumb labels — around two dozen phrases a
screen reader announces were written in English inside the components, so they
stayed English on an Armenian or Russian page. They are now in Site
translations with everything else.

One honest limit: a block is not told which language its page is in, so the
breadcrumb and search labels fall back to your site's default language rather
than the reader's. Labels that build a sentence from your content — “Compare
this and that” — are still English and need a larger change.

No database changes.

---

## 2.9.0 — 2026-09-18

**Space between cards.** A card grid now has a *Space between cards* field
beside its column count. It is a different thing from a card's own margin,
which shifts that card inside its cell and leaves the distance between two
cards exactly as it was — the distinction that made margin feel broken when
used for this.

Left empty, each layout keeps the spacing it was designed with. Those are not
all the same on purpose, and one number for all of them would flatten a
deliberate difference. It applies to every card layout.

No database changes.

---

## 2.8.0 — 2026-09-18

**Cards can now be styled one at a time.** Every card in a grid has its own
look: background, text colour, padding and margin, a border, a corner radius
and its alignment — plus a CSS class of its own if you want to go further.
Picking one tile out of six to stand out used to mean writing CSS by hand.

It is folded away under each card and marked **set** when you have used it, so
a list of eight cards is still a list of eight cards. A card you have not
touched is completely unchanged — it gains no class and adds nothing to the
page. The text colour reaches the card's heading as well, so a dark tile does
not end up with a dark title on it.

It works on every card layout, not only the plain one.

**A heading with its subtitle beside it can be lined up.** That layout always
centred the two halves against each other. There is now a *Line them up*
choice — at the top, centred, or at the bottom — and it appears only for that
layout, since stacked headings have nothing to line up. Centred stays the
default, so every heading you already have looks exactly as it did.

No database changes.

---

## 2.7.1 — 2026-09-17

**`npm run release:merge` now finishes the job after a conflict.** When a
release did not merge cleanly it told you to merge by hand and run it again to
check and tag — and running it again found nothing left to merge and stopped,
so the checking and tagging never happened and the instruction it printed was
untrue.

It now carries on to the verification when the merge is already in place: the
version is still confirmed, your own files are still checked for having
survived, and the tag is still written. Only the merge itself is skipped.
Running it twice on an already-tagged release still stops, because that really
is nothing to do.

No database changes.

---

## 2.7.0 — 2026-09-17

**Line breaks you type now appear on the page.** Press Enter twice in a Body,
Intro or Description field and you get the paragraphs you asked for. Until now
HTML quietly collapsed them and the text ran together on the site, with nothing
in the editor to suggest anything had been lost.

This was fixed once before, for the text block. It was a fix to that one block
rather than to the engine, so every other section still had it — which is why
it came back. It is now a single rule that covers every block, including the
ones added in future releases.

Runs of spaces still collapse, so this does not turn your writing into
preformatted text; only the breaks you actually typed survive. The rich-text
editor is deliberately left alone: its paragraphs are already real paragraphs,
and treating the line breaks inside its markup as yours would add breaks you
never asked for.

No database changes.

---

## 2.6.2 — 2026-09-17

**Fixes the test suite failing in this repository.** 2.6.1 added a licence and
a test for it, and that test read two files this repository deliberately does
not carry — so it passed where it was written and failed here, over a licence
that was entirely correct.

The test now looks for the licence where each repository actually keeps it, and
the checks about *how* it gets published only run where the publishing happens.

A guard was added so this cannot ship again: a test may only read a file the
distribution strips if it also copes with that file being absent. It is checked
against the real exclusion list rather than a copy of it — and the suite is now
run against a stripped tree before release, which is the only check that speaks
for this repository rather than the one it was written in.

No database changes.

---

## 2.6.1 — 2026-09-17

**The engine now has a licence: MIT.** It is published openly and had no
licence file, which means the legal default applied — all rights reserved. You
could read it and nothing else. That was an oversight, not a position.

Use it, change it, build on it, sell what you build; keep the copyright notice
with it.

The bundled typefaces are the one exception, because they were never ours to
relicense. They come from the Google Fonts catalogue under the SIL Open Font
License, Apache 2.0 or the Ubuntu Font Licence, and the OFL asks that its
notice travels with the files. It does, and the licence says so rather than
implying MIT covers everything under it.

No database changes.

---

## 2.6.0 — 2026-09-17

**The Typography fields show their real values too.** Size, weight, colour and
letter spacing under Headings and Body text now say what the block already
uses, instead of "inherit".

**With one deliberate silence.** These fields govern *every* heading in a
section at once, and a section often holds headings at three different sizes.
There is no single size to report then, so nothing is reported — naming the
first one would print a figure you could not reconcile with the page. Each
property is judged on its own, so a colour that is the same throughout still
shows even where the sizes differ.

**And it measures against your theme, not ours.** The small page these values
are read from sits in the admin, which carries the engine's shipped colours.
A site whose palette was changed in Appearance would have been measured against
colours nobody is looking at. It now loads your saved theme first, so the
colour you are shown is the colour on your pages.

No database changes.

---

## 2.5.0 — 2026-09-17

**Colours and borders now show their real values too.** 2.4.1 fixed the
spacing fields; the background colour, the border widths, the border colour
and the corner radius all still said "inherit". They now show what the block
actually has — the colour of the band it paints, the width of the rule it
draws — read off the block itself, the same way the spacing is.

**And the fields that inherit nothing now say `none` instead of "inherit".**
An overlay and the three gradient stops are things the engine draws only once
you ask for one. There is no value being handed down from anywhere, so
"inherit" was describing something that does not exist and sending people
looking for where it was set.

No database changes.

---

## 2.4.1 — 2026-09-17

**The block spacing added in 2.2.0 never actually appeared.** The Design tab
went on saying "the block's own" instead of the real number, on every field.

The measuring works by loading a small page and reading what the browser
computes. The engine refuses to be put in a frame by anyone, and 2.2.0 relaxed
that for the one page being measured — but not the other half of the rule,
which governs whether the admin is allowed to load it. So the browser refused,
and a refusal looks exactly like a feature that does not work: nothing broke,
nothing was logged, the fields simply stayed empty.

Both halves are now set, and only where they are needed: the admin may load
that one page from its own address, and nothing else on the site may be framed
by anybody. Every field on the base tab now shows the block's real padding and
margin, and a different figure on each screen-size tab where the block changes
with the width.

No database changes.

---

## 2.4.0 — 2026-09-17

**One command to take a release into a site that has changes of its own.**

If your site lives in its own repository — with its own ports, container names
or deployment settings — a release has to be merged into it and tagged before
the admin panel will offer it. That was four commands typed by hand, and two of
them had a way of going wrong that nobody notices until a site loses its
settings.

    npm run release:merge              # merge the newest release and tag it
    npm run release:merge -- 2.4.0     # or a particular one
    npm run release:merge -- --push    # and push the tag when it passes

It will not tag anything it is not sure about. It stops, leaving your checkout
exactly as it was, if the release does not merge cleanly, if the merged copy
is not the version it claims, or — the important one — if the merge quietly
took the engine's copy of a file you had deliberately changed. It tells you
which file, and it never pushes your branch: on a site whose CI deploys from
`main`, pushing the branch *is* a deployment, and it takes no backup where the
admin panel's update does.

It also never fetches the engine's tags into your repository. Two different
things called `v2.4.0` in one place is how the wrong one ends up on a server.

No database changes.

---

## 2.3.0 — 2026-09-17

**Updating is safer, and says what is wrong when it will not run.**

If your site lives in its own repository rather than being a plain copy of the
engine, the update used to fail with `pathspec 'v2.2.0' did not match any
file(s) known to git` — a message about git, not about your site. It now tells
you what to do: a release has to be merged into your repository and tagged
there, or `ENGINE_RELEASE_REMOTE` set to the remote your engine lives on.

**Two new refusals, both before anything is touched.** An update now reads the
version out of the release it fetched and checks it really is the one it
claims, so a tag pointing at the wrong code is caught rather than installed.
And it counts the commits your site has that the release does not: if checking
it out would throw away your own work — your ports, your container names, the
process your server runs — it stops and tells you, instead of replacing them
and reporting success. Both happen before the working tree moves, so "nothing
has been changed" means it.

**Release tags no longer collide.** Fetching a release used to pull in every
tag from the remote, which on a site keeping its own tags meant two different
things could be called `v2.2.0` and the wrong one could win without a word.
Only the one release is fetched now, and nothing is written into your own tags.

No database changes.

---

## 2.2.0 — 2026-09-17

**The Design tab now tells you what the spacing already is.** Opening a
block's Design tab used to show empty padding and margin fields with nothing
to go on, so setting a value meant guessing what you were replacing. The
fields now name the block's real number — 88px, 64px — and a different one on
each screen-size tab where the block changes with the width.

It is measured, not looked up. Every block paints its own band in its own
stylesheet, and there are far too many of those for a list in the code to stay
honest; a list like that is right the day it is written and wrong quietly
afterwards. So the panel renders one real example of the block and asks the
browser, at each breakpoint in turn. A block added in a future release is
measured the same way, with nothing to keep up to date.

**One route on the site may now be framed, by the site itself.** Measuring
needs a real viewport, and the engine refuses to be put in a frame anywhere —
so the small admin-only page that renders the example is the single exception,
and only from your own domain. It is behind the admin login, shows example
content rather than your site's, and has no form or button on it. Every other
page, including every other admin page, still refuses outright.

No database changes.

---

## 2.1.1 — 2026-09-17

**An update could not record its own success.** If your site updated and the
panel then sat on `reload…` for ever, this is the release that explains it —
and the one you should take next, because that record also blocked every
later update.

The final step reloads the site, which restarts the very process running the
update. It was killed a moment before it could write "finished". The row stayed
"an update is running", the screen spun on a site that had updated perfectly,
and the next update was refused because one was apparently already in progress
— with no button offered to clear it. Every deployment using pm2 met this on
its first successful update.

The panel now settles such a run from evidence rather than leaving it open: the
process answering you is the one the reload started, so the version it is
running is proof of what the reload did. A run that stopped without ever
reaching the reload — a reboot during install, a build killed for memory — is
presumed dead after long enough that a slow build is never mistaken for one.

**"Clear this record" is now offered on a run in progress too.** A state with
no way out is a trap whatever put you in it.

No database changes.

---

## 2.1.0 — 2026-09-17

**Your own CSS, and an analytics tag.** Two things people have always had to
ask a developer for are now in the admin.

*Custom code* (Design → Custom code, administrators) holds CSS that loads on
every page of the site, after the theme — so it overrides Appearance rather
than fighting it. Beside it is a field for a **Google Analytics 4 measurement
id**. Not a box for a script: you give the engine the id and the engine writes
the tag, served from your own domain. There is deliberately nowhere to paste
JavaScript, because a field that accepts it turns every account that can sign
in into a way to run code in every visitor's browser. Everything else still
needs a change to the code, which is a review.

*Per page and per post*: every block's Design tab now has a **CSS class**
field, and every page and post editor has a **Custom CSS** panel. Name a
section, then write rules for it — and those rules load on that page alone.
Custom CSS travels with a revision, so restoring an old version of a page
restores its styling with it.

**Saving a page and not seeing the change.** This was three separate caches
and each is now answered.

Your browser was never told anything about how long it could reuse a page, so
it decided for itself; it is now told to check every time, which costs one
quick request and makes "save" and "refresh" mean what everybody assumes they
mean. A CDN or proxy in front of the site was being offered a *year* of
serving a stale copy — now five minutes, with one more minute while it
fetches a fresh one. And the site's own navigation kept a copy of each page in
memory for up to five minutes, which looked exactly like a browser cache to
the person staring at it; that is off.

For the times something still looks wrong, there is a **Clear cache** button
on the dashboard. It throws away every rendered page on the server. It says so
in those words, because no server can reach into somebody's browser — that
part is still a refresh.

**Database change.** Pages and posts gain a column for their own CSS. The
update takes a backup and applies it for you; on the Updates screen this
release is marked as needing a migration.

---

## 2.0.1 — 2026-09-16

**Fixes updating.** If 2.0.0 left your site broken, this is the release that
explains why and stops it happening again. No database changes.

**The update did not restart your site.** It ran `pm2 reload engine` — a
hardcoded name — and when your process was called something else it reported
"Built and ready" and carried on. The new build sat on disk while the old
process kept serving from memory, which is a crash waiting for the first
visitor. The update now *finds* the process by the directory it runs from, so
a server hosting several sites can never have the wrong one reloaded, and when
it finds none it says so plainly instead of claiming success.

**A failed migration no longer passes silently.** The update caught every
error from the migrator and continued to the rebuild, which could leave new
code running against an old database. It now stops.

**`npm run db:baseline` only records what it can verify.** It used to mark the
whole migration list as applied. On a database that was behind, that told the
migrator the new tables existed when they did not — and there was then no way
to create them. It now probes each migration for the table, column, type or
enum value it creates, and stops at the first one genuinely absent.

**New: `npm run db:status`.** What state is this database in, which migrations
have run, and is anything missing. It reads the site's own `.env`, because
`psql "$DATABASE_URL"` from a shell silently connects somewhere else and tells
you something untrue about your own site — a bad thing to discover in the
middle of a failed update.

### If you are on 2.0.0 and your site is down

Your database is almost certainly fine. Take this version, rebuild, and
restart the process by its real name — `pm2 list` will tell you what that is.

---

## 2.0.0 — 2026-09-16

**Changes the database, and changes how some pages look.** A backup is taken
before the migrations are applied. Read the last section before you take it.

### Your site can speak more than one language

Pick a main language while installing; add others from **Languages** in the
admin. The main language stays at the addresses it already has — `/about` is
still `/about` — and the others sit under a prefix, `/hy/about`. A site that
speaks one language is unchanged and pays nothing for this.

Pages, posts, categories, menus, site details and the engine's own words all
translate. **Translations** gives you the original beside the translation, so
you are never guessing what a field was. The admin panel itself stays in
English.

The SEO comes with it: canonical and `hreflang` on every page, alternates in
the sitemaps, and the right `og:locale`.

### Careers

A **Roles** screen for job adverts and a careers section for visitors:
a listing at `/careers`, a page per role with the six-fact grid the design
asks for, and an application form that takes a CV.

A filled role is closed by hand and **keeps its page** — somebody following a
months-old link gets an explanation and a link to what is open, not a 404. It
stops taking applications, leaves the sitemap, and stops telling search
engines it is a vacancy.

Applications arrive in their own inbox under Enquiries. **A CV is never put in
the media library**: it is stored outside it, reachable only through an
admin-only route that logs every download.

### Things are deleted when they should be

Applications, form submissions and contact enquiries are now kept for a period
— a year by default — and then deleted, files and all. Set it on each inbox,
or set it to zero to keep everything for ever, which is now a decision rather
than an accident.

The sweep runs as the site is used, at most once every six hours. A site with
a deadline to meet can run `npm run retention:sweep` from its own cron.

### Fifty-five more typefaces, and Armenian at last

The engine self-hosts a catalogue of Google Fonts alongside its own three, and
**Fonts by language** lets each language use a different one. This matters more
than it sounds: the three original faces have no Armenian or Cyrillic glyphs,
so those languages were rendering in whatever the reader's device substituted.
The Appearance screen now says so when a face cannot draw a language.

### Building pages

- **Rows nest three deep**, so a two-column section can hold a three-up grid.
- **A grid can become a swipeable track on small screens** — three or four
  across on a desktop, one at a time under a thumb. Set it in the Design tab
  of any section with a grid in it. Nothing is hidden: every card stays on the
  page and reachable by keyboard.
- **A cookie notice**, off by default, with your own wording, accept and
  reject, and a `#cookie-settings` link that reopens it.
- **Mosaic**, a new card-grid layout with tiles of two sizes.
- **A badge on a card** — "New", "Coming soon", "Sold out".
- **A file question in the form builder**, stored outside the media library
  like a CV, and downloadable only from the admin.
- **Search the block list** when adding one, instead of scrolling sixty.
- Pressing Enter in a plain text block now starts a new line on the site too.
- Empty fields in the Design tab and in Appearance now **show the value they
  inherit** instead of the word "inherit".

### Read this before upgrading

- **A padding you set in the Design tab now replaces the section's own**
  rather than adding to it. This was the point — setting it to `0` used to do
  nothing at all — but a section you have already styled may sit tighter than
  it did. Worth a look at pages where you have set section padding by hand.
- **Two database migrations.** A backup is taken first.
- The engine is about 13 MB larger, all of it fonts.

**Fixed:** a manager was still bounced off Appearance, Menus, Popups and
Redirects when they opened them, even after 1.2.0 fixed the navigation. Also
fixed: you could not nest a row, the block picker had no search, section
padding and borders could not really be overridden, and Enter in a plain text
block was lost.

---

## 1.2.0 — 2026-09-15

**Move a site's content to another site.** A new **Export & import** screen
takes every page, post, category, redirect and — if you want them — the media
files and the design, as one file you can import into a different site.
Staging to production, a rebuild, or handing a site to somebody else.

It carries **no people**. Not the accounts, and not the visitors either:
enquiries, newsletter sign-ups and form answers stay with the site they were
given to. Use a backup when you want a complete copy of one site; use this
when you want its content somewhere else. Each screen says which is which.

Two things worth knowing before you use it:

- **Everything imported is credited to whoever imports it.** An export carries
  no accounts, so it cannot carry authors.
- **An import replaces all content and clears revision history**, and takes a
  backup of the site as it stands first. Your accounts, enquiries and settings
  are left alone, and nobody is signed out.

**Fixed:** a manager could not see Appearance, Menus, Popups or Redirects in
the navigation despite being allowed to use them, and an author was shown
Contact enquiries, which they cannot open. Introduced in 1.1.0.

---

## 1.1.0 — 2026-09-14

**Changes the database.** A backup is taken before it is applied.

**Three more roles**, alongside the existing administrator and editor. Neither
of those changes, so no existing account gains or loses anything.

- **Manager** — an editor who also owns the site's look: appearance, menus,
  popups and redirects. Not accounts, settings, email, security, updates,
  backups or the audit log. For whoever runs the site day to day without being
  its technical owner.
- **Author** — writes and deletes their own pages and posts, and cannot
  publish. For contributors whose work should be reviewed before it is public.
- **Reviewer** — reads the site and handles enquiries, and changes nothing
  else. For a client who wants visibility without the ability to break
  anything.

Creating accounts stays with the administrator alone, and so does exporting or
erasing newsletter sign-ups and form submissions — those are personal data.

The role picker now explains what each role can do, rather than listing names
that only mean something once somebody cannot publish.

---

## 1.0.0 — 2026-09-14

The first release. Everything below was built before versioning began, and is
listed once here rather than invented as a history.

**Content and building**

- Block builder with rows, columns, revisions, trash and restore, draft
  preview links, and a compile-enforced wireframe for every block.
- Around sixty block types: heroes, sliders and carousels, galleries,
  projects, pricing, team, FAQ, charts, hotspots, flip cards, price lists,
  opening hours, reviews, tables of contents, breadcrumbs, text on a path,
  search, forms and Lottie animations.
- Twelve page templates and twenty-five ready sections, applied from the page
  editor and the block picker.
- Theme, menus, headers, footers and popups, all editable.
- Scheduled publishing for pages and posts: a future publish date keeps the
  content off the site until it arrives, with no scheduler running.

**People and safety**

- Accounts with roles, argon2id passwords, rotating refresh tokens and
  two-factor authentication enrolled during installation.
- Self-service password reset: a single-use link that expires and signs every
  session out when it is used.
- An append-only audit log, an IP blocklist, configurable account lockouts,
  and a security screen that says plainly what it can and cannot stop.

**Email**

- SMTP configured in the panel, with the password encrypted at rest and a
  test send that works before sending is switched on.
- Notifications for enquiries, form submissions and newsletter sign-ups;
  welcome, password reset and security messages.

**Installing and operating**

- A browser installer that configures the site from nothing: it takes the
  database details, tests them, writes `.env` with generated secrets, and
  applies the schema. No shell required beyond starting the process.
- The schema ships as generated migrations, applied by drizzle-orm's runtime
  migrator — a production install needs neither drizzle-kit nor psql.
- Media library with checked uploads, including Lottie JSON.
- Redirects with a 404 log, sitemaps, robots and structured data.
- Backups of the database and media, restorable from the panel, and update
  checks against the release feed.
