import type { Metadata } from 'next';
import { ToastProvider } from '@/components/admin/useToast';
import { PagesList } from './PagesList';
import { listLanguages } from '@/lib/admin/listLanguages';
import { localeConfig } from '@/lib/locales';

export const metadata: Metadata = { title: 'Pages' };
export const dynamic = 'force-dynamic';

export default function PagesScreen() {
  return (
    <ToastProvider>
      <PagesList languages={listLanguages(localeConfig())} />
    </ToastProvider>
  );
}
