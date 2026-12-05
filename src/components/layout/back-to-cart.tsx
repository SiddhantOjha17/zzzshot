'use client'

import { useCart } from '@/components/cart/cart-provider'
import { ArrowLeftIcon } from '@/components/ui/icons'

export function BackToCart() {
  const { openCart } = useCart()
  return (
    <button
      type="button"
      onClick={openCart}
      aria-haspopup="dialog"
      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-amber"
    >
      <ArrowLeftIcon />
      Back to cart
    </button>
  )
}
