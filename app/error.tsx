'use client';

// Shown when a page fails while loading (for example, the database does not answer).
// The site header and footer are left out on purpose: they may be what failed.
import Link from 'next/link';
import { useEffect } from 'react';
import { useLang, useT } from '@/components/LangProvider';
import { lp } from '@/lib/i18n';
import { CONTACT_EMAIL } from '@/lib/site';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = useLang();
  const E = useT().errors;
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-[680px] flex-col justify-center px-4 py-16 sm:px-6">
      <Link href={lp(lang, '/')} className="font-serif text-xl font-medium text-ink">{useT().siteName}</Link>
      <p className="eyebrow mt-10">{E.errorEyebrow}</p>
      <h1 className="mt-2 font-serif text-[34px] font-medium leading-tight sm:text-[44px]">{E.errorTitle}</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">{E.errorText}</p>
      <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button onClick={reset} className="btn-primary">{E.retry}</button>
        <Link href={lp(lang, '/')} className="font-medium text-oxblood underline underline-offset-2">{E.goTimeline}</Link>
      </p>
      <p className="mt-10 text-sm text-ink-mute">
        {E.stillBroken}{' '}
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Error on the site${error.digest ? ` (${error.digest})` : ''}`)}`} className="text-oxblood underline underline-offset-2">{E.reportLink}</a>
        {error.digest && <span dir="ltr"> · {E.reference}: <code className="text-xs">{error.digest}</code></span>}
      </p>
    </main>
  );
}
