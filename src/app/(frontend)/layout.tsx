import type { Metadata, Viewport } from 'next'
import { Big_Shoulders, Instrument_Sans } from 'next/font/google'
import type { ReactNode } from 'react'

import { env } from '@/env'

import './globals.css'

const display = Big_Shoulders({
  subsets: ['latin'],
  axes: ['opsz'],
  weight: 'variable',
  variable: '--font-big-shoulders',
  display: 'swap',
  // next/font has no metrics for this family; the 'Arial Narrow' fallback in the theme is used instead.
  adjustFontFallback: false,
})

const sans = Instrument_Sans({
  subsets: ['latin'],
  weight: 'variable',
  variable: '--font-instrument-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: 'The ZZZ Shot', template: '%s · The ZZZ Shot' },
  description: 'Cold brew coffee shots, made in India. Water and coffee, nothing else.',
}

export const viewport: Viewport = {
  themeColor: '#0f0c0a',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  )
}
