import { NextResponse } from 'next/server';
import { chatHasHome, chatPanelData } from '@/lib/chat';
import { localeConfig } from '@/lib/locales';
import { messageReader } from '@/lib/messages';
import { clientIp } from '@/server/auth/rateLimit';
import { getSiteChat } from '@/server/content/chat';
import { getMessages } from '@/server/content/messages';
import { refuseIfBlocked } from '@/server/security/guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* ═══════════════════════════════════════════════════════════════════════════
   The live chat's services and questions (3.40)
   ───────────────────────────────────────────────────────────────────────────
   Public and read-only: what the panel shows, in one language, and nothing
   else — no settings, no form, nothing the open panel would not print. It
   answers 404 while the widget is switched off. The language is checked
   against the site's own list, so the query cannot name a settings key.
   Loaded by the browser the first time somebody reaches for the launcher.
   ═══════════════════════════════════════════════════════════════════════════ */

export async function GET(request: Request) {
  const blocked = await refuseIfBlocked(clientIp(request.headers));
  if (blocked) return blocked;

  const config = localeConfig();
  const asked = new URL(request.url).searchParams.get('locale') ?? config.defaultLocale;
  if (!config.locales.includes(asked)) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  const [chat, messages] = await Promise.all([getSiteChat(asked), getMessages(asked)]);
  if (!chat.enabled || !chatHasHome(chat)) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  const t = messageReader(messages);
  const data = chatPanelData(chat, { services: t('chat.services'), faq: t('chat.faq'), learnMore: t('chat.learnMore') });
  // As the pages: the browser asks again each time, a shared cache may keep it five minutes.
  return NextResponse.json(data, { headers: { 'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=60' } });
}
