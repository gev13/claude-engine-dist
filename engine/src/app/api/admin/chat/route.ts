import { z } from 'zod';
import { badRequest, handle, ok, readJson } from '@/server/api/respond';
import { requireUser } from '@/server/api/guard';
import { audit } from '@/server/auth/audit';
import { clientIp } from '@/server/auth/rateLimit';
import { revalidateEverything } from '@/server/content/revalidate';
import { recordUsage } from '@/server/content/savedBlocks';
import { getChat } from '@/server/content/chat';
import { type AnyBlock, collectInvalidBlocks } from '@/lib/blocks';
import { CHAT_SETTING_KEY, chatSchema } from '@/lib/chat';
import { db } from '@/server/db';
import { settings } from '@/server/db/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The live chat widget (3.40).
 *
 * One row, replaced whole, like the cookie notice beside it — and under the
 * same `popups:*` permission: it is chrome that appears over every page, so
 * it belongs to whoever owns the site's look. The message blocks are checked
 * the way a popup's are, so the widget cannot save with a form that would
 * vanish from the site. The main language only; other languages' words are
 * Site translations.
 */
export async function GET(request: Request) {
  return handle(async () => {
    const guard = await requireUser(request, 'popups:read');
    if (!guard.ok) return guard.response;
    return ok({ chat: await getChat() });
  });
}

export async function PUT(request: Request) {
  return handle(async () => {
    const guard = await requireUser(request, 'popups:write');
    if (!guard.ok) return guard.response;

    const parsed = await readJson(request, z.object({ chat: chatSchema }));
    if (!parsed.ok) return parsed.response;
    const { chat } = parsed.data;

    const problems = collectInvalidBlocks(chat.blocks as unknown as AnyBlock[]);
    if (problems.length > 0) return badRequest('A block under “Send us a message” is not complete yet.', problems);

    await db
      .insert(settings)
      .values({ key: CHAT_SETTING_KEY, value: chat, updatedById: guard.user.id })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: chat, updatedById: guard.user.id, updatedAt: new Date() },
      });

    await audit({
      actorId: guard.user.id,
      actorEmail: guard.user.email,
      action: 'chat.update',
      targetType: 'settings',
      targetId: CHAT_SETTING_KEY,
      summary: `Updated the live chat (${chat.enabled ? 'switched on' : 'switched off'}; ${chat.services.length} services, ${chat.faq.length} questions)`,
      ip: clientIp(request.headers),
    });

    // Which saved blocks the message area uses (2.15).
    await recordUsage('chat', CHAT_SETTING_KEY, chat.blocks as unknown as AnyBlock[]);

    // It renders in the shared layout, and findForm reads it: every page is now stale.
    revalidateEverything();
    return ok({ chat });
  });
}
