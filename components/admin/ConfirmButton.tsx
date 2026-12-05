'use client';

import { useState, useTransition } from 'react';

/** Two-step button: first click asks for confirmation, second click runs the action. */
export default function ConfirmButton({ action, label, confirmLabel = 'Confirm', className = 'btn-danger', disabled }: {
  action: () => Promise<unknown>; label: string; confirmLabel?: string; className?: string; disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  if (!armed) return <button type="button" className={className} disabled={disabled} onClick={() => setArmed(true)}>{label}</button>;
  return (
    <span className="inline-flex items-center gap-1">
      <button type="button" className="btn bg-oxblood text-paper hover:bg-oxblood/90" disabled={pending}
        onClick={() => start(async () => { try { await action(); setArmed(false); } catch (e: any) { if (e?.digest?.startsWith?.('NEXT_REDIRECT')) throw e; setErr(e?.message ?? 'Failed'); } })}>
        {pending ? '…' : confirmLabel}
      </button>
      <button type="button" className="btn-ghost" onClick={() => setArmed(false)}>Cancel</button>
      {err && <span className="text-xs text-oxblood">{err}</span>}
    </span>
  );
}
