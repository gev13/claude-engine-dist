import 'server-only';
import { type AnyBlock, blockSchemas } from '@/lib/blocks';
import { localeConfig, splitLocale } from '@/lib/locales';
import { getSiteChat } from './chat';
import { getPopups } from './popups';
import { resolvePath } from './resolve';
import { expandSavedBlocks } from './savedBlocks';

type FormProps = ReturnType<(typeof blockSchemas)['form']['parse']>;

/** A form block with this id, anywhere in a list of blocks, including inside rows. */
function findIn(blocks: AnyBlock[], id: string): FormProps | null {
  for (const block of blocks) {
    if (block?.id === id && block.type === 'form') {
      const parsed = blockSchemas.form.safeParse(block.props ?? {});
      return parsed.success ? parsed.data : null;
    }
    if (block?.type === 'row') {
      for (const column of (block.props?.columns ?? []) as { blocks?: AnyBlock[] }[]) {
        const hit = findIn(column.blocks ?? [], id);
        if (hit) return hit;
      }
    }
  }
  return null;
}

/** 3.41 — the first form block in a list of blocks, inside rows too, with its id. */
function firstIn(blocks: AnyBlock[]): { id: string; form: FormProps } | null {
  for (const block of blocks) {
    if (block?.type === 'form') {
      const parsed = blockSchemas.form.safeParse(block.props ?? {});
      if (parsed.success) return { id: block.id, form: parsed.data };
    }
    if (block?.type === 'row') {
      for (const column of (block.props?.columns ?? []) as { blocks?: AnyBlock[] }[]) {
        const hit = firstIn(column.blocks ?? []);
        if (hit) return hit;
      }
    }
  }
  return null;
}

/**
 * 3.41 — the live chat's message form, as the guided conversation fills it:
 * the first form block among the widget's blocks, a synced saved block opened
 * up, in the page's language.
 */
export async function chatMessageForm(blocks: AnyBlock[], locale: string): Promise<{ id: string; form: FormProps } | null> {
  return firstIn(await expandSavedBlocks(blocks, locale));
}

/**
 * Whether a form id is the live chat's own message form, in the main language —
 * the only form a guided route may be added to (3.41).
 */
export async function isChatForm(id: string): Promise<boolean> {
  const chat = await getSiteChat();
  if (!chat.enabled || !chat.showMessage) return false;
  const found = findIn(await expandSavedBlocks(chat.blocks as unknown as AnyBlock[], localeConfig().defaultLocale), id);
  return found !== null;
}

/**
 * The form a submission claims to come from, as it is saved on the site:
 * on the published page or post at `path`, or in a popup. The server checks
 * answers against this, never against anything the browser sends about the
 * form.
 *
 * `path` is what the browser was showing, so it may carry a language prefix
 * and a trailing slash; both are taken off, and the address is resolved the
 * way the site resolves it — which is how a form inside a post's blocks is
 * found (2.13), wherever the permalinks put that post.
 */
export async function findForm(path: string, id: string): Promise<FormProps | null> {
  const { locale, rest } = splitLocale(path.split('?')[0] ?? '/', localeConfig());
  const resolved = await resolvePath(rest, locale);
  const blocks =
    resolved?.kind === 'page'
      ? resolved.page.blocks
      : resolved?.kind === 'post' && resolved.post.layout !== 'body'
        ? resolved.post.blocks
        : resolved?.kind === 'blogIndex'
          ? (resolved.page?.blocks ?? [])
          : [];
  // A form inside a synced saved block is on the page too (2.15).
  const onPage = findIn(await expandSavedBlocks(blocks, locale), id);
  if (onPage) return onPage;
  for (const popup of await getPopups()) {
    const hit = findIn(await expandSavedBlocks(popup.blocks as unknown as AnyBlock[], locale), id);
    if (hit) return hit;
  }
  /* 3.40 — the live chat's "send us a message", in the language the page was
     in: a translated choice must be checked against its translated options. A
     widget switched off takes no messages. */
  const chat = await getSiteChat(locale);
  if (chat.enabled && chat.showMessage) {
    const hit = findIn(await expandSavedBlocks(chat.blocks as unknown as AnyBlock[], locale), id);
    if (hit) return hit;
  }
  return null;
}
