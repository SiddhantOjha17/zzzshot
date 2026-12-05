import Link from 'next/link'

import { CartButton } from '@/components/cart/cart-button'
import { UserIcon } from '@/components/ui/icons'
import { MAIN_NAV } from '@/lib/site'

import { Logo } from './logo'
import { MobileNav } from './mobile-nav'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-site items-center justify-between gap-6 px-4 md:px-5">
        <div className="flex items-center gap-1">
          <MobileNav />
          <Logo />
        </div>
        <nav
          aria-label="Main"
          className="hidden gap-8 text-sm font-medium tracking-[0.04em] uppercase md:flex"
        >
          {MAIN_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="no-underline hover:text-amber">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="-mr-2 flex items-center">
          <Link
            href="/account"
            aria-label="Account"
            className="flex h-11 w-11 items-center justify-center hover:text-amber"
          >
            <UserIcon />
          </Link>
          <CartButton />
        </div>
      </div>
    </header>
  )
}
