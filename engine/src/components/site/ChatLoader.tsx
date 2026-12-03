'use client';

import dynamic from 'next/dynamic';

/**
 * The live chat's browser half as its own chunk (3.40). `next/dynamic` only
 * splits a bundle when it is called from a client component, so this file
 * holds nothing but the import: the layout's script carries these few lines,
 * and the widget itself is fetched only on a page that renders it — a site
 * with the widget switched off downloads none of it. Still rendered on the
 * server, so the launcher is in the HTML before any script runs.
 */
export const ChatLoader = dynamic(() => import('./ChatShell').then((m) => m.ChatShell));
