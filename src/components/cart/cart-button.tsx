'use client'

import { BagIcon } from '@/components/ui/icons'

import { useCart } from './cart-provider'

export function CartButton() {
  const { totals, openCart } = useCart()
  const label = `Cart, ${totals.count} ${totals.count === 1 ? 'item' : 'items'}`
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={label}
      aria-haspopup="dialog"
      className="flex h-11 items-center gap-1.5 px-2 hover:text-amber"
    >
      <BagIcon />
      <span className="font-display text-lg font-extrabold" aria-hidden="true">
        {totals.count}
      </span>
    </button>
  )
}
