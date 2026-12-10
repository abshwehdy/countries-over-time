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
    <div ref={box} className="relative shrink-0 print:hidden">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={L.shareImage} title={L.shareImage} onClick={() => setOpen((o) => !o)}
        className={`flex h-11 w-11 items-center justify-center rounded-full border text-ink-soft transition-colors ${open ? 'border-ink bg-ink text-paper' : 'border-sand-300 hover:bg-tint hover:text-ink'}`}>
        <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 12.5V3M6.5 6 10 2.5 13.5 6M4.5 9.5v6A1.5 1.5 0 0 0 6 17h8a1.5 1.5 0 0 0 1.5-1.5v-6" />
        </svg>
      </button>
      {open && (
        <div role="menu" aria-label={L.shareImage} className="absolute end-0 top-full z-20 mt-2 w-60 rounded-xl border border-line bg-paper p-1.5 shadow-lg">
          <p className="px-3 pb-1 pt-1.5 text-[12px] font-medium text-ink-mute">{L.shareImage}</p>
          {option('story', L.story, L.storyHint, 'h-6 w-[14px]')}
          {option('post', L.post, L.postHint, 'h-5 w-4')}
        </div>
      )}
      {note && <p role="status" className="absolute end-0 top-full mt-2 w-48 text-end text-xs text-ink-mute">{note}</p>}
    </div>
  );
}
