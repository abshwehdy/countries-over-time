'use client';

import { SITE } from '@/site.config';
import { useT } from '@/components/LangProvider';

import { useEffect, useState } from 'react';
import { CITE_FORMATS, cite, type CiteFormat, type CiteSource } from '@/lib/cite';

const KEY = 'lot_cite_format';

/** "How to cite this entry": Chicago, APA, MLA, Harvard, BibTeX and RIS, with copy and download. */
export default function CiteBox({ source }: { source: CiteSource }) {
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

  return (
    <section className="mt-8 rounded-lg border border-line bg-tint p-4 print:hidden" aria-labelledby="cite-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="cite-h" className="text-[13px] font-semibold text-ink-soft">{L.title}</h3>
        <div className="flex gap-2">
          {isCode && <button type="button" className="btn-ghost !py-1 !text-xs" onClick={download}>{L.download(fmt === 'ris' ? 'ris' : 'bib')}</button>}
          <button type="button" className="btn-ghost !py-1 !text-xs" onClick={copy}>{copied ? L.copied : L.copy}</button>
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
    </section>
  );
}
