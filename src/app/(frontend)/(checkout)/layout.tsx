import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { CheckoutShell } from '@/components/layout/checkout-shell'

// Private pages: nothing here belongs in search results.
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <CheckoutShell>{children}</CheckoutShell>
}
