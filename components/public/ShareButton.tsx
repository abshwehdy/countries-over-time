'use client';

import { useT } from '@/components/LangProvider';

import { useEffect, useRef, useState } from 'react';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

type Target = { key: string; label: string; href: (url: string, text: string, title: string) => string };

// Plain share links: no third-party scripts, no cookies.
const TARGETS: Target[] = [
  { key: 'whatsapp', label: 'WhatsApp', href: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t}\n${u}`)}` },
  { key: 'facebook', label: 'Facebook', href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { key: 'x', label: 'X (Twitter)', href: (u, t) => `https://x.com/intent/post?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  { key: 'telegram', label: 'Telegram', href: (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { key: 'linkedin', label: 'LinkedIn', href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { key: 'email', label: 'Email', href: (u, t, title) => `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
];

/** Records a share in analytics, only if the visitor accepted analytics cookies (dataLayer exists only then). */
function track(method: string, itemId: string) {
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer?.push({ event: 'share', method, content_type: 'event', item_id: itemId });
}

const ShareIcon = () => (
  <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13V3M6 6.5 10 2.5l4 4M4 10.5V16a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-5.5" />
  </svg>
);

/**
 * "Share" for an event. On phones it opens the device's own share sheet; elsewhere a small
 * menu: copy link, WhatsApp, Facebook, X, Telegram, LinkedIn, email.
 */
export default function ShareButton({ path, title, dateLabel, itemId }: { path: string; title: string; dateLabel: string; itemId: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const url = `${SITE || (typeof window !== 'undefined' ? window.location.origin : '')}${path}`;
  const L = useT().share;
  const text = L.text(title, dateLabel);

  useEffect(() => setCanNative(typeof navigator !== 'undefined' && typeof navigator.share === 'function'), []);

  useEffect(() => {
    if (!open) return;
    const onDown = (ev: MouseEvent) => { if (!wrap.current?.contains(ev.target as Node)) setOpen(false); };
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    wrap.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  async function nativeShare() {
    try {
      await navigator.share({ title: text, text, url });
      track('native', itemId);
    } catch { /* cancelled */ }
  }

  async function onClick() {
    // Touch devices: go straight to the system share sheet.
    if (canNative && window.matchMedia('(pointer: coarse)').matches) return nativeShare();
    setOpen((o) => !o);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    track('copy_link', itemId);
    setCopied(true);
    setTimeout(() => { setCopied(false); setOpen(false); }, 1400);
  }

  const item = 'flex w-full items-center gap-2 px-3 py-2 text-start text-sm text-ink hover:bg-tint focus:bg-tint focus:outline-none';

  return (
    <div ref={wrap} className="relative">
      <button ref={button} type="button" onClick={onClick} aria-haspopup="menu" aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-paper px-3 py-1 text-[13px] font-medium text-ink-soft hover:border-ink-mute hover:text-ink">
        <ShareIcon /> {L.share}
      </button>
      {open && (
        <div role="menu" aria-label={L.menu}
          className="absolute end-0 z-30 mt-2 w-52 overflow-hidden rounded-md border border-line bg-paper py-1 shadow-[0_8px_24px_rgba(26,28,30,0.12)]"
          onKeyDown={(ev) => {
            const items = Array.from(ev.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]'));
            const i = items.indexOf(document.activeElement as HTMLElement);
            if (ev.key === 'ArrowDown') { ev.preventDefault(); items[(i + 1) % items.length]?.focus(); }
            if (ev.key === 'ArrowUp') { ev.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
          }}>
          <button type="button" role="menuitem" onClick={copy} className={item}>
            {copied ? <span className="font-medium text-pine">{L.copied}</span> : L.copy}
          </button>
          <div className="my-1 border-t border-line" />
          {TARGETS.map((t) => (
            <a key={t.key} role="menuitem" href={t.href(url, text, title)} className={item}
              target={t.key === 'email' ? undefined : '_blank'} rel="noopener noreferrer"
              onClick={() => { track(t.key, itemId); setOpen(false); }}>
              {t.key === 'email' ? L.email : t.label}
            </a>
          ))}
          {canNative && (
            <>
              <div className="my-1 border-t border-line" />
              <button type="button" role="menuitem" onClick={() => { setOpen(false); nativeShare(); }} className={item}>{L.more}</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
