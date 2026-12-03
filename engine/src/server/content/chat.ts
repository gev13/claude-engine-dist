import 'server-only';
import { inArray } from 'drizzle-orm';
import { CHAT_SETTING_KEY, type Chat, resolveChat, translateChat } from '@/lib/chat';
import { localeConfig, type Locale } from '@/lib/locales';
import { db } from '@/server/db';
import { settings } from '@/server/db/schema';
import { localeKey } from './localisedSettings';

/**
 * The live chat widget, in a language: the main language's row with that
 * language's words laid over it (lib/chat.ts). Never throws — a missing row,
 * a malformed one or an unreachable database all mean "switched off", so the
 * widget can never take a page down.
 */
export async function getChat(locale?: Locale): Promise<Chat> {
  const config = localeConfig();
  const wanted = locale ?? config.defaultLocale;
  const translatedKey = localeKey(CHAT_SETTING_KEY, wanted, config.defaultLocale);
  try {
    const rows = await db
      .select()
      .from(settings)
      .where(inArray(settings.key, translatedKey === CHAT_SETTING_KEY ? [CHAT_SETTING_KEY] : [CHAT_SETTING_KEY, translatedKey]));
    const chat = resolveChat(rows.find((row) => row.key === CHAT_SETTING_KEY)?.value);
    if (translatedKey === CHAT_SETTING_KEY) return chat;
    return translateChat(chat, rows.find((row) => row.key === translatedKey)?.value);
  } catch {
    return resolveChat(undefined);
  }
}

/** 3.40 — the Settings switch (Settings → Features) that gives a site the live chat at all. Off unless set; never throws. */
export const LIVE_CHAT_FEATURE_KEY = 'features.liveChat';

export async function liveChatFeatureOn(): Promise<boolean> {
  try {
    const rows = await db.select().from(settings).where(inArray(settings.key, [LIVE_CHAT_FEATURE_KEY]));
    return rows[0]?.value === true;
  } catch {
    return false;
  }
}

/**
 * The widget as the public site sees it: `getChat`, switched off whole while
 * the site has not been given the feature in Settings. The admin reads
 * `getChat` itself, so what it saves is never rewritten by the switch.
 */
export async function getSiteChat(locale?: Locale): Promise<Chat> {
  if (!(await liveChatFeatureOn())) return resolveChat(undefined);
  return getChat(locale);
}

/** The stored translation of one language, as the Site translations screen edits it. */
export async function getChatTranslation(locale: Locale): Promise<Record<string, string>> {
  const config = localeConfig();
  const key = localeKey(CHAT_SETTING_KEY, locale, config.defaultLocale);
  try {
    const rows = await db.select().from(settings).where(inArray(settings.key, [key]));
    const value = rows[0]?.value as { strings?: Record<string, unknown> } | undefined;
    const out: Record<string, string> = {};
    for (const [path, text] of Object.entries(value?.strings ?? {})) if (typeof text === 'string') out[path] = text;
    return out;
  } catch {
    return {};
  }
}
