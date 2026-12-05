import LogoMark from '@/components/LogoMark';
import { SITE_NAME } from '@/lib/site';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** The top of a printed page: logo, name and the page's address. Printing only. */
export default function PrintMasthead({ path }: { path: string }) {
  return (
    <div className="mb-6 hidden items-center justify-between gap-4 border-b border-line pb-3 print:flex">
      <span className="flex items-center gap-2 font-serif text-[15pt] font-medium text-ink">
        <LogoMark size={26} />
        {SITE_NAME}
      </span>
      <span className="text-right text-[8.5pt] text-ink-mute">{SITE.replace(/^https?:\/\//, '')}{path}</span>
    </div>
  );
}
