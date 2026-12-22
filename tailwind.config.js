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
      borderRadius: { md: '3px', lg: '3px', xl: '4px', '2xl': '6px' },
      fontFamily: {
        display: ['"Bodoni Moda"', 'Didot', 'Georgia', 'serif'],
        body: ['"Instrument Sans"', 'Segoe UI', 'system-ui', 'sans-serif'],
        // Sin letra de consola: las etiquetas usan la misma sans, con cifras de ancho fijo (main.css).
        mono: ['"Instrument Sans"', 'Segoe UI', 'system-ui', 'sans-serif'],
        book: ['Literata', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
