'use client';

import { useT } from '@/components/LangProvider';

import { openCookieSettings } from '@/lib/consent';

export default function CookieSettingsLink({ className = 'hover:text-ink' }: { className?: string }) {
  const L = useT();
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      {L.cookie.settings}
    </button>
  );
}
