import type { Metadata, Viewport } from 'next'
import { Kalam, Mukta } from 'next/font/google'
import '@/styles/globals.css'
import ToastViewport from '@/components/Toast'
import AuthSessionProvider from '@/components/auth/AuthSessionProvider'

// Mukta (Ek Type) sets Latin and Devanagari in one family, so Hindi and
// English share a baseline. Kalam is reserved for the person's own words.
const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-mukta',
  display: 'swap',
})

const kalam = Kalam({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '700'],
  variable: '--font-kalam',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'GANGU — Voice-first grocery help',
  description:
    'Ask for groceries in Hindi, English, or Hinglish, compare available options, and review every detail before confirming.',
  keywords: ['grocery', 'voice assistant', 'Hindi', 'Hinglish', 'India', 'GANGU', 'accessibility'],
  authors: [{ name: 'GANGU Labs' }],
  openGraph: {
    title: 'GANGU — Voice-first grocery help',
    description: 'Speak or type, compare available options, and confirm only when you are ready.',
    type: 'website',
    siteName: 'GANGU',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GANGU — Voice-first grocery help',
    description: 'Speak or type, compare available options, and confirm only when you are ready.',
  },
}

export const viewport: Viewport = {
  themeColor: '#f5f7fb',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mukta.variable} ${kalam.variable}`}>
      <body>
        <AuthSessionProvider>
          <div className="relative z-10">{children}</div>
          <ToastViewport />
        </AuthSessionProvider>
      </body>
    </html>
  )
}
