import { BlockRenderer } from '@/components/blocks/Renderer';
import type { AnyBlock } from '@/lib/blocks';
import { type Chat as ChatSettings, chatHasContent, chatHasHome } from '@/lib/chat';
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

export function Chat({ chat, messages, locale, defaultLocale }: { chat: ChatSettings; messages: Messages; locale: string; defaultLocale: string }) {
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
      greeting={chat.texts.greeting || null}
      message={message ? <BlockRenderer blocks={chat.blocks as unknown as AnyBlock[]} locale={locale} /> : null}
    />
  );
}
