'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/LangProvider';
import { otdFileName, renderOtdCard, type OtdCardInput } from '@/lib/otd-card';

/** True on phones (not tablets or computers): iPhone, or Android with "Mobile" in its user agent. */
function isPhone() {
  const ua = navigator.userAgent;
  return /iPhone|iPod/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua)) || /Windows Phone|IEMobile/.test(ua);
}

/**
 * "Share as an image" for On this day: draws a story (9:16) or post (4:5) graphic and opens the
 * phone's share sheet with it (Instagram, WhatsApp…). Shown on phones only; the team gets the
 * same images on any device in Dashboard → Social graphics.
 */
export default function OtdShare({ card, monthNumber }: { card: Omit<OtdCardInput, 'format'>; monthNumber: number }) {
  const L = useT().otd;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Decided after loading, in the browser, so the server-drawn page is the same for everyone.
  const [phone, setPhone] = useState(false);
  useEffect(() => { setPhone(isPhone()); }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  const make = async (format: 'story' | 'post') => {
    setBusy(format); setNote(null);
    try {
      const input = { ...card, format };
      const blob = await renderOtdCard(input);
      const file = new File([blob], otdFileName(input, monthNumber), { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer?.push({ event: 'share', method: `otd_${format}`, content_type: 'on_this_day' });
      if (nav.canShare?.({ files: [file] })) {
        try { await nav.share({ files: [file] }); } catch { /* closed the share sheet */ }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        setNote(L.downloaded);
      }
      setOpen(false);
    } catch { setNote(L.failed); } finally { setBusy(null); }
  };

  const option = (format: 'story' | 'post', label: string, hint: string, shape: string) => (
    <button type="button" role="menuitem" onClick={() => make(format)} disabled={!!busy}
      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start hover:bg-tint disabled:opacity-60">
      <span aria-hidden="true" className={`shrink-0 rounded-[3px] border-2 border-ink-soft ${shape}`} />
      <span>
        <span className="block text-sm font-medium text-ink">{busy === format ? L.making : label}</span>
        <span className="block text-xs text-ink-mute">{hint}</span>
      </span>
    </button>
  );

  if (!phone) return null;
  return (
    <div ref={box} className="relative mt-4 inline-block print:hidden">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="btn-ghost !px-3 !py-1.5 !text-[13px]">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="me-1.5">
          <rect x="3" y="3" width="14" height="14" rx="2" /><circle cx="7.5" cy="7.5" r="1.5" /><path d="m17 13-4-4-7 8" />
        </svg>
        {L.shareImage}
      </button>
      {open && (
        <div role="menu" className="absolute start-0 top-full z-20 mt-1.5 w-64 rounded-lg border border-line bg-paper p-1.5 shadow-lg">
          {option('story', L.story, L.storyHint, 'h-6 w-[14px]')}
          {option('post', L.post, L.postHint, 'h-5 w-4')}
        </div>
      )}
      {note && <p role="status" className="mt-2 text-xs text-ink-mute">{note}</p>}
    </div>
  );
}
