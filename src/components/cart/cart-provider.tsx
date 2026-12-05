'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import type { Dispatch, ReactNode } from 'react'

import { priceCartAction } from '@/actions/cart'
import { cartReducer, cartTotals, toStored } from '@/lib/cart'
import type { CartAction, CartLine, CartTotals, StoredLine } from '@/lib/cart'
import { CART_STORAGE_KEY, parseStoredCart, serializeCart } from '@/lib/cart-storage'

type CartContextValue = {
  lines: CartLine[]
  totals: CartTotals
  dispatch: Dispatch<CartAction>
  /** Corrections the server made (sold out, price changed, quantity capped). */
  notices: string[]
  /** False until the saved cart has been loaded and priced by the server. */
  hydrated: boolean
  /** Ask the server to price the cart again (after something may have changed). */
  refresh: () => void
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

type ProviderSettings = {
  freeShippingThreshold: number | null
  ordersOpen: boolean
  ordersClosedMessage: string
  defaultFrequencyLabel: string
}

// A short pause so a burst of clicks on + becomes one server call.
const REPRICE_DELAY_MS = 250

/**
 * The shopper's cart. The browser keeps only which packs, how each is bought and how many
 * (localStorage); every price shown comes from the server, which re-prices the cart on
 * load and after each change. Changes show instantly and are corrected if the server
 * disagrees, so a tampered or stale cart can never change what is charged.
 *
 * Production note: a browser-only cart cannot power abandoned-cart reminders or follow a
 * shopper to another device. See docs/launch-checklist.md.
 */
export function CartProvider({
  children,
  freeShippingThreshold,
  ordersOpen,
  ordersClosedMessage,
  defaultFrequencyLabel,
}: { children: ReactNode } & ProviderSettings) {
  const [lines, dispatchLines] = useReducer(cartReducer, [])
  const [notices, setNotices] = useState<string[]>([])
  const [isOpen, setOpen] = useState(false)
  const [changes, setChanges] = useState(0)
  const [hydrated, setHydrated] = useState(false)

  const linesRef = useRef(lines)
  useEffect(() => {
    linesRef.current = lines
  }, [lines])
  // Until the first server answer arrives we must not overwrite what is saved in the browser.
  const ready = useRef(false)
  const latestRequest = useRef(0)

  const reprice = useCallback(async (stored: StoredLine[]) => {
    const request = ++latestRequest.current
    try {
      const priced = await priceCartAction(stored)
      if (request !== latestRequest.current) return // a newer request superseded this one
      dispatchLines({ type: 'replace', lines: priced.lines })
      setNotices(priced.notices)
      ready.current = true
      setHydrated(true)
    } catch {
      if (request !== latestRequest.current) return
      setNotices(['We could not update your cart just now. Check your connection and try again.'])
    }
  }, [])

  // On load: bring back what this browser had, priced fresh by the server.
  useEffect(() => {
    const stored = parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY))
    if (stored.length === 0) {
      ready.current = true
      // Reading localStorage is an external system; there is nothing to wait for when it is empty.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHydrated(true)
    } else {
      // State is only set after the server answers, never synchronously inside this effect.
      void reprice(stored)
    }

    // Another tab changed the cart.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_STORAGE_KEY) return
      void reprice(parseStoredCart(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [reprice])

  // Save after every change.
  useEffect(() => {
    if (!ready.current) return
    window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines.map(toStored)))
  }, [lines])

  // After the shopper changes the cart, have the server confirm it.
  useEffect(() => {
    if (changes === 0) return
    const timer = setTimeout(() => void reprice(linesRef.current.map(toStored)), REPRICE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [changes, reprice])

  const dispatch = useCallback<Dispatch<CartAction>>((action) => {
    dispatchLines(action)
    if (action.type !== 'replace') setChanges((n) => n + 1)
  }, [])

  const refresh = useCallback(() => setChanges((n) => n + 1), [])
  const openCart = useCallback(() => setOpen(true), [])
  const closeCart = useCallback(() => {
    setOpen(false)
    setNotices([])
  }, [])
  const totals = useMemo(() => cartTotals(lines), [lines])

  const value = useMemo(
    () => ({
      lines,
      totals,
      dispatch,
      notices,
      hydrated,
      refresh,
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
      dispatch,
      notices,
      hydrated,
      refresh,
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
