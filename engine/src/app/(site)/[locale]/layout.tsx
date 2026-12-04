import type { Metadata, Viewport } from 'next';
import { type Theme, isColor } from '@/lib/theme';
import { notFound, redirect } from 'next/navigation';
import { platformMeta } from '@/lib/credits';
import { SITE_URL } from '@/lib/env';
import { localeConfig, htmlLang, localeDir, type Locale } from '@/lib/locales';
import { themeToCss } from '@/lib/theme-css';
import { Footer, type FooterLogo, type FooterWordmark } from '@/components/site/Footer';
import { LanguageSwitcher } from '@/components/site/LanguageSwitcher';
import { mediaShape } from '@/server/media/lookup';
import { Header } from '@/components/site/Header';
import { JsonLd } from '@/components/site/JsonLd';
import { BackToTop, RegionBar } from '@/components/site/SiteExtras';
import { resolveChrome } from '@/lib/chrome';
import { PREFS_SCRIPT } from '@/lib/motion';
import { graph, organization, siteNavigation, website } from '@/lib/seo/jsonld';
import { getTheme } from '@/server/content/theme';
import { getNavigation } from '@/server/content/navigation';
import { isInstalled } from '@/server/install/status';
import { getServiceCatalogue } from '@/server/content/services';
import { getSiteSettings } from '@/server/content/siteSettings';
import { getPopups } from '@/server/content/popups';
import { getSiteChat } from '@/server/content/chat';
import { chatMessageForm } from '@/server/content/forms';
import { guideForm } from '@/lib/chatGuide';
import type { AnyBlock } from '@/lib/blocks';
import { getCookieNotice } from '@/server/content/cookies';
import { getSiteCode } from '@/server/content/code';
import { safeCss } from '@/lib/customCode';
import { PRESETS, activePresets, activeSnippets } from '@/lib/integrations';
import { getIntegrations, getPublicCaptcha } from '@/server/integrations/settings';
import { getSiteSchema } from '@/server/content/structuredData';
import { CaptchaProvider } from '@/components/site/Captcha';
import { CustomCursor } from '@/components/site/CustomCursor';
import { FIRST_ENTER_SCRIPT, PageTransition, Preloader } from '@/components/site/PageTransition';
import { FooterActive, RevealFooter, SideRails } from '@/components/site/SiteMotion';
import { WholeWords } from '@/components/site/WholeWords';
import { SiteReveal } from '@/components/blocks/library/RevealObserver';
import { responsiveImages } from '@/lib/responsive';
import { isProfile } from '@/lib/navigation';
import { titleTemplate } from '@/lib/siteSettings';
import { TagsNavigation } from '@/components/site/TagsNavigation';
import { getMessages } from '@/server/content/messages';
import { MessagesProvider } from '@/components/site/Messages';
import { LocaleLinksProvider } from '@/components/ui/LocaleLinks';
import { Popups } from '@/components/site/Popups';
import { Chat } from '@/components/site/Chat';
import { CookieNotice } from '@/components/site/CookieNotice';
import { getPermalinks } from '@/server/routing/config';
import { blogIndexPath } from '@/lib/permalinks';
import { resolveBlog } from '@/lib/blog';
import '@/styles/globals.css';

/* ═══════════════════════════════════════════════════════════════════════════
   The public site's root layout (package 8)
   ───────────────────────────────────────────────────────────────────────────
   This owns its own `<html>`, which the admin panel's layout does too. Two
   root layouts rather than one, for a single reason: `lang` has to follow the
   locale, and a nested layout cannot change an attribute on `<html>`.

   The alternatives were worse. Reading the locale from a header in a shared
   root layout means calling `headers()`, which opts every page into dynamic
   rendering and throws away the ISR this engine is built on. Setting `lang`
   from a script after hydration leaves crawlers and screen readers reading the
   first paint in the wrong language — which is most of the point of having it.
   ═══════════════════════════════════════════════════════════════════════════ */

type Params = { locale: string };

/** Whatever this site is configured to speak — one language, or several. */
export function generateStaticParams(): Params[] {
  return localeConfig().locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale } = await params;
  const [settings, theme] = await Promise.all([getSiteSettings(), getTheme()]);
  const favicon = theme.brand?.faviconUrl;

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${settings.tagline} ${settings.titleSeparator ?? '—'} ${settings.name}`, template: titleTemplate(settings) },
    description: settings.description,
    applicationName: settings.name,
    authors: [{ name: settings.name, url: SITE_URL }],
    // 3.32 — off unless Settings → SEO switches them on.
    ...platformMeta(settings.platformCredits),
    publisher: settings.name,
    formatDetection: { telephone: false, address: false, email: false },
    // 3.18 — the site's own icon on a phone's home screen too, not the engine's.
    icons: favicon
      ? { icon: [{ url: favicon }], apple: [{ url: favicon }] }
      : { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }], apple: [{ url: '/apple-icon.png' }] },
    ...(settings.discourageSearchEngines ? { robots: { index: false, follow: false } } : {}),
    // 3.18 — Settings → Search consoles.
    ...(settings.googleVerification || settings.bingVerification || settings.yandexVerification
      ? {
          verification: {
            ...(settings.googleVerification ? { google: settings.googleVerification } : {}),
            ...(settings.yandexVerification ? { yandex: settings.yandexVerification } : {}),
            ...(settings.bingVerification ? { other: { 'msvalidate.01': settings.bingVerification } } : {}),
          },
        }
      : {}),
    other: {
      'content-language': locale,
      ...(settings.twitterHandle ? { 'twitter:site': `@${settings.twitterHandle.replace(/^@/, '')}` } : {}),
    },
  };
}

/** 3.18 — the browser's own bar in the site's page colour (Appearance → Colours). */
export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme().catch(() => null);
  const background = theme?.colors?.background;
  return {
    themeColor: background && isColor(background) ? background : '#201e1d',
    colorScheme: 'dark',
    width: 'device-width',
    initialScale: 1,
  };
}

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const { locale: raw } = await params;
  // The middleware only ever rewrites a configured locale into this segment, so
  // this is a guard against a direct hit rather than an expected path.
  const config = localeConfig();
  if (!config.locales.includes(raw)) notFound();
  const locale: Locale = raw;

  /* A site with no administrator has nothing to protect and nothing to show;
     send people to the installer rather than to a login they cannot pass or a
     page that does not exist yet. */
  if (!(await isInstalled())) redirect('/install');

  /* Menus, the site's own details and popups all follow the language, each
     falling back to the shared value when nobody has translated it. */
  const [theme, navigation, catalogue, settings, popups, messages, cookies, code, permalinks, integrations, captcha, siteSchema, chat] = await Promise.all([
    getTheme(),
    getNavigation(locale),
    getServiceCatalogue(),
    getSiteSettings(locale),
    getPopups(locale),
    getMessages(locale),
    getCookieNotice(locale),
    getSiteCode(),
    getPermalinks(),
    getIntegrations(),
    getPublicCaptcha(),
    getSiteSchema(locale),
    // 3.40 — the live chat widget, in this language.
    getSiteChat(locale),
  ]);
  /* Any tag switched on loads through /integrations.js, which also holds each
     one back until its consent category is granted (2.16). */
  /* 2.19 (T29) — the footer is wrapped only for the reveal or its own colour,
     so an untouched site's footer is where it always was in the DOM. */
  const footerWrap = (footer: React.ReactNode) =>
    chrome.footer.reveal || chrome.footer.background ? (
      <div className="he-ftr-wrap" style={chrome.footer.background ? ({ '--he-footer-bg': chrome.footer.background } as React.CSSProperties) : undefined}>
        {footer}
      </div>
    ) : (
      footer
    );
  const tagsOn = activePresets(integrations).length > 0 || activeSnippets(integrations).length > 0;
  const gtmNoscript = integrations.gtm.enabled && integrations.gtm.noscript && PRESETS.gtm.id.test(integrations.gtm.id);
  const css = themeToCss(theme);
  const chrome = resolveChrome(theme.chrome);
  // 3.29 — the footer's wordmark, with its picture's stored size so the crop can be measured.
  const wordmark = await footerWordmark(chrome.footer, theme.brand);
  /* 3.41 — the guided conversation fills the chat's message form itself, so it is told which questions are the name, the email and the message. */
  const chatFormFound = chat.enabled && chat.flow === 'guided' && chat.showMessage ? await chatMessageForm(chat.blocks as unknown as AnyBlock[], locale) : null;
  const chatForm = chatFormFound ? guideForm(chatFormFound.form, chatFormFound.id) : null;

  const navLinks = [
    ...navigation.header
      .flatMap((item) => [item, ...(item.children ?? [])])
      .map((item) => ({ name: item.label, path: item.href })),
    ...catalogue.all.map((s) => ({ name: s.title, path: s.path })),
  ];

  return (
    // The visitor-preference script below adds classes and data-scheme to
    // <html> before React hydrates, on purpose, so the page never flashes the
    // wrong motion or colour setting.
    // `dir` matters the moment somebody configures Arabic, Hebrew, Persian or
    // Urdu — and is far harder to retrofit than to set from the start.
    /* `data-slash` tells client components the site's trailing-slash form, so
       a link rendered in the browser matches the one the server wrote. */
    <html
      lang={htmlLang(locale)}
      dir={localeDir(locale)}
      data-slash={permalinks.trailingSlash === 'always' ? 'always' : undefined}
      data-img={responsiveImages() ? 'responsive' : undefined}
      // 3.28 — where the entrances start and whether they play again (RevealObserver reads both).
      data-reveal-start={theme.entrance?.start}
      data-reveal-replay={theme.entrance?.replay ? 'always' : undefined}
      /* 2.20 — motion off for everyone: the class every animation already
         answers to, written by the server rather than the visitor's switch. */
      className={chrome.reduceMotion ? 'he-reduce-motion' : undefined}
      suppressHydrationWarning
    >
      <head>
        {/* The two faces above the fold. Preloading them removes the swap
            flash on first paint without delaying anything else. */}
        <link rel="preload" href="/fonts/bricolage-grotesque-var-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/archivo-var-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        {gtmNoscript && (
          /* Tag Manager for visitors without script — it cannot ask consent, so it is off unless chosen. */
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(integrations.gtm.id)}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
              title="Google Tag Manager"
            />
          </noscript>
        )}
        {/* 3.30.1 — the links the engine writes, in the page's language. */}
        <LocaleLinksProvider value={{ locale, defaultLocale: config.defaultLocale, locales: config.locales }}>
        {/* Client components — carousels, forms, the share button — read the
            engine's own words from here; server components call getMessages. */}
        <MessagesProvider value={messages}>
        <CaptchaProvider value={captcha}>
        <div
          className="he-site"
          data-header={chrome.header.variant}
          data-header-overlay={chrome.header.overlay ? '' : undefined}
          data-header-under={chrome.header.under && !chrome.header.overlay ? '' : undefined}
          data-video-controls={chrome.videoControls ? undefined : 'off'}
          data-transition={chrome.transition.style !== 'off' ? chrome.transition.style : undefined}
          data-leave={chrome.transition.style !== 'off' && chrome.transition.leave === 'fadeUp' ? 'up' : undefined}
          data-header-fade={chrome.transition.headerFade ? '' : undefined}
          /* 2.22 — the space the first section leaves for the notch follows the header's own height setting. */
          style={chrome.header.variant === 'notch' ? notchSpace(chrome.header.height) : undefined}
        >
          <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
          {/*
            Unlayered, so it beats the `@layer base` defaults in globals.css
            whatever order the stylesheets end up in. Empty until somebody saves
            a theme, at which point it carries only the properties they changed.
            Every value in it has been validated twice — by the schema on write
            and by themeToCss on render — because this is a style element built
            from stored input.
          */}
          {css && <style id="he-theme" dangerouslySetInnerHTML={{ __html: css }} />}
          {/* After the theme, so a site's own rules win without !important —
              and sanitised on the way in and again here, because this is the
              one field an editor writes that reaches a style element. */}
          {code.css && <style id="he-custom" dangerouslySetInnerHTML={{ __html: safeCss(code.css) }} />}

          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-flare focus:px-4 focus:py-2 focus:font-mono focus:text-[12px] focus:uppercase focus:tracking-[0.12em] focus:text-bone"
          >
            {messages['chrome.skipToContent']}
          </a>
          {chrome.regionBar && (
            <RegionBar
              message={chrome.regionBar.message}
              buttonLabel={chrome.regionBar.buttonLabel}
              options={chrome.regionBar.options}
            />
          )}
          <Header
            siteName={settings.name}
            brand={theme.brand}
            chrome={chrome}
            nav={navigation.header}
            cta={navigation.headerCta}
            secondaryCta={navigation.headerSecondaryCta}
            searchHref={blogIndexPath(permalinks)}
            overlayNav={navigation.overlay}
            phoneMenuNav={navigation.phone}
            primaryServices={catalogue.primary}
            secondaryServices={catalogue.secondary}
            contact={{
              email: settings.contactEmail || undefined,
              address: navigation.footerAddress || undefined,
              social: navigation.social ?? [],
              socialStyle: navigation.socialStyle,
            }}
            locales={config.locales}
            locale={locale}
            defaultLocale={config.defaultLocale}
            markCurrent={theme.nav?.activeUnderline === true}
          />
          <div className="he-shift">
            <main id="main">{children}</main>
            {footerWrap(
              <Footer
              siteName={settings.name}
              tagline={chrome.footer.tagline ? settings.tagline : undefined}
              email={chrome.footer.email ? settings.contactEmail : undefined}
              address={navigation.footerAddress}
              columns={navigation.footer}
              note={navigation.footerNote}
              social={navigation.social}
              socialStyle={navigation.socialStyle}
              socialSeparator={chrome.footer.socialSeparator}
              legalSeparator={chrome.footer.legalSeparator}
              socialInHead={chrome.footer.socialPlace === 'head'}
              openLists={!chrome.footer.accordionMobile}
              bottomCentred={chrome.footer.bottomAlignMobile === 'center'}
              filledIcons={chrome.footer.iconSet === 'filled'}
              contactLinks={chrome.footer.contactLinks}
              variant={chrome.footer.variant}
              shareChip={chrome.footer.shareChip}
              logo={footerLogo(chrome.footer, theme.brand)}
              panel={chrome.footer.panel}
              copyrightAsWritten={chrome.footer.copyrightCase === 'asWritten'}
              motionToggle={chrome.motionToggle}
              themeToggle={chrome.themeToggle}
              newsletter={chrome.footer.newsletter}
              socialMiddle={chrome.footer.socialPlace === 'middle'}
              languages={
                chrome.languages.inFooter !== 'off' && config.locales.length > 1 ? (
                  <LanguageSwitcher locales={config.locales} current={locale} defaultLocale={config.defaultLocale} look={chrome.languages} keep={false} />
                ) : undefined
              }
              languagesPhonesOnly={chrome.languages.inFooter === 'phones'}
              languagesUnderLinks={chrome.languages.footerPlace === 'links'}
              languagesBelowMobile={chrome.languages.footerPlaceMobile === 'below'}
              newsletterSplit={chrome.footer.newsletterLook === 'split'}
              wordmark={wordmark}
              bottomRow={chrome.footer.bottomRow}
              linksFirstMobile={chrome.footer.linksFirstMobile}
              linksRowMobile={chrome.footer.linksRowMobile}
            />,
            )}
          </div>
          {/* 2.19 — motion and chrome extras, each only when switched on. */}
          {chrome.footer.reveal && <RevealFooter onMobile={chrome.footer.revealOnMobile} minWidth={chrome.footer.revealMinWidth} />}
          {chrome.footer.activeLink && <FooterActive />}
          {/* 3.5 — every section's entrance, when the site sets one. */}
          {theme.reveal && !chrome.reduceMotion && <SiteReveal effect={theme.reveal} items={theme.revealItems === true} footer={theme.revealFooter === true} />}
          {chrome.rails && <SideRails rails={chrome.rails} social={navigation.social ?? []} socialStyle={navigation.socialStyle ?? 'short'} />}
          {chrome.cursor.style !== 'off' && !chrome.reduceMotion && <CustomCursor
              style={chrome.cursor.style}
              mediaLabel={chrome.cursor.mediaLabel}
              linkedMedia={chrome.cursor.linkedMedia}
              discSize={chrome.cursor.discSize}
              discColor={chrome.cursor.discColor}
              arrowStyle={chrome.cursor.arrowStyle}
              arrowSize={chrome.cursor.arrowSize}
              discBlur={chrome.cursor.discBlur}
              lightbox={chrome.cursor.lightbox}
              follow={chrome.cursor.follow}
            />}
          {chrome.transition.style !== 'off' && !chrome.reduceMotion && chrome.transition.firstLoad && (
            // 3.22 — the first page arrives like the others: marked before paint, so it never shows and then vanishes.
            <script dangerouslySetInnerHTML={{ __html: FIRST_ENTER_SCRIPT }} />
          )}
          {chrome.transition.style !== 'off' && !chrome.reduceMotion && (
            <PageTransition style={chrome.transition.style} leave={chrome.transition.leave} firstLoad={chrome.transition.firstLoad} preloader={chrome.transition.preloaderEvery} />
          )}
          {chrome.transition.preloader && !chrome.reduceMotion && (
            <Preloader background={chrome.transition.preloaderBackground} size={chrome.transition.preloaderSize} own={Boolean(chrome.transition.preloaderImage)}>
              {chrome.transition.preloaderImage || theme.brand?.logoUrl ? (
                // 3.28 — its own picture first, then the logo.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={chrome.transition.preloaderImage || theme.brand?.logoUrl} alt="" />
              ) : (
                <span>{settings.name}</span>
              )}
            </Preloader>
          )}
          {chrome.backToTop && <BackToTop />}
          {/* 3.39 — whole words, for every language or this one. */}
          {(theme.wholeWords === true || theme.localeTypography?.[locale]?.wholeWords === true) && <WholeWords />}
          {/* 3.40 — nothing at all unless switched on and holding something to show. */}
          <Chat chat={chat} messages={messages} locale={locale} defaultLocale={config.defaultLocale} guideForm={chatForm} />
          <Popups popups={popups} locale={locale} />
          {/* Last, and above the popups: it is the one thing a visitor is being
              asked to answer before carrying on. */}
          <CookieNotice notice={cookies} />
          {/* The ids live in the route, not here: what runs is code this
              repository wrote, and what an administrator chose is ids and
              switches (Settings → Integrations). */}
          {tagsOn && (
            <>
              <script async src="/integrations.js" />
              <TagsNavigation />
            </>
          )}
          <JsonLd
            data={graph([
              organization({
                ...settings,
                sameAs: (navigation.social ?? []).filter(isProfile).map((link) => link.href),
                logoUrl: theme.brand?.logoUrl && /^\/[A-Za-z0-9._~\-/%]*$/.test(theme.brand.logoUrl) ? theme.brand.logoUrl : undefined,
                // 3.20 — Admin → Structured data, and the services for its offer catalogue.
                schema: siteSchema,
                services: catalogue.all.map((service) => ({ name: service.title, path: service.path })),
              }),
              // 3.18 — no search box to offer while the blog is switched off.
              website({ ...settings, searchPath: resolveBlog(theme.blog).off ? undefined : blogIndexPath(permalinks), inLanguage: locale }),
              siteSchema.navigation === false ? null : siteNavigation(navLinks),
            ])}
          />
        </div>
        </CaptchaProvider>
        </MessagesProvider>
        </LocaleLinksProvider>
      </body>
    </html>
  );
}

/** The notch's height per tier, as the space the first section leaves under it — only the tiers that were set. */
function notchSpace(height: { base?: number; laptop?: number; tablet?: number; mobile?: number }): React.CSSProperties | undefined {
  const out: Record<string, string> = {};
  for (const tier of ['base', 'laptop', 'tablet', 'mobile'] as const) {
    const px = height[tier];
    if (typeof px === 'number' && px >= 40 && px <= 160) out[`--he-ns-${tier}`] = `${px}px`;
  }
  return Object.keys(out).length ? (out as React.CSSProperties) : undefined;
}

/** 3.1 — the footer's head: the uploaded logo when chosen and there is one, nothing, or (unset) the mark as before. */
/** 3.29 — the wordmark asked for, or none: a picture with no address falls back to nothing rather than a broken image. */
async function footerWordmark(footer: ReturnType<typeof resolveChrome>['footer'], brand: Theme['brand']): Promise<FooterWordmark | undefined> {
  const common = { width: footer.wordmarkWidth, widthMobile: footer.wordmarkWidthMobile, crop: footer.wordmarkCrop, align: footer.wordmarkAlign, color: footer.wordmarkColor };
  if (footer.wordmark === 'name') return { ...common };
  const url = footer.wordmark === 'image' ? footer.wordmarkImage : footer.wordmark === 'logo' && brand?.logoType === 'image' ? brand.logoUrl : undefined;
  if (!url) return undefined;
  const shape = await mediaShape(url);
  return { ...common, image: { url, width: shape?.width, height: shape?.height } };
}

function footerLogo(footer: { logo: 'mark' | 'image' | 'none'; logoHeight?: number; logoHeightMobile?: number }, brand: Theme['brand']): FooterLogo {
  if (footer.logo === 'none') return { kind: 'none' };
  if (footer.logo === 'image' && brand?.logoType === 'image' && brand.logoUrl) {
    return { kind: 'image', url: brand.logoUrl, height: footer.logoHeight, heightMobile: footer.logoHeightMobile };
  }
  return { kind: 'mark' };
}
