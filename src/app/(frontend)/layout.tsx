import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { fontVariables } from '@/app/fonts'
import { env } from '@/env'

import './globals.css'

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
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  )
}
