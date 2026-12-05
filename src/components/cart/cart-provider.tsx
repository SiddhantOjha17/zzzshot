'use client'

import { createContext, useCallback, useContext, useMemo, useReducer, useState } from 'react'
import type { Dispatch, ReactNode } from 'react'

import { cartReducer, cartTotals } from '@/lib/cart'
import type { CartAction, CartLine, CartTotals } from '@/lib/cart'

type CartContextValue = {
  lines: CartLine[]
  totals: CartTotals
  dispatch: Dispatch<CartAction>
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  /** Paise. null = not decided yet. */
  freeShippingThreshold: number | null
  /** False until the owners switch orders on (before the FSSAI licence): checkout is blocked. */
  ordersOpen: boolean
  ordersClosedMessage: string
  /** Interval a line gets when it is switched to a subscription, e.g. "2 weeks". */
  defaultFrequencyLabel: string
}

const CartContext = createContext<CartContextValue | null>(null)

/**
 * Client-side cart state for the drawer UI. Step 5 swaps the source of truth to a
 * server-validated cart (prices are never trusted from the browser); the drawer
 * and these hooks keep their shape.
 */
type ProviderSettings = {
  freeShippingThreshold: number | null
  ordersOpen: boolean
  ordersClosedMessage: string
  defaultFrequencyLabel: string
}

export function CartProvider({
  children,
  freeShippingThreshold,
  ordersOpen,
  ordersClosedMessage,
  defaultFrequencyLabel,
}: { children: ReactNode } & ProviderSettings) {
  const [lines, dispatch] = useReducer(cartReducer, [])
  const [isOpen, setOpen] = useState(false)
  const openCart = useCallback(() => setOpen(true), [])
  const closeCart = useCallback(() => setOpen(false), [])
  const totals = useMemo(() => cartTotals(lines), [lines])

  const value = useMemo(
    () => ({
      lines,
      totals,
      dispatch,
      isOpen,
      openCart,
      closeCart,
      freeShippingThreshold,
      ordersOpen,
      ordersClosedMessage,
      defaultFrequencyLabel,
    }),
    [
      lines,
      totals,
      isOpen,
      openCart,
      closeCart,
      freeShippingThreshold,
      ordersOpen,
      ordersClosedMessage,
      defaultFrequencyLabel,
    ],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
