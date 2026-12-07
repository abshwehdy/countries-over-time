/**
 * The Libya Over Time mark: a spiral of time with era nodes. Colours come from the
 * --mark-* variables in app/globals.css, so the mark follows light and dark mode
 * (ochre and charcoal in light; lifted ochre and gold in dark).
 */
export default function LogoMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  const stroke = 'var(--mark-stroke, #C86D51)';
  const node = 'var(--mark-node, #1F1D1B)';
  const accent = 'var(--mark-accent, #D99B52)';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true" focusable="false" className={className}>
      <path d="M12 10C22 7 42 7 52 11C56 22 57 42 52 52C42 57 22 56 12 52C7 42 8 22 12 10Z" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" />
      <path d="M32 14C43 14 50 22 50 32C50 43 41 50 31 50C21 50 15 42 15 33C15 24 22 19 30 19C37 19 42 24 42 31C42 37 37 41 31 41C26 41 23 37 23 32" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="14" r="2.5" fill={node} />
      <circle cx="48" cy="39" r="2.5" fill={node} />
      <circle cx="17" cy="40" r="2.5" fill={node} />
      <circle cx="31" cy="19" r="2" fill={accent} />
      <circle cx="31" cy="32" r="3.5" fill={stroke} />
    </svg>
  );
}
