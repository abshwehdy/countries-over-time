'use client';

import { useEffect, useMemo, useState } from 'react';
import { otdCaption, otdFileName, renderOtdCard, type OtdCardInput, type OtdItem } from '@/lib/otd-card';

type Item = OtdItem & { id: string; translated: boolean };
type Card = Omit<OtdCardInput, 'format' | 'items'> & { items: Item[] };

function Preview({ input, monthNumber, label }: { input: OtdCardInput; monthNumber: number; label: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const key = JSON.stringify(input);
  useEffect(() => {
    let alive = true; let made: string | null = null;
    setUrl(null); setErr(false);
    renderOtdCard(input).then((b) => { if (alive) { made = URL.createObjectURL(b); setUrl(made); } }).catch(() => alive && setErr(true));
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const ratio = input.format === 'story' ? 'aspect-[9/16]' : 'aspect-[4/5]';
  return (
    <figure className="space-y-2">
      <div className={`${ratio} overflow-hidden rounded-lg border border-line bg-tint`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img src={url} alt={`${label} preview`} className="h-full w-full object-contain" />
          : <div className="flex h-full items-center justify-center text-xs text-ink-mute">{err ? 'Could not draw the image.' : 'Drawing…'}</div>}
      </div>
      <figcaption className="flex items-center justify-between gap-2 text-sm">
        <span className="text-ink-soft">{label}</span>
        {url && <a href={url} download={otdFileName(input, monthNumber)} className="btn-ghost !px-3 !py-1 !text-xs">Download</a>}
      </figcaption>
    </figure>
  );
}

function Language({ card, monthNumber, title }: { card: Card; monthNumber: number; title: string }) {
  const [chosen, setChosen] = useState<string[]>(() => card.items.slice(0, 3).map((i) => i.id));
  const [copied, setCopied] = useState(false);
  const items = useMemo(() => card.items.filter((i) => chosen.includes(i.id)), [card.items, chosen]);
  const input = (format: 'story' | 'post'): OtdCardInput => ({ ...card, format, items: format === 'story' ? items.slice(0, 1) : items.slice(0, 3) });
  const caption = items.length ? otdCaption(input('post'), (y) => `${card.day} ${card.month} ${y}`) : '';
  const untranslated = card.lang === 'ar' && items.some((i) => !i.translated);

  if (!card.items.length) return null;
  return (
    <section className="card space-y-5 p-5 sm:p-6" lang={card.lang === 'ar' ? 'ar' : undefined}>
      <h2 className="font-serif text-xl font-medium" lang="en">{title}</h2>
      <fieldset className="space-y-1.5" lang="en">
        <legend className="label">Entries on this card (the story uses the first ticked; the post up to three)</legend>
        {card.items.map((i) => (
          <label key={i.id} className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-ink" checked={chosen.includes(i.id)}
              onChange={(e) => setChosen((c) => (e.target.checked ? card.items.filter((x) => c.includes(x.id) || x.id === i.id).map((x) => x.id) : c.filter((x) => x !== i.id)))} />
            <span><span className="tabular-nums text-ink-mute">{i.year}</span> · <span dir="auto">{i.title}</span>{!i.translated && <span className="ms-1.5 text-xs text-olive">(not translated yet: shown in English)</span>}</span>
          </label>
        ))}
      </fieldset>
      {untranslated && <p className="rounded-md bg-olive-soft px-3 py-2 text-sm text-olive" lang="en">Some entries are not translated yet, so their text appears in English on the Arabic images.</p>}
      {items.length > 0 ? (
        <>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]" lang="en">
            <Preview input={input('story')} monthNumber={monthNumber} label="Story · 1080 × 1920" />
            <Preview input={input('post')} monthNumber={monthNumber} label="Post · 1080 × 1350" />
          </div>
          <div lang="en">
            <div className="flex items-center justify-between">
              <label htmlFor={`cap-${card.lang}`} className="label">Caption</label>
              <button type="button" className="btn-ghost !px-3 !py-1 !text-xs" onClick={async () => { await navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
                {copied ? 'Copied' : 'Copy caption'}
              </button>
            </div>
            <textarea id={`cap-${card.lang}`} readOnly rows={9} value={caption} dir={card.lang === 'ar' ? 'rtl' : 'ltr'} className="input mt-1 !text-sm leading-relaxed" />
            <p className="mt-1 text-xs text-ink-mute">Instagram does not make links in captions clickable: in a story, add a link sticker with the entry&apos;s address.</p>
          </div>
        </>
      ) : <p className="text-sm text-ink-mute" lang="en">Tick at least one entry.</p>}
    </section>
  );
}

export default function OtdStudio({ en, ar, monthNumber }: { en: Card; ar: Card; monthNumber: number }) {
  if (!en.items.length) {
    return <p className="card p-8 text-center text-sm text-ink-mute">No published entry with an exact date falls on {en.day} {en.month}. Try another day with the arrows.</p>;
  }
  return (
    <div className="space-y-6">
      <Language card={en} monthNumber={monthNumber} title="English" />
      <Language card={ar} monthNumber={monthNumber} title="Arabic" />
    </div>
  );
}
