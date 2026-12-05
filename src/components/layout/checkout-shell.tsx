import Link from 'next/link'
import type { ReactNode } from 'react'

import { CartDrawer } from '@/components/cart/cart-drawer'
import { CartProvider } from '@/components/cart/cart-provider'
import { getSiteSettings } from '@/lib/site-settings'
import { BRAND } from '@/lib/site'

import { BackToCart } from './back-to-cart'
import { Logo } from './logo'

/** Checkout and order pages: a quiet header with no navigation, so nothing pulls people away. */
export async function CheckoutShell({ children }: { children: ReactNode }) {
  const settings = await getSiteSettings()
  const footerLink = 'inline-flex min-h-9 items-center text-muted no-underline hover:text-amber'
  return (
    <CartProvider
      freeShippingThreshold={settings.freeShippingThreshold}
      ordersOpen={settings.ordersEnabled}
      ordersClosedMessage={settings.ordersClosedMessage}
      defaultFrequencyLabel={settings.frequencies[0]?.label ?? 'X weeks'}
    >
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 md:px-5">
          <Logo height={40} />
          <p className="hidden font-display text-[22px] font-extrabold tracking-[0.08em] uppercase md:block">
            Checkout
          </p>
          <BackToCart />
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="mx-auto flex max-w-[1160px] flex-wrap gap-x-6 gap-y-1 px-4 pb-7 text-[13px] md:px-5">
        <Link href="/shipping" className={footerLink}>
          Shipping
        </Link>
        <Link href="/returns" className={footerLink}>
          Returns and refunds
        </Link>
        <Link href="/terms" className={footerLink}>
          Terms
        </Link>
        <Link href="/privacy" className={footerLink}>
          Privacy
        </Link>
        <a href={BRAND.phone.href} className={footerLink}>
          Help: {BRAND.phone.display}
        </a>
      </footer>
      <CartDrawer />
    </CartProvider>
  )
}
