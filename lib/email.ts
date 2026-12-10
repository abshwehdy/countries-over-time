import { SITE } from '@/site.config';
import 'server-only';

/**
 * Reads a server-only setting. Checks process.env first (local development and most
 * hosts), then the Cloudflare Worker's own variables and secrets directly.
 */
async function setting(name: string): Promise<string | undefined> {
  const fromProcess = process.env[name];
  if (fromProcess && fromProcess.trim()) return fromProcess.trim();
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const env = (await getCloudflareContext({ async: true })).env as unknown as Record<string, unknown>;
    const v = env?.[name];
    if (typeof v === 'string' && v.trim()) return v.trim();
  } catch {
    /* not running on Cloudflare */
  }
  return undefined;
}

/** Describes what the site can see for a setting, without revealing its value (for logs). */
async function describeSetting(name: string) {
  const p = process.env[name];
  let cf = 'no Cloudflare context';
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const env = (await getCloudflareContext({ async: true })).env as unknown as Record<string, unknown>;
    const v = env?.[name];
    const names = Object.keys(env ?? {}).filter((k) => !k.startsWith('NEXT_PUBLIC_') || k === name).sort().join(', ');
    cf = v === undefined ? `missing (Worker has: ${names || 'nothing'})` : typeof v !== 'string' ? `not text (${typeof v})` : v.trim() ? `present, ${v.trim().length} characters` : 'present but EMPTY';
  } catch { /* not on Cloudflare */ }
  return `process.env: ${p === undefined ? 'missing' : p.trim() ? `present, ${p.trim().length} characters` : 'EMPTY'}; Cloudflare: ${cf}`;
}

/**
 * Sends an email through Resend (https://resend.com) using its HTTP API, which works
 * on Cloudflare Workers. Needs the RESEND_API_KEY secret; without it, nothing is sent
 * and the caller carries on (submissions are still saved in the database).
 */
export async function sendEmail(msg: { to: string; subject: string; text: string; html: string; replyTo?: string }) {
  const key = await setting('RESEND_API_KEY');
  if (!key) return { sent: false as const, reason: `RESEND_API_KEY is not set (${await describeSetting('RESEND_API_KEY')})` };
  const from = (await setting('EMAIL_FROM')) || SITE.emailFrom;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, text: msg.text, html: msg.html, ...(msg.replyTo && { reply_to: msg.replyTo }) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { sent: false as const, reason: `Resend ${res.status}: ${(await res.text()).slice(0, 300)}` };
    return { sent: true as const };
  } catch (e: any) {
    return { sent: false as const, reason: e?.message ?? 'network error' };
  }
}

/** The address suggestions go to (SUGGESTIONS_TO overrides the default). */
export async function suggestionsInbox(fallback: string) {
  return (await setting('SUGGESTIONS_TO')) || fallback;
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
