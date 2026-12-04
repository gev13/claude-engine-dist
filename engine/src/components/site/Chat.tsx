import { BlockRenderer } from '@/components/blocks/Renderer';
import type { AnyBlock } from '@/lib/blocks';
import { type Chat as ChatSettings, chatHasContent, chatHasHome } from '@/lib/chat';
import type { GuideForm } from '@/lib/chatGuide';
import { type Messages, messageReader } from '@/lib/messages';
import { ChatLoader as ChatShell } from './ChatLoader';
import { Icon } from './icons';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat widget (3.40) — the server half
   ───────────────────────────────────────────────────────────────────────────
   Rendered by the site layout only when switched on and holding something to
   show, so a site that has not turned it on carries none of its markup or
   script. The page carries the launcher, the title and the message form;
   the services and questions are loaded by the browser half when somebody
   first reaches for the launcher (`/api/chat`, lib/chat.ts says why).
   ═══════════════════════════════════════════════════════════════════════════ */

export function Chat({
  chat,
  messages,
  locale,
  defaultLocale,
  guideForm = null,
}: {
  chat: ChatSettings;
  messages: Messages;
  locale: string;
  defaultLocale: string;
  /** 3.41 — the message form as the guided conversation fills it (the layout finds it: it may be a saved block). */
  guideForm?: GuideForm | null;
}) {
  if (!chat.enabled || !chatHasContent(chat)) return null;
  const t = messageReader(messages);
  const word = (own: string, key: Parameters<typeof t>[0]) => (own.trim() !== '' ? own : t(key));
  const message = chat.showMessage && chat.blocks.length > 0;

  const style: Record<string, string> = {
    '--he-chat-x': `${chat.offsetX}px`,
    '--he-chat-y': `${chat.offsetY}px`,
  };
  // Each colour is checked by the schema (isColor) before it gets here; unset leaves the theme's.
  if (chat.accent) style['--he-chat-accent'] = chat.accent;
  if (chat.accentText) style['--he-chat-on-accent'] = chat.accentText;
  if (chat.background) style['--he-chat-bg'] = chat.background;
  if (chat.text) style['--he-chat-fg'] = chat.text;

  /* 3.41 — the guided conversation. Without a form it still guides; it just
     has nothing to send, so it offers no way to write. */
  const guided = chat.flow === 'guided';
  const guide = guided
    ? {
        form: message ? guideForm : null,
        greeting: chat.texts.greeting || null,
        words: {
          askName: word(chat.texts.askName, 'chat.askName'),
          askEmail: word(chat.texts.askEmail, 'chat.askEmail'),
          badEmail: t('chat.badEmail'),
          askTopic: word(chat.texts.askTopic, 'chat.askTopic'),
          servicesIn: t('chat.servicesIn'),
          otherTopic: word(chat.texts.otherTopic, 'chat.otherTopic'),
          otherService: word(chat.texts.otherService, 'chat.otherService'),
          notSure: word(chat.texts.notSure, 'chat.notSure'),
          quote: word(chat.texts.quote, 'chat.quote'),
          openPage: t('chat.openPage'),
          serviceFaq: t('chat.serviceFaq'),
          pickQuestion: t('chat.pickQuestion'),
          ownQuestion: t('chat.ownQuestion'),
          askQuote: word(chat.texts.askQuote, 'chat.askQuote'),
          askQuestion: word(chat.texts.askQuestion, 'chat.askQuestion'),
          askOther: word(chat.texts.askOther, 'chat.askOther'),
          typeName: t('chat.typeName'),
          typeEmail: t('chat.typeEmail'),
          typeMessage: t('chat.typeMessage'),
          send: t('chat.send'),
          sending: t('form.sending'),
          sendFailed: t('form.error'),
          required: t('form.required'),
          captchaRequired: t('captcha.required'),
          sent: word(chat.texts.sent, 'chat.sent'),
          again: t('chat.again'),
          startOver: t('chat.startOver'),
          back: t('chat.back'),
          you: t('chat.you'),
        },
      }
    : null;

  const icon = chat.icon === 'question' ? <Icon.Question size={24} /> : chat.icon === 'mail' ? <Icon.Mail size={24} /> : <Icon.Chat size={24} />;

  return (
    <ChatShell
      settings={{ pages: chat.pages, paths: chat.paths, devices: chat.devices, position: chat.position }}
      localePrefix={locale === defaultLocale ? '' : `/${locale}`}
      contentUrl={chatHasHome(chat) ? `/api/chat?locale=${encodeURIComponent(locale)}` : null}
      scheme={chat.scheme}
      style={style}
      icon={icon}
      showLabel={chat.showLabel}
      words={{
        open: word(chat.texts.launcher, 'chat.open'),
        close: t('chat.close'),
        back: t('chat.back'),
        title: word(chat.texts.title, 'chat.title'),
        messagePrompt: word(chat.texts.messagePrompt, 'chat.messagePrompt'),
        messageButton: word(chat.texts.messageButton, 'chat.messageButton'),
        messageTitle: word(chat.texts.messageTitle, 'chat.messageTitle'),
        loading: t('chat.loading'),
        failed: t('chat.failed'),
        retry: t('chat.retry'),
        search: t('chat.search'),
        noMatch: t('chat.noMatch'),
      }}
      greeting={guided ? null : chat.texts.greeting || null}
      guide={guide}
      message={message ? <BlockRenderer blocks={chat.blocks as unknown as AnyBlock[]} locale={locale} /> : null}
    />
  );
}
