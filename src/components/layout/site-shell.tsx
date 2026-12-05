import type { ReactNode } from 'react'

import { CartDrawer } from '@/components/cart/cart-drawer'
import { CartProvider } from '@/components/cart/cart-provider'
import { getSiteSettings } from '@/lib/site-settings'

import { AnnouncementBar } from './announcement-bar'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

/** Announcement bar, header, footer and cart drawer around a page. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const settings = await getSiteSettings()
  return (
    <CartProvider
      freeShippingThreshold={settings.freeShippingThreshold}
      ordersOpen={settings.ordersEnabled}
      ordersClosedMessage={settings.ordersClosedMessage}
      defaultFrequencyLabel={settings.frequencies[0]?.label ?? 'X weeks'}
    >
      <a
        href="#main"
        className="sr-only z-50 bg-amber px-4 py-3 font-bold text-bg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AnnouncementBar announcement={settings.announcement} />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter fssaiLicence={settings.fssaiLicenceNumber} />
      <CartDrawer />
    </CartProvider>
  )
}
