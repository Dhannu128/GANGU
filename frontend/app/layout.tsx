import type { Metadata, Viewport } from 'next'
import { Inter, Plus_Jakarta_Sans, Poppins } from 'next/font/google'
import '@/styles/globals.css'
import ToastViewport from '@/components/Toast'
import AuthSessionProvider from '@/components/auth/AuthSessionProvider'

// Plus Jakarta Sans for headings, Inter for reading. Neither draws Devanagari,
// so Hindi text falls through to Poppins, whose round shapes match both.
const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-jakarta', display: 'swap' })
const hindi = Poppins({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hindi',
  display: 'swap',
  adjustFontFallback: false,
})

export const metadata: Metadata = {
  title: 'GANGU: grocery help by voice',
  description:
    'GANGU is the Geriatric Assistant for Networked Guidance and Utility. Say your grocery list in Hindi or English, follow seven agents as they work, and confirm before anything is ordered.',
  keywords: ['grocery', 'voice assistant', 'Hindi', 'Hinglish', 'India', 'GANGU', 'accessibility'],
  authors: [{ name: 'GANGU Labs' }],
  openGraph: {
    title: 'GANGU: grocery help by voice',
    description: 'Speak or type, compare available options, and confirm only when you are ready.',
    type: 'website',
    siteName: 'GANGU',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GANGU: grocery help by voice',
    description: 'Speak or type, compare available options, and confirm only when you are ready.',
  },
}

export const viewport: Viewport = {
  themeColor: '#f3f7fb',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} ${hindi.variable}`}>
      <body>
        <AuthSessionProvider>
          <div className="relative z-10">{children}</div>
          <ToastViewport />
        </AuthSessionProvider>
      </body>
    </html>
  )
}
