'use client';

import { SITE } from '@/site.config';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/LangProvider';
import { otdFileName, renderOtdCard, type OtdCardInput } from '@/lib/otd-card';

/** True on phones (not tablets or computers): iPhone, or Android with "Mobile" in its user agent. */
function isPhone() {
  const ua = navigator.userAgent;
  return /iPhone|iPod/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua)) || /Windows Phone|IEMobile/.test(ua);
}

/**
 * Share for On this day.
 * Phones: a menu to share a story (9:16) or post (4:5) image through the phone's share sheet.
 * Computers and tablets: a panel with the post image and its text, to share, copy, download,
 * or open X, Facebook, LinkedIn, WhatsApp or Telegram with the text and link filled in.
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

  // `pick`: for a story, which event it shows (a story has room for one).
  const make = async (format: 'story' | 'post', pick = 0) => {
    const key = format === 'story' ? `story-${pick}` : format;
    setBusy(key); setNote(null);
    try {
      const input = { ...card, format, items: format === 'story' ? [card.items[pick]] : card.items };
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
  // Several events on this day: one story per event, each listed by year and title.
  const storyChoices = card.items.length > 1 && (
    <div role="group" aria-label={L.storyEach} className="pb-1">
      <p className="flex items-center gap-3 px-3 pb-1 pt-2 text-xs text-ink-mute">
        <span aria-hidden="true" className="h-6 w-[14px] shrink-0 rounded-[3px] border-2 border-ink-soft" />
        <span><span className="block text-sm font-medium text-ink">{L.storyEach}</span>{L.storyHint}</span>
      </p>
      {card.items.map((it, i) => (
        <button key={`${it.year}-${i}`} type="button" role="menuitem" onClick={() => make('story', i)} disabled={!!busy}
          className="flex w-full items-baseline gap-2 rounded-md py-2 pe-3 ps-[2.6rem] text-start hover:bg-tint disabled:opacity-60">
          <span className="shrink-0 text-sm font-medium tabular-nums text-oxblood"><bdi dir="ltr">{it.year}</bdi></span>
          <span className="line-clamp-2 min-w-0 text-[13px] leading-snug text-ink">{busy === `story-${i}` ? L.making : it.title}</span>
        </button>
      ))}
    </div>
  );

  // ---- Computers and tablets: a panel with the post image, its text, and ways to post it.
  const [preview, setPreview] = useState<{ url: string; blob: Blob } | null>(null);
  const [canNative, setCanNative] = useState(false);
  const items = card.items.slice(0, 3);
  const main = items[0];
  const text = `${L.postText(`${card.day} ${card.month}`, items.map((i) => `${i.year}: ${i.title}`))}`;
  const tags = SITE.hashtags[card.lang].slice(0, 2).join(' ');
  const full = `${text}\n\n${main?.href ?? ''}\n\n${tags}`;

  useEffect(() => {
    if (phone || !open || preview) return;
    let alive = true;
    renderOtdCard({ ...card, format: 'post' }).then((blob) => {
      if (!alive) return;
      setPreview({ url: URL.createObjectURL(blob), blob });
      const file = new File([blob], otdFileName({ ...card, format: 'post' }, monthNumber), { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      setCanNative(!!nav.canShare?.({ files: [file], text: full }));
    }).catch(() => alive && setNote(L.failed));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, phone]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const flash = (msg: string) => { setNote(msg); setTimeout(() => setNote((n) => (n === msg ? null : n)), 2500); };
  const track = (method: string) => (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: 'share', method, content_type: 'on_this_day' });
  const fileOf = (b: Blob) => new File([b], otdFileName({ ...card, format: 'post' }, monthNumber), { type: 'image/png' });

  const shareNative = async () => {
    if (!preview) return;
    track('otd_native');
    try { await navigator.share({ files: [fileOf(preview.blob)], text: full }); } catch { /* closed */ }
  };
  const copyImage = async () => {
    if (!preview) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': preview.blob })]);
      track('otd_copy_image'); flash(L.imageCopied);
    } catch { download(); }
  };
  const download = () => {
    if (!preview) return;
    const a = document.createElement('a');
    a.href = preview.url; a.download = fileOf(preview.blob).name; document.body.appendChild(a); a.click(); a.remove();
    track('otd_download'); flash(L.downloaded);
  };
  const copyText = async () => {
    try { await navigator.clipboard.writeText(full); track('otd_copy_text'); flash(L.textCopied); } catch { /* not allowed */ }
  };
  const link = main?.href ?? '';
  const targets = [
    { k: 'X', href: `https://x.com/intent/post?text=${encodeURIComponent(`${text}\n\n${tags}`)}&url=${encodeURIComponent(link)}` },
    { k: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}` },
    { k: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}` },
    { k: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(full)}` },
    { k: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}` },
  ];
  const chip = 'rounded-md border border-sand-300 px-2.5 py-1.5 text-[13px] font-medium text-ink hover:bg-tint disabled:opacity-50';

  const roundButton = (
    <button type="button" aria-haspopup={phone ? 'menu' : 'dialog'} aria-expanded={open} aria-label={phone ? L.shareImage : L.shareDay} title={phone ? L.shareImage : L.shareDay} onClick={() => setOpen((o) => !o)}
      className={`flex h-11 w-11 items-center justify-center rounded-full border text-ink-soft transition-colors ${open ? 'border-ink bg-ink text-paper' : 'border-sand-300 hover:bg-tint hover:text-ink'}`}>
      <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 12.5V3M6.5 6 10 2.5 13.5 6M4.5 9.5v6A1.5 1.5 0 0 0 6 17h8a1.5 1.5 0 0 0 1.5-1.5v-6" />
      </svg>
    </button>
  );

  if (!phone) return (
    <div ref={box} className="relative shrink-0 print:hidden">
      {roundButton}
      {open && (
        <div role="dialog" aria-label={L.shareDay} className="absolute end-0 top-full z-20 mt-2 w-[22rem] md:end-auto md:start-0 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-paper p-4 shadow-lg">
          <p className="text-[13px] font-semibold text-ink">{L.shareDay}</p>
          <div className="mt-3 flex gap-3">
            <div className="aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-md border border-line bg-tint">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview ? <img src={preview.url} alt={L.previewAlt} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-[11px] text-ink-mute">{L.making}</span>}
            </div>
            <p className="line-clamp-[9] min-w-0 whitespace-pre-line text-[13px] leading-snug text-ink-soft">{text}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {canNative && <button type="button" className={`${chip} !border-ink bg-ink !text-paper hover:!bg-ink/90`} disabled={!preview} onClick={shareNative}>{L.shareNative}</button>}
            <button type="button" className={chip} disabled={!preview} onClick={copyImage}>{L.copyImage}</button>
            <button type="button" className={chip} disabled={!preview} onClick={download}>{L.download}</button>
            <button type="button" className={chip} onClick={copyText}>{L.copyText}</button>
          </div>
          <p className="mt-3 text-[12px] text-ink-mute">{L.postTo}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5" dir="ltr">
            {targets.map((t) => <a key={t.k} href={t.href} target="_blank" rel="noopener" onClick={() => track(`otd_${t.k.toLowerCase()}`)} className={chip}>{t.k}</a>)}
          </div>
          <p className="mt-3 text-[11.5px] leading-snug text-ink-mute">{L.desktopHint}</p>
          {note && <p role="status" className="mt-2 text-xs font-medium text-pine">{note}</p>}
        </div>
      )}
    </div>
  );

  return (
    <div ref={box} className="relative shrink-0 print:hidden">
      {roundButton}
      {open && (
        <div role="menu" aria-label={L.shareImage} className={`absolute end-0 top-full z-20 mt-2 ${card.items.length > 1 ? 'w-72' : 'w-60'} max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-paper p-1.5 shadow-lg`}>
          <p className="px-3 pb-1 pt-1.5 text-[12px] font-medium text-ink-mute">{L.shareImage}</p>
          {storyChoices || option('story', L.story, L.storyHint, 'h-6 w-[14px]')}
          {option('post', L.post, L.postHint, 'h-5 w-4')}
        </div>
      )}
      {note && <p role="status" className="absolute end-0 top-full mt-2 w-48 text-end text-xs text-ink-mute">{note}</p>}
    </div>
  );
}
