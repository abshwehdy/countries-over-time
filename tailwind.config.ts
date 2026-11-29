import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  safelist: Array.from({ length: 12 }, (_, i) => `md:col-span-${i + 1}`),
  theme: {
    extend: {
      colors: {
        sand: { 50: '#ffffff', 100: '#ffffff', 200: '#f7f7f5', 300: '#e2e2de' },
        ink: { DEFAULT: '#1a1c1e', soft: '#46494e', mute: '#72767c' },
        olive: { DEFAULT: '#6e6b24', soft: '#f4f3e6' },
        oxblood: { DEFAULT: '#9b2c2c', soft: '#faeceb' },
        pine: { DEFAULT: '#1e5a44', soft: '#e7f1ec' },
        line: '#ebebe8',
        tint: '#f7f7f5',
        cream: '#fbf3e3',
      },
      fontFamily: {
        serif: ['"Newsreader Variable"', 'Georgia', 'serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
