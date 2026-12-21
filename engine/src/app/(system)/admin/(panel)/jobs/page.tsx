import type { Metadata } from 'next';
import { ToastProvider } from '@/components/admin/useToast';
import { JobsList } from './JobsList';
import { listLanguages } from '@/lib/admin/listLanguages';
import { localeConfig } from '@/lib/locales';

export const metadata: Metadata = { title: 'Roles' };
export const dynamic = 'force-dynamic';

export default function JobsScreen() {
  return (
    <ToastProvider>
      <JobsList languages={listLanguages(localeConfig())} />
    </ToastProvider>
  );
}
