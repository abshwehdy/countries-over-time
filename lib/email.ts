import 'server-only';

/**
 * Sends an email through Resend (https://resend.com) using its HTTP API, which works
 * on Cloudflare Workers. Needs the RESEND_API_KEY secret; without it, nothing is sent
 * and the caller carries on (submissions are still saved in the database).
 */
export async function sendEmail(msg: { to: string; subject: string; text: string; html: string; replyTo?: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false as const, reason: 'RESEND_API_KEY is not set' };
  const from = process.env.EMAIL_FROM || 'Libya Over Time <noreply@libyaovertime.org>';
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

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
