/** @type {import('tailwindcss').Config} */
// The tokens live as CSS variables in styles/globals.css, so the high-contrast
// setting can change them in one place. These names expose them to Tailwind.
module.exports = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        page: 'var(--page)',
        surface: { DEFAULT: 'var(--surface)', sunken: 'var(--surface-sunken)' },
        card: 'var(--card)',
        brand: { DEFAULT: 'var(--brand)', strong: 'var(--brand-strong)', deep: 'var(--brand-deep)', soft: 'var(--brand-soft)', line: 'var(--brand-line)' },
        ink: { DEFAULT: 'var(--ink)', muted: 'var(--ink-muted)' },
        line: { DEFAULT: 'var(--line)', strong: 'var(--line-strong)' },
        amber: { DEFAULT: 'var(--amber)', ink: 'var(--amber-ink)', soft: 'var(--amber-soft)', line: 'var(--amber-line)' },
        danger: { DEFAULT: 'var(--danger)', soft: 'var(--danger-soft)', line: 'var(--danger-line)' },
      },
      fontFamily: {
        sans: 'var(--font-body)',
        display: 'var(--font-display)',
      },
      borderRadius: { control: 'var(--radius-control)', card: 'var(--radius-card)' },
      boxShadow: { float: 'var(--shadow-float)' },
      animation: {
        'fade-in': 'fade-in .25s ease-out both',
        rise: 'rise .3s ease-out both',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
