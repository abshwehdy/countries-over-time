'use client';

import { useState } from 'react';

/** "How to cite this entry" with a copy button. */
export default function CiteBox({ citation }: { citation: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section className="mt-8 rounded-lg border border-line bg-tint p-4" aria-labelledby="cite-h">
      <div className="flex items-center justify-between gap-3">
        <h3 id="cite-h" className="text-[13px] font-semibold text-ink-soft">How to cite this entry</h3>
        <button type="button" className="btn-ghost !py-1 !text-xs" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <p className="mt-2 select-all text-sm leading-relaxed text-ink">{citation}</p>
    </section>
  );
}
