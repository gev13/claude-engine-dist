/* ═══════════════════════════════════════════════════════════════════════════
   The engine's own words
   ───────────────────────────────────────────────────────────────────────────
   Everything the engine says on a public page that is not content somebody
   typed: "Skip to content", "min read", "Sending…". A site's own words live in
   its pages; these live here, and a translation of them is stored under
   `messages:<locale>` in settings.

   The admin panel is deliberately **not** covered. It stays English, by
   decision — translating an interface only its administrators see would be a
   large surface for very little.

   Adding a message means adding a key here with its English text. Nothing
   breaks if a translation is missing: the English falls through, so a
   half-translated site reads as a site rather than one full of holes.
   ═══════════════════════════════════════════════════════════════════════════ */

export const MESSAGES = {
  /* ── Site chrome ─────────────────────────────────────────────────────── */
  'chrome.skipToContent': 'Skip to content',
  'chrome.openMenu': 'Open menu',
  'chrome.closeMenu': 'Close menu',
  'chrome.menu': 'Menu',
  /** 3.22 — the full-screen menu: the service lists' headings, the contact details, the drill-down's way back. */
  'menu.coreServices': 'Core services',
  'menu.specialist': 'Specialist',
  'menu.getInTouch': 'Get in touch',
  'menu.contact': 'Contact',
  'menu.back': 'Back',
  'chrome.search': 'Search',
  'chrome.backToTop': 'Back to top',
  'chrome.home': 'Home',
  'chrome.language': 'Language',

  /* ── The blog ────────────────────────────────────────────────────────── */
  'blog.readMore': 'Read more',
  'blog.featured': 'Featured',
  'block.readMore': 'Read more',
  'block.learnMore': 'Learn more',
  /** 3.29 — a list showing its first few, then the rest in place (the team block). */
  'block.showAll': 'Show all',
  'blog.keepReading': 'Keep reading',
  'blog.backToBlog': 'Back to the blog',
  'blog.aboutAuthor': 'About the author',
  'blog.share': 'Share this',
  'blog.upNext': 'Up next',
  'blog.dismiss': 'Close',
  'blog.minRead': 'min read',
  'blog.article': 'Article',
  'blog.research': 'Research',
  'blog.allWriting': 'All writing',
  'blog.onThisPage': 'On this page',
  'blog.searchPlaceholder': 'Search writing',
  'blog.noResults': 'Nothing matched that.',
  /** 3.23 — under a category's title, when Appearance → Blog puts a label there. */
  'blog.categoryLabel': 'Category',
  'blog.previous': 'Previous',
  'blog.next': 'Next',
  'blog.all': 'All',
  'blog.searchArticles': 'Search articles…',
  'blog.clear': 'Clear',
  'blog.browse': 'Browse',
  'blog.categories': 'Categories',
  // 3.28 — the phones' button that opens an archive's filters.
  'blog.filters': 'Filters',
  'blog.viewAll': 'View all',
  'blog.read': 'Read',
  'blog.nothingYet': 'Nothing published yet.',
  'blog.nothingHere': 'Nothing published here yet.',
  'blog.nothingFiled': 'Nothing filed here yet.',
  'blog.noResearch': 'No research published yet.',
  'blog.researchIntro': 'Original research, written up in full.',
  'blog.indexIntro': 'Articles and updates from {site}.',
  'blog.categoryIntro': 'Writing from {site} filed under {category}.',
  'blog.nothingMatches': 'Nothing matches “{query}”',
  'blog.resultsFor': '{count} results for “{query}”',
  'blog.oneResultFor': '1 result for “{query}”',

  /* ── Projects (2.14) ─────────────────────────────────────────────────── */
  'project.view': 'View project',
  // 3.28 — the project page's round back button and its tags column.
  'project.back': 'Back',
  'project.tags': 'Tags',
  'project.none': 'No projects here yet.',
  'project.client': 'Client',
  'project.year': 'Year',
  'project.visit': 'Visit the site',
  'project.projects': 'Projects',

  /* ── Archive pages (2.13) ───────────────────────────────────────────── */
  'archive.page': 'Page {n}',
  'archive.pagination': 'Pages',
  'archive.previousPage': 'Previous page',
  'archive.nextPage': 'Next page',
  'archive.loadMore': 'Load more',
  'archive.loading': 'Loading…',
  'archive.resultCount': 'Showing {from}–{to} of {total} results',

  /* ── Forms ───────────────────────────────────────────────────────────── */
  'form.submit': 'Send',
  'form.sending': 'Sending…',
  'form.thanks': 'Thank you — that is with us.',
  'form.error': 'That could not be sent. Please try again.',
  'form.required': 'This one is needed.',
  'form.invalidEmail': 'That does not look like an email address.',
  'form.choose': 'Choose…',
  'form.optional': 'optional',

  'form.next': 'Next',
  'form.back': 'Back',
  'form.step': 'Step {n} of {total}',
  /** 3.29 — a file field drawn as a drop zone, and the words it always had. */
  'form.dropFile': 'Drop your file here',
  'form.or': 'or',
  'form.browse': 'Browse files',
  'form.uploaded': 'Uploaded',
  'form.change': 'Change',
  'form.fileTypes': 'PDF, Word, JPG or PNG, up to 8 MB.',
  'form.attached': 'Attached: {name}',
  'form.invalid': 'That does not look right.',

  /* ── The live chat widget (3.40) — each one replaced by the widget's own words when they are set ── */
  'chat.open': 'Questions? Ask us',
  'chat.close': 'Close',
  'chat.back': 'Back',
  'chat.title': 'How can we help?',
  'chat.services': 'What we do',
  'chat.faq': 'Questions and answers',
  'chat.messagePrompt': 'Didn’t find your answer?',
  'chat.messageButton': 'Send us a message',
  'chat.messageTitle': 'Send us a message',
  'chat.learnMore': 'Learn more',
  'chat.loading': 'Loading…',
  'chat.failed': 'That did not load.',
  'chat.retry': 'Try again',
  'chat.search': 'Search the answers',
  'chat.noMatch': 'No answer matched that.',
  /* 3.41 — the guided conversation; `{name}` and `{topic}` are filled in. */
  'chat.askName': 'Hi! What’s your name?',
  'chat.askEmail': 'Nice to meet you, {name}. What’s your email, so we can write back?',
  'chat.badEmail': 'That doesn’t look like an email address. Could you check it?',
  'chat.askTopic': 'What would you like to know about?',
  'chat.servicesIn': 'Here is what we offer in {topic}:',
  'chat.otherTopic': 'Another question',
  'chat.otherService': 'Something else',
  'chat.notSure': 'Not sure? Ask a question',
  'chat.quote': 'Request a quote',
  'chat.openPage': 'Open the page',
  'chat.serviceFaq': 'Common questions',
  'chat.pickQuestion': 'These might help:',
  'chat.ownQuestion': 'Ask your own question',
  'chat.askQuote': 'Tell us a little about your project, and we’ll come back to you with a quote.',
  'chat.askQuestion': 'What would you like to ask? We’ll reply by email.',
  'chat.askOther': 'What are you looking for? We’ll reply by email.',
  'chat.typeName': 'Your name',
  'chat.typeEmail': 'Your email',
  'chat.typeMessage': 'Write your message',
  'chat.send': 'Send',
  'chat.sent': 'Thanks, {name} — that’s with us. We’ll reply to {email}.',
  'chat.again': 'Back to the topics',
  'chat.startOver': 'Start over',
  'chat.you': 'You',

  /* ── Bot protection (2.16) ─────────────────────────────────────────────── */
  'media.pauseBackground': 'Pause background video',
  'media.playBackground': 'Play background video',
  'captcha.label': 'Check that you are not a robot',
  'captcha.loading': 'Loading the check…',
  'captcha.failed': 'The check that you are not a robot could not load. Reload the page, or allow it in your browser, to send this form.',
  'captcha.invisible': 'This form is protected against spam.',
  'captcha.required': 'Please complete the check that you are not a robot.',

  /* ── Newsletter ──────────────────────────────────────────────────────── */
  'newsletter.subscribe': 'Subscribe',
  'newsletter.placeholder': 'Your email address',
  'newsletter.thanks': 'Thank you — you are on the list.',
  /** 3.29 — the sign-up in the footer (Appearance → Footer → Newsletter). */
  'footer.newsletterTitle': 'Hear from us first.',
  'footer.newsletterText': 'Leave your email and we will tell you when something new happens.',

  /* ── Media that loads only when asked ────────────────────────────────── */
  'media.showMap': 'Show the map',
  'media.playVideo': 'Play',
  'media.pause': 'Pause',
  'media.mapNote': 'The map loads from a third party when you ask for it.',

  /* ── Sharing ─────────────────────────────────────────────────────────── */
  'share.copyLink': 'Copy link',
  'share.copied': 'Link copied',
  'share.shareThis': 'Share this',
  'share.more': 'More ways to share',

  /* ── Opening hours ───────────────────────────────────────────────────── */
  'hours.openNow': 'Open now',
  'hours.closed': 'Closed',
  'hours.open24': 'Open 24 hours',
  'hours.today': 'Today',

  /* ── Countdown ───────────────────────────────────────────────────────── */
  'countdown.days': 'Days',
  'countdown.hours': 'Hours',
  'countdown.minutes': 'Minutes',
  'countdown.seconds': 'Seconds',

  /* ── Not found ───────────────────────────────────────────────────────── */
  // Read by the built-in 404 since 2.18; the English is what that page always said.
  'notFound.eyebrow': 'Error 404',
  'notFound.title': 'That page isn\'t here.',
  'notFound.body': 'The link may be out of date, or the page may have moved. The services index and the knowledge base are the two best places to pick the thread back up.',
  'notFound.home': 'Back to the homepage',
  'notFound.services': 'All services',

  /* ── The sitemap, opened in a browser (3.19, with Settings → Readable sitemap) ── */
  'sitemap.title': 'XML Sitemap',
  'sitemap.intro': 'This is the XML sitemap of {site}. Search engines read it to find every page.',
  'sitemap.more': 'More about XML sitemaps',
  'sitemap.indexCount': 'This sitemap index lists {n} sitemaps.',
  'sitemap.urlCount': 'This sitemap lists {n} addresses.',
  'sitemap.sitemap': 'Sitemap',
  'sitemap.url': 'URL',
  'sitemap.images': 'Images',
  'sitemap.lastModified': 'Last modified',
  'sitemap.back': 'All sitemaps',

  /* ── Inside the blocks ────────────────────────────────────────────────
     Controls a visitor operates rather than content an editor writes: the
     arrows on a slider, the close button on a lightbox, the label a screen
     reader hears for a nav. These were written into the components in
     English, so an Armenian or Russian page kept saying "Next slide" — the
     one thing on the hardcoded list that a *visitor* could see was wrong. */
  'block.previousSlide': 'Previous slide',
  'block.nextSlide': 'Next slide',
  'block.slides': 'Slides',
  /** 3.22 — between the numbers of a slider's counter: "1 of 3". */
  'block.counterOf': 'of',
  'block.slidesScroll': 'Slides — scroll sideways',
  'block.previousPicture': 'Previous picture',
  'block.nextPicture': 'Next picture',
  'block.pictureViewer': 'Picture viewer',
  'block.closeVideo': 'Close video',
  'block.close': 'Close',
  'block.playlist': 'Playlist',
  'block.previousPage': 'Previous page',
  'block.nextPage': 'Next page',
  'block.pages': 'Pages',
  'block.sections': 'Sections',
  'block.groups': 'Groups',
  'block.views': 'Views',
  'block.colour': 'Colour',
  'block.previousColour': 'Previous colour',
  'block.nextColour': 'Next colour',
  'block.billingPeriod': 'Billing period',
  'block.breadcrumb': 'Breadcrumb',
  'block.dismiss': 'Dismiss this message',
  'block.filterProjects': 'Filter projects',
  'block.searchTheBlog': 'Search the blog',

  /* ── Careers (3.29) ──────────────────────────────────────────────────
     The careers pages and the application form were written in English in
     the components; every word they show is here now. */
  'careers.title': 'Careers',
  'careers.openRoles': 'Open roles',
  'careers.hiring': 'We are hiring',
  'block.view': 'View ↗',
  'careers.open': 'Open',
  'careers.closed': 'Closed',
  'careers.posted': 'Posted {when}',
  'careers.closes': 'Closes {when}',
  'careers.closedWhen': 'Closed {when}',
  'careers.postedLabel': 'Posted',
  'careers.deadlineLabel': 'Deadline',
  'careers.left': '{time} left',
  'careers.explore': 'Explore',
  'careers.none': 'There are no open roles just now. It is worth looking again — or writing to us anyway.',
  'careers.allFilled': 'Every role above has been filled. They are left here so the pages people have bookmarked still work.',
  'careers.about': 'About the role',
  'careers.responsibilities': 'Responsibilities',
  'careers.offer': 'What we offer',
  'careers.apply': 'Apply for this role',
  'careers.applyFor': 'Apply for {title}',
  'careers.filled': 'This role has been filled',
  'careers.filledText': '{title} is no longer taking applications.',
  'careers.deadlineWas': 'The deadline was {date}.',
  'careers.seeOpen': 'See the roles that are open',
  'careers.others': 'Other open roles',
  'careers.meta.location': 'Location',
  'careers.meta.department': 'Department',
  'careers.meta.contractType': 'Contract',
  'careers.meta.workingTime': 'Working time',
  'careers.meta.seniority': 'Seniority',
  'careers.meta.workweek': 'Workweek',
  'careers.contact': 'Contact information',
  'careers.name': 'Your name',
  'careers.email': 'Email',
  'careers.phone': 'Phone',
  'careers.cv': 'Your CV',
  'careers.dropCv': 'Drop your CV here',
  'careers.cvHint': 'PDF or Word (.docx), up to 8 MB.',
  'careers.letter': 'Anything you would like to add',
  'careers.letterPlaceholder': 'Why this role, and what you would bring to it.',
  'careers.send': 'Send application',
  'careers.cvNeeded': 'A CV is needed to apply.',
  'careers.cvType': 'Please attach a PDF or a Word document (.docx).',
  'careers.cvSize': 'That file is larger than 8 MB. Try exporting it again at a smaller size.',
  'careers.stored': 'Your CV is stored on this site’s own server and shared only with the people hiring for this role.',
  'careers.privacy': 'How we handle your data',
  'careers.thanksTitle': 'Thank you — your application is with us.',
  'careers.thanksText': 'We have your CV and details for the {title} role. If it looks like a fit, somebody will be in touch by email.',
  'careers.backHome': 'Back to the homepage',
  'careers.otherJobs': 'Explore other jobs',
} as const;

export type MessageKey = keyof typeof MESSAGES;
export type Messages = Record<string, string>;

/** Every key, for the admin screen that translates them. */
export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

/** The settings key a language's overrides live under. */
export const MESSAGES_SETTING_KEY = 'messages';

/**
 * Merge stored overrides over the English defaults.
 *
 * Anything missing, empty or unrecognised falls through to English, so a
 * partly translated site never renders a blank label or a raw key.
 */
export function mergeMessages(overrides: unknown): Messages {
  const merged: Messages = { ...MESSAGES };
  if (!overrides || typeof overrides !== 'object') return merged;

  for (const [key, value] of Object.entries(overrides as Record<string, unknown>)) {
    if (typeof value === 'string' && value.trim() !== '' && key in MESSAGES) {
      merged[key] = value;
    }
  }
  return merged;
}

/**
 * Fill `{name}` placeholders. A value that is missing leaves the placeholder
 * as it stands, so a translation that dropped one reads oddly rather than
 * printing "undefined".
 */
export function formatMessage(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{([a-z]+)\}/gi, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole,
  );
}

/** Look one up, falling back to English and then to the key itself. */
export function message(messages: Messages | undefined, key: MessageKey): string {
  return messages?.[key] ?? MESSAGES[key] ?? key;
}

/**
 * A server component's `t`: `messageReader(await getMessages())`, then
 * `t('archive.page', { n: 2 })`. Client components use `useMessages()`.
 */
export function messageReader(messages: Messages | undefined) {
  return (key: MessageKey, values?: Record<string, string | number>): string => {
    const text = message(messages, key);
    return values ? formatMessage(text, values) : text;
  };
}
