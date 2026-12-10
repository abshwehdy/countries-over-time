'use client';

import { SITE } from '@/site.config';
// Last resort, used only when the site's main layout itself fails. It must draw its own
// <html> and <body>, and cannot rely on the site's fonts, styles or language settings,
// so it is plain, inline-styled and bilingual.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const box: React.CSSProperties = { maxWidth: 620, margin: '0 auto', padding: '64px 24px', fontFamily: 'Georgia, "Times New Roman", serif', color: '#1A1C1E', lineHeight: 1.6 };
  const btn: React.CSSProperties = { marginTop: 20, padding: '10px 18px', border: 0, borderRadius: 6, background: '#1A1C1E', color: '#fff', font: '500 15px system-ui, sans-serif', cursor: 'pointer' };
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#fff' }}>
        <main style={box}>
          <p style={{ font: '600 12px system-ui, sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', color: '#72767C' }}>{SITE.name.en}</p>
          <h1 style={{ fontSize: 38, fontWeight: 500, margin: '8px 0 0' }}>Something went wrong</h1>
          <p style={{ fontSize: 17, color: '#46494E' }}>The site could not be loaded. This is usually temporary: please try again in a moment.</p>
          <div lang="ar" dir="rtl" style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid #EBEBE8' }}>
            <h2 style={{ fontSize: 28, fontWeight: 500, margin: 0 }}>حدث خطأ ما</h2>
            <p style={{ fontSize: 17, color: '#46494E' }}>تعذّر تحميل الموقع. غالبًا ما يكون ذلك مؤقتًا، فيُرجى المحاولة مرة أخرى بعد قليل.</p>
          </div>
          <button onClick={reset} style={btn}>Try again · حاول مرة أخرى</button>
          <p style={{ marginTop: 32, font: '14px system-ui, sans-serif', color: '#72767C' }}>
            <a href="/" style={{ color: '#9B2C2C' }}>{SITE.domain}</a>
            {error.digest && <> · Reference: <code>{error.digest}</code></>}
          </p>
        </main>
      </body>
    </html>
  );
}
