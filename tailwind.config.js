/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--gt-bg) / <alpha-value>)',
        surface: 'rgb(var(--gt-surface) / <alpha-value>)',
        ink: 'rgb(var(--gt-ink) / <alpha-value>)',
        muted: 'rgb(var(--gt-muted) / <alpha-value>)',
        line: 'rgb(var(--gt-line) / <alpha-value>)',
        red: { DEFAULT: 'rgb(var(--gt-red) / <alpha-value>)', soft: 'rgb(var(--gt-red-soft) / <alpha-value>)' },
        teal: { DEFAULT: 'rgb(var(--gt-teal) / <alpha-value>)', soft: 'rgb(var(--gt-teal-soft) / <alpha-value>)' },
        gold: { DEFAULT: 'rgb(var(--gt-gold) / <alpha-value>)', soft: 'rgb(var(--gt-gold-soft) / <alpha-value>)' },
        violet: { DEFAULT: 'rgb(var(--gt-violet) / <alpha-value>)', soft: 'rgb(var(--gt-violet-soft) / <alpha-value>)' },
        paper: { DEFAULT: 'rgb(var(--gt-paper) / <alpha-value>)', ink: 'rgb(var(--gt-paper-ink) / <alpha-value>)', muted: 'rgb(var(--gt-paper-muted) / <alpha-value>)' },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Segoe UI', 'system-ui', 'sans-serif'],
        body: ['"Space Grotesk"', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Consolas', 'monospace'],
        book: ['Literata', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
