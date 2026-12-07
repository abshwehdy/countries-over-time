'use client';

import { useT } from '@/components/LangProvider';

/** Opens the browser's print dialog, where "Save as PDF" is also offered. */
export default function PrintButton({ label, className }: { label?: string; className?: string }) {
  const L = useT();
  return (
    <button type="button" onClick={() => window.print()} title={L.printTitle}
      className={className ?? 'inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-paper px-3 py-1 text-[13px] font-medium text-ink-soft hover:border-ink-mute hover:text-ink'}>
      <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M5.5 7.5V2.5h9v5M5.5 14.5h-2a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-2" />
        <path d="M5.5 11.5h9v6h-9z" />
      </svg>
      {label ?? L.print}
    </button>
  );
}
