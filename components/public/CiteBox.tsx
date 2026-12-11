'use client';

import { SITE } from '@/site.config';
import { useT } from '@/components/LangProvider';

import { useEffect, useRef, useState } from 'react';
import { CITE_FORMATS, cite, type CiteFormat, type CiteSource } from '@/lib/cite';

const KEY = 'lot_cite_format';
const OPEN_EVENT = 'lot:open-cite';

const QuoteIcon = () => (
  <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="currentColor">
    <path d="M4 15.5c-.6 0-1-.4-1-1v-3.3C3 8 4.6 5.6 7.3 4.6l.5 1.2C6.3 6.5 5.4 7.7 5.2 9.3H7c.6 0 1 .4 1 1v4.2c0 .6-.4 1-1 1H4Zm8 0c-.6 0-1-.4-1-1v-3.3c0-3.2 1.6-5.6 4.3-6.6l.5 1.2c-1.5.7-2.4 1.9-2.6 3.5H15c.6 0 1 .4 1 1v4.2c0 .6-.4 1-1 1h-3Z" />
  </svg>
);

/** "Cite" in the entry's action row: opens the citation panel lower on the page. */
export function CiteButton() {
  const L = useT().cite;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-paper px-3 py-1 text-[13px] font-medium text-ink-soft hover:border-ink-mute hover:text-ink">
      <QuoteIcon />{L.button}
    </button>
  );
}

/**
 * "How to cite this entry": Chicago, APA, MLA, Harvard, BibTeX and RIS, with copy and download.
 * Folded behind a "Cite this entry" button until a reader asks for it.
 */
export default function CiteBox({ source }: { source: CiteSource }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const [fmt, setFmt] = useState<CiteFormat>('chicago');
  const [copied, setCopied] = useState(false);
  const L = useT().cite;

  // Remember the reader's preferred style in this browser.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as CiteFormat | null;
      if (saved && CITE_FORMATS.some((f) => f.id === saved)) setFmt(saved);
    } catch { /* ignore */ }
  }, []);
  // The "Cite" button at the top of the entry opens the panel and brings it into view.
  useEffect(() => {
    const show = () => {
      setOpen(true);
      requestAnimationFrame(() => {
        panel.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        panel.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus({ preventScroll: true });
      });
    };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);
  const choose = (f: CiteFormat) => {
    setFmt(f); setCopied(false);
    try { localStorage.setItem(KEY, f); } catch { /* ignore */ }
  };

  const text = cite(fmt, source);
  const isCode = fmt === 'bibtex' || fmt === 'ris';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  };

  const download = () => {
    const ext = fmt === 'ris' ? 'ris' : 'bib';
    const blob = new Blob([text], { type: fmt === 'ris' ? 'application/x-research-info-systems' : 'application/x-bibtex' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${SITE.fileSlug}-${source.key}.${ext}`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  if (!open) return (
    <div className="mt-8 print:hidden">
      <button type="button" aria-expanded={false} aria-controls="cite-panel" onClick={() => setOpen(true)}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-sand-300 bg-paper px-4 py-1.5 text-sm font-medium text-ink-soft hover:border-ink-mute hover:text-ink">
        <QuoteIcon />{L.open}<span aria-hidden="true" className="text-xs">▾</span>
      </button>
    </div>
  );

  return (
    <section ref={panel} id="cite-panel" className="mt-8 rounded-lg border border-line bg-tint p-4 print:hidden" aria-labelledby="cite-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="cite-h" className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink-soft"><QuoteIcon />{L.title}</h3>
        <div className="flex gap-2">
          {isCode && <button type="button" className="btn-ghost !py-1 !text-xs" onClick={download}>{L.download(fmt === 'ris' ? 'ris' : 'bib')}</button>}
          <button type="button" className="btn-ghost !py-1 !text-xs" onClick={copy}>{copied ? L.copied : L.copy}</button>
          <button type="button" aria-expanded={true} aria-controls="cite-panel" className="btn-ghost !py-1 !text-xs" onClick={() => setOpen(false)}>{L.hide} ▴</button>
        </div>
      </div>
      <div role="tablist" aria-label={L.style} className="mt-3 flex flex-wrap gap-1">
        {CITE_FORMATS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={fmt === f.id} onClick={() => choose(f.id)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${fmt === f.id ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-sand-300/60 hover:text-ink'}`}>
            {f.label}
          </button>
        ))}
      </div>
      {isCode ? (
        <pre dir="ltr" suppressHydrationWarning className="mt-3 select-all overflow-x-auto whitespace-pre rounded-md border border-line bg-paper p-3 font-mono text-[12px] leading-relaxed text-ink" role="tabpanel">{text}</pre>
      ) : (
        <p dir="auto" suppressHydrationWarning className="mt-3 select-all text-sm leading-relaxed text-ink" role="tabpanel">{text}</p>
      )}
      {fmt === 'ris' && <p className="mt-2 text-xs text-ink-mute">{L.risNote}</p>}
      <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-ink-mute">{L.textOnly}</p>
    </section>
  );
}
