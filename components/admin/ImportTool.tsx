'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { readSheet } from 'read-excel-file/browser';
import type { Category, Period } from '@/lib/types';
import { buildImport, type Cell, type ImportRow } from '@/lib/import';
import { importEvents, type ImportResult } from '@/app/admin/actions';

const BATCH = 20;

async function readFile(file: File): Promise<Cell[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    const textContent = (await file.text()).replace(/^﻿/, '');
    const res = Papa.parse<string[]>(textContent, { skipEmptyLines: 'greedy' });
    return res.data as Cell[][];
  }
  if (name.endsWith('.xlsx')) {
    try {
      return (await readSheet(file, 'Events')) as Cell[][];
    } catch {
      return (await readSheet(file)) as Cell[][];
    }
  }
  throw new Error('Please upload an .xlsx or .csv file. In Excel or Google Sheets, use File → Download / Save as.');
}

export default function ImportTool({ periods, categories, existing }: {
  periods: Period[]; categories: Category[]; existing: { title: string; event_date: string }[];
}) {
  const [sheet, setSheet] = useState<Cell[][] | null>(null);
  const [fileName, setFileName] = useState('');
  const [readError, setReadError] = useState<string | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<'draft' | 'published'>('draft');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [filter, setFilter] = useState<'all' | 'errors' | 'warnings'>('all');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ImportResult[] | null>(null);

  const parsed = useMemo(
    () => (sheet ? buildImport(sheet, { periods, categories, existing, defaultStatus }) : null),
    [sheet, periods, categories, existing, defaultStatus],
  );
  const rows = parsed?.rows ?? [];
  const toImport = rows.filter((r) => r.payload && !(skipDuplicates && r.duplicate));
  const counts = {
    total: rows.length,
    errors: rows.filter((r) => r.errors.length).length,
    warnings: rows.filter((r) => !r.errors.length && r.warnings.length).length,
    dupes: rows.filter((r) => r.duplicate && !r.errors.length).length,
  };
  const shown = rows.filter((r) => filter === 'all' || (filter === 'errors' ? r.errors.length : !r.errors.length && r.warnings.length));

  const onFile = async (file: File | undefined) => {
    setResults(null); setReadError(null); setSheet(null); setFileName(file?.name ?? '');
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setReadError('File is larger than 10 MB.'); return; }
    try {
      setSheet(await readFile(file));
    } catch (e: any) {
      setReadError(e?.message ?? 'Could not read the file.');
    }
  };

  const run = async () => {
    setRunning(true); setProgress(0);
    const out: ImportResult[] = [];
    for (let i = 0; i < toImport.length; i += BATCH) {
      const batch = toImport.slice(i, i + BATCH).map((r) => ({ row: r.row, payload: r.payload }));
      try {
        out.push(...(await importEvents(batch)));
      } catch (e: any) {
        batch.forEach((b) => out.push({ row: b.row, ok: false, error: e?.message ?? 'Request failed' }));
      }
      setProgress(Math.min(toImport.length, i + BATCH));
    }
    setResults(out);
    setRunning(false);
  };

  const ok = results?.filter((r) => r.ok) ?? [];
  const failed = results?.filter((r) => !r.ok) ?? [];

  return (
    <div className="mt-8 space-y-6">
      {/* Step 1 */}
      <section className="card p-5">
        <h2 className="font-serif text-xl font-medium">1. Fill in the template</h2>
        <p className="mt-1 text-sm text-ink-soft">
          One row per event. Only <strong>Title</strong> and <strong>Date</strong> are required. The template has an instructions sheet,
          drop-down lists and two example rows (rows starting with “EXAMPLE:” are skipped, so you can leave them). Excel or Google Sheets both work.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="btn-primary" href="/import-template.xlsx" download>Download template (.xlsx)</a>
          <a className="btn-ghost" href="/import-template.csv" download>CSV version</a>
        </div>
        <details className="mt-3 text-sm text-ink-soft">
          <summary className="cursor-pointer font-medium text-ink">Valid periods and categories</summary>
          <p className="mt-2"><strong>Periods:</strong> {periods.map((p) => `${p.name} (${p.start_year}–${p.end_year ?? 'present'})`).join(' · ')}</p>
          <p className="mt-1"><strong>Categories:</strong> {categories.map((c) => c.name).join(', ')}</p>
        </details>
      </section>

      {/* Step 2 */}
      <section className="card p-5">
        <h2 className="font-serif text-xl font-medium">2. Upload and check</h2>
        <label className="mt-3 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-sand-300 bg-tint px-4 py-8 text-center hover:border-ink-mute"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}>
          <span className="font-medium">{fileName || 'Choose a file or drop it here'}</span>
          <span className="text-xs text-ink-mute">.xlsx or .csv, up to 10 MB</span>
          <input type="file" accept=".xlsx,.csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {readError && <p className="mt-3 text-sm text-oxblood" role="alert">{readError}</p>}
        {parsed?.headerError && <p className="mt-3 text-sm text-oxblood" role="alert">{parsed.headerError}</p>}
        {parsed && !parsed.headerError && rows.length === 0 && (
          <p className="mt-3 text-sm text-olive" role="status">
            No events found in this file. Add your events below the header row (rows starting with &ldquo;EXAMPLE:&rdquo; are skipped).
          </p>
        )}
        {!!parsed?.unknownColumns.length && (
          <p className="mt-3 text-sm text-olive">Ignored columns not in the template: {parsed.unknownColumns.join(', ')}</p>
        )}

        {rows.length > 0 && !results && (
          <>
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              {([['all', `All rows (${counts.total})`], ['errors', `Errors (${counts.errors})`], ['warnings', `Warnings only (${counts.warnings})`]] as const).map(([k, label]) => (
                <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
                  className={`chip ${filter === k ? 'border-ink bg-ink text-paper' : 'border-sand-300 text-ink-soft'}`}>{label}</button>
              ))}
            </div>
            <div className="mt-3 max-h-[480px] overflow-auto rounded-md border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-tint text-xs text-ink-mute">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Row</th>
                    <th className="px-3 py-2 text-left font-medium">Date</th>
                    <th className="px-3 py-2 text-left font-medium">Title</th>
                    <th className="px-3 py-2 text-left font-medium">People</th>
                    <th className="px-3 py-2 text-left font-medium">Sources</th>
                    <th className="px-3 py-2 text-left font-medium">Status</th>
                    <th className="px-3 py-2 text-left font-medium">Check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-paper">
                  {shown.map((r) => <PreviewRow key={r.row} r={r} skipped={skipDuplicates && r.duplicate} />)}
                  {shown.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-ink-mute">Nothing to show.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Step 3 */}
      {rows.length > 0 && !results && (
        <section className="card p-5">
          <h2 className="font-serif text-xl font-medium">3. Import</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              <label className="label" htmlFor="defstatus">Status for rows with no Status</label>
              <select id="defstatus" className="input" value={defaultStatus} onChange={(e) => setDefaultStatus(e.target.value as 'draft' | 'published')}>
                <option value="draft">Draft – review in the dashboard before publishing (recommended)</option>
                <option value="published">Published – appear on the timeline straight away</option>
              </select>
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} className="h-4 w-4" />
              Skip rows that look like duplicates ({counts.dupes})
            </label>
          </div>
          <p className="mt-4 text-sm text-ink-soft">
            {toImport.length} event{toImport.length === 1 ? '' : 's'} will be imported.
            {counts.errors > 0 && ` ${counts.errors} row${counts.errors === 1 ? '' : 's'} with errors will be left out. Fix them in the spreadsheet and upload again, or add them by hand.`}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <button className="btn-primary" disabled={running || toImport.length === 0} onClick={run}>
              {running ? `Importing… ${progress} of ${toImport.length}` : `Import ${toImport.length} event${toImport.length === 1 ? '' : 's'}`}
            </button>
            {running && (
              <div className="h-2 flex-1 overflow-hidden rounded bg-tint">
                <div className="h-full bg-pine transition-all" style={{ width: `${(progress / Math.max(1, toImport.length)) * 100}%` }} />
              </div>
            )}
          </div>
        </section>
      )}

      {results && (
        <section className="card p-5" aria-live="polite">
          <h2 className="font-serif text-xl font-medium">Import finished</h2>
          <p className="mt-2 text-sm">
            <span className="font-medium text-pine">{ok.length} event{ok.length === 1 ? '' : 's'} imported.</span>
            {failed.length > 0 && <span className="ml-2 font-medium text-oxblood">{failed.length} failed.</span>}
          </p>
          {failed.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-oxblood">
              {failed.map((f) => <li key={f.row}>Row {f.row}: {f.error}</li>)}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className="btn-primary" href="/admin">Go to the dashboard</Link>
            <button className="btn-ghost" onClick={() => { setSheet(null); setFileName(''); setResults(null); }}>Import another file</button>
          </div>
        </section>
      )}
    </div>
  );
}

function PreviewRow({ r, skipped }: { r: ImportRow; skipped: boolean }) {
  const bad = r.errors.length > 0;
  return (
    <tr className={`align-top ${bad ? 'bg-oxblood-soft/50' : skipped ? 'bg-tint text-ink-mute' : ''}`}>
      <td className="px-3 py-2 tabular-nums text-ink-mute">{r.row}</td>
      <td className="whitespace-nowrap px-3 py-2 tabular-nums">{r.date || '—'}</td>
      <td className="px-3 py-2 font-medium">{r.title || <span className="text-ink-mute">(no title)</span>}</td>
      <td className="px-3 py-2 text-ink-soft">{r.payload?.actors.length ?? '—'}</td>
      <td className="px-3 py-2 text-ink-soft">{r.payload?.resources.length ?? '—'}</td>
      <td className="px-3 py-2 text-ink-soft">{skipped ? 'skipped' : r.payload?.status ?? '—'}</td>
      <td className="px-3 py-2 text-xs">
        {r.errors.map((e, i) => <div key={`e${i}`} className="text-oxblood">✕ {e}</div>)}
        {r.warnings.map((w, i) => <div key={`w${i}`} className="text-olive">! {w}</div>)}
        {!bad && !r.warnings.length && <span className="text-pine">✓ Ready</span>}
      </td>
    </tr>
  );
}
