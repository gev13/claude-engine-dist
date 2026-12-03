import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ToastProvider } from '@/components/admin/useToast';
import { getSessionUser } from '@/server/auth/session';
import { can } from '@/server/auth/rbac';
import { liveChatFeatureOn } from '@/server/content/chat';
import { ChatScreen, ChatSwitchedOff } from './ChatScreen';

export const metadata: Metadata = { title: 'Live chat' };
export const dynamic = 'force-dynamic';

/**
 * Gated on `popups:*`, like the cookie notice: the widget is chrome over
 * every page, owned by whoever owns the site's look. `:read` opens it
 * read-only, `:write` changes it; the sidebar offers it only to the latter.
 */
export default async function ChatPage() {
  const user = await getSessionUser();
  if (!user) redirect('/admin/login');
  if (!can(user, 'popups:read')) redirect('/admin');

  // 3.40 — a site without the feature (Settings → Features) gets an explanation, not the editor.
  if (!(await liveChatFeatureOn())) return <ChatSwitchedOff canSwitch={can(user, 'settings:write')} />;

  return (
    <ToastProvider>
      <ChatScreen canWrite={can(user, 'popups:write')} />
    </ToastProvider>
  );
}
