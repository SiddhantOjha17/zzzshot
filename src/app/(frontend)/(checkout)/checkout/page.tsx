import type { Metadata } from 'next'

import { CheckoutFlow, OrdersClosed } from '@/components/checkout/checkout-flow'
import { getSiteSettings } from '@/lib/site-settings'

export const metadata: Metadata = { title: 'Checkout' }

export default async function CheckoutPage() {
  const settings = await getSiteSettings()
  if (!settings.ordersEnabled) return <OrdersClosed message={settings.ordersClosedMessage} />
  return <CheckoutFlow deliveryEstimate={settings.deliveryEstimate} taxNote={settings.taxNote} />
}
