/**
 * A period or category colour, lightened in dark mode so dark hues stay visible on the dark
 * background (the amount is the CSS variable --data-lift: 0% in light mode, 40% in dark).
 */
export const dc = (hex: string) => `color-mix(in srgb, ${hex} calc(100% - var(--data-lift)), white)`;

/** Theme colours for inline styles. */
export const C = {
  paper: 'rgb(var(--c-paper))',
  line: 'rgb(var(--c-line))',
  rule: 'rgb(var(--c-rule))',
  inkSoft: 'rgb(var(--c-ink-soft))',
  inkMute: 'rgb(var(--c-ink-mute))',
};
