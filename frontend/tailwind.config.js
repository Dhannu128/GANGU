/** @type {import('tailwindcss').Config} */
// GANGU "parchi" tokens. Colour names come from the kirana slip:
// kaagaz (paper), neel (ink), haldi (turmeric), sindoor (margin red),
// patta (leaf green) and ruling (notebook lines).
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        kaagaz: { DEFAULT: '#F5F7FB', deep: '#EBEFF7' },
        neel: {
          50: '#EEF0FA', 100: '#DCE1F4', 200: '#B8C1E8', 300: '#8D99D2',
          400: '#5F6DB6', 500: '#3B4994', DEFAULT: '#1E2A66', 700: '#18224F', 800: '#121A3D', 900: '#0C112A',
        },
        haldi: { soft: '#FFF3CC', DEFAULT: '#F2B200', deep: '#8A5A00' },
        sindoor: { soft: '#FCE9E6', DEFAULT: '#C0392B', deep: '#962A1F' },
        patta: { soft: '#E3F3EA', DEFAULT: '#1E7A4A', deep: '#145A36' },
        ruling: { DEFAULT: '#D5DDF0', strong: '#AEBBDA' },
        body: { DEFAULT: '#252B3B', muted: '#56607A' },
      },
      fontFamily: {
        sans: ['var(--font-mukta)', 'Mukta', 'system-ui', 'sans-serif'],
        display: ['var(--font-mukta)', 'Mukta', 'system-ui', 'sans-serif'],
        hand: ['var(--font-kalam)', 'Kalam', 'cursive'],
      },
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
      boxShadow: {
        paper: '0 1px 0 #D5DDF0, 0 10px 30px -18px rgba(30, 42, 102, .35)',
        lift: '0 18px 50px -24px rgba(30, 42, 102, .45)',
      },
    },
  },
  plugins: [],
}
