import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  safelist: Array.from({ length: 12 }, (_, i) => `md:col-span-${i + 1}`),
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        sand: { 50: 'rgb(var(--c-paper) / <alpha-value>)', 100: 'rgb(var(--c-paper) / <alpha-value>)', 200: 'rgb(var(--c-tint) / <alpha-value>)', 300: 'rgb(var(--c-rule) / <alpha-value>)' },
        ink: { DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)', soft: 'rgb(var(--c-ink-soft) / <alpha-value>)', mute: 'rgb(var(--c-ink-mute) / <alpha-value>)' },
        olive: { DEFAULT: 'rgb(var(--c-olive) / <alpha-value>)', soft: 'rgb(var(--c-olive-soft) / <alpha-value>)' },
        oxblood: { DEFAULT: 'rgb(var(--c-oxblood) / <alpha-value>)', soft: 'rgb(var(--c-oxblood-soft) / <alpha-value>)' },
        pine: { DEFAULT: 'rgb(var(--c-pine) / <alpha-value>)', soft: 'rgb(var(--c-pine-soft) / <alpha-value>)' },
        line: 'rgb(var(--c-line) / <alpha-value>)',
        tint: 'rgb(var(--c-tint) / <alpha-value>)',
        cream: 'rgb(var(--c-cream) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['"Newsreader Variable"', '"Noto Naskh Arabic Variable"', 'Georgia', 'serif'],
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
