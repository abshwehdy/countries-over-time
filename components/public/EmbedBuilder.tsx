'use client';

import { SITE as CONFIG } from '@/site.config';
import { useMemo, useState } from 'react';
import { embedQuery, type EmbedOptions } from '@/lib/embed';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

type P = { slug: string; name: string; span: string };
type C = { slug: string; name: string };

/** Choose what the embedded timeline shows, see it live, and copy the code. */
export default function EmbedBuilder({ periods, categories }: { periods: P[]; categories: C[] }) {
  const [period, setPeriod] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [title, setTitle] = useState('');
  const [height, setHeight] = useState(640);
  const [copied, setCopied] = useState(false);

  const opts: EmbedOptions = {
    period: period || undefined, categories: cats.length ? cats : undefined,
    from: /^\d{3,4}$/.test(from) ? Number(from) : undefined, to: /^\d{3,4}$/.test(to) ? Number(to) : undefined,
    theme, title: title.trim() || undefined,
  };
  const query = embedQuery(opts);
  const origin = SITE || (typeof window !== 'undefined' ? window.location.origin : '');
  const src = `${origin}/embed${query}`;
  const label = title.trim() || `${CONFIG.name.en}: ${periods.find((p) => p.slug === period)?.name ?? `timeline of modern ${CONFIG.country.en}`}`;

  const code = useMemo(() => [
    `<iframe src="${esc(src)}" title="${esc(label)}" width="100%" height="${height}" style="border:0;max-width:100%" loading="lazy"></iframe>`,
    `<p style="font-size:13px">Timeline from <a href="${origin}/">${CONFIG.name.en}</a>, licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>`,
  ].join('\n'), [src, label, height, origin]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };
  const toggleCat = (s: string) => setCats((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]));

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <form className="card h-fit space-y-4 p-5" onSubmit={(e) => e.preventDefault()} aria-label="Embed options">
        <div>
          <label className="label" htmlFor="eb-period">Period</label>
          <select id="eb-period" className="input" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="">All periods</option>
            {periods.map((p) => <option key={p.slug} value={p.slug}>{p.name} ({p.span})</option>)}
          </select>
        </div>
        <fieldset>
          <legend className="label">Categories <span className="font-normal text-ink-mute">(none ticked = all)</span></legend>
          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1.5">
            {categories.map((c) => (
              <label key={c.slug} className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" className="h-4 w-4 accent-ink" checked={cats.includes(c.slug)} onChange={() => toggleCat(c.slug)} />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="eb-from">From year</label>
            <input id="eb-from" className="input" inputMode="numeric" placeholder="e.g. 1951" value={from} onChange={(e) => setFrom(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          </div>
          <div>
            <label className="label" htmlFor="eb-to">To year</label>
            <input id="eb-to" className="input" inputMode="numeric" placeholder="e.g. 2011" value={to} onChange={(e) => setTo(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="eb-title">Heading (optional)</label>
          <input id="eb-title" className="input" maxLength={120} placeholder="e.g. The road to independence" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="eb-theme">Colours</label>
            <select id="eb-theme" className="input" value={theme} onChange={(e) => setTheme(e.target.value as 'auto' | 'light' | 'dark')}>
              <option value="auto">Match the reader</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="eb-height">Height (px)</label>
            <input id="eb-height" className="input" type="number" min={480} max={1200} step={20} value={height} onChange={(e) => setHeight(Math.min(1200, Math.max(480, Number(e.target.value) || 640)))} />
          </div>
        </div>
      </form>

      <div className="min-w-0">
        <h2 className="eyebrow">Preview</h2>
        <iframe key={src} src={`/embed${query}`} title={label} width="100%" height={height} className="mt-2 rounded-[10px] border border-line" loading="lazy" />
        <div className="mt-6 flex items-center justify-between gap-3">
          <h2 className="eyebrow">Code to paste into your page</h2>
          <button type="button" className="btn-primary !py-1.5 !text-xs" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
        </div>
        <pre className="mt-2 select-all overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-line bg-tint p-3 font-mono text-[12px] leading-relaxed text-ink">{code}</pre>
        <p className="mt-2 text-xs text-ink-mute">Direct link: <a href={`/embed${query}`} target="_blank" rel="noopener" className="break-all underline">{src}</a></p>
      </div>
    </div>
  );
}
