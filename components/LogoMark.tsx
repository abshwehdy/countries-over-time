/** The Libya Over Time mark: an L drawn as a timeline axis, with a pin marking one moment. */
export default function LogoMark({ size = 28, className = '', reversed = false }: { size?: number; className?: string; reversed?: boolean }) {
  // Theme colours, so the mark follows light and dark mode.
  const ink = reversed ? 'rgb(var(--c-paper))' : 'rgb(var(--c-ink))';
  const pin = 'rgb(var(--c-oxblood))';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <rect x="12" y="8" width="7" height="48" rx="1" fill={ink} />
      <rect x="12" y="49" width="42" height="7" rx="1" fill={ink} />
      <rect x="26.5" y="43" width="3" height="6" rx="1" fill={ink} />
      <rect x="45.5" y="43" width="3" height="6" rx="1" fill={ink} />
      <rect x="35" y="30" width="3" height="19" rx="1" fill={pin} />
      <circle cx="36.5" cy="25" r="6.5" fill={pin} />
    </svg>
  );
}
