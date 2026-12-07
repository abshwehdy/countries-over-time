'use client';

import { useLang } from '@/components/LangProvider';
import { lp, t } from '@/lib/i18n';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OPEN_SETTINGS_EVENT, getConsent, setConsent } from '@/lib/consent';

/** Shown until the visitor chooses; reopened from "Cookie settings". Hidden on admin pages. */
export default function CookieBanner({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const lang = useLang();
  const L = t(lang).cookie;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (getConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, [enabled]);

  if (!enabled || !open || pathname?.startsWith('/admin') || pathname === '/embed') return null;

  const choose = (v: 'granted' | 'denied') => {
    setConsent(v);
    setOpen(false);
  };

  return (
    <div role="dialog" aria-live="polite" aria-label={L.label}
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-6 print:hidden">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-xl border border-sand-300 bg-paper p-4 shadow-[0_8px_30px_rgba(20,20,20,0.12)] sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <p className="flex-1 text-sm leading-relaxed text-ink-soft">
          {L.text} <Link href={lp(lang, '/about#privacy')} className="text-ink underline underline-offset-2">{L.privacy}</Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={() => choose('denied')}>{L.decline}</button>
          <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={() => choose('granted')}>{L.accept}</button>
        </div>
      </div>
    </div>
  );
}
