'use client';

import { openCookieSettings } from '@/lib/consent';

export default function CookieSettingsLink({ className = 'hover:text-ink' }: { className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      Cookie settings
    </button>
  );
}
