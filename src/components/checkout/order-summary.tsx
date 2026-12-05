'use client'

import Image from 'next/image'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { fieldClasses } from '@/components/ui/field'
import { CreamSurface } from '@/components/ui/surface'
import { cartTotals } from '@/lib/cart'
import type { CartLine } from '@/lib/cart'
import { cn } from '@/lib/cn'
import { formatINR } from '@/lib/money'
import type { Quote } from '@/lib/quote'

/** The cream "Your order" panel: lines, discount code, totals. On phones it folds away behind a toggle. */
export function OrderSummary({
  lines,
  quote,
  taxNote,
  discountInput,
  onDiscountInput,
  onApplyDiscount,
  discountApplied,
  showCodFee,
  editable = true,
}: {
  lines: CartLine[]
  quote: Quote | null
  taxNote: string
  discountInput: string
  onDiscountInput: (v: string) => void
  onApplyDiscount: () => void
  discountApplied: boolean
  showCodFee: boolean
  editable?: boolean
}) {
  const [open, setOpen] = useState(false)
  // Until the server's quote arrives, show what the cart itself adds up to rather than a placeholder.
  const cartSubtotal = cartTotals(lines).subtotal
  const total = formatINR(quote ? quote.total : cartSubtotal)

  return (
    <aside
      aria-label="Order summary"
      className="order-last min-w-0 flex-[1_1_340px] max-md:order-first max-md:-mx-4 max-md:w-[calc(100%+32px)] max-md:flex-none"
    >
      <CreamSurface>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="order-summary-body"
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-14 w-full items-center justify-between gap-3 px-4 font-semibold md:hidden"
        >
          <span>{open ? 'Hide order summary' : 'Show order summary'}</span>
          <b className="font-display text-2xl font-extrabold">{total}</b>
        </button>
        <div
          id="order-summary-body"
          className={cn('flex-col gap-3.5 px-5 py-[22px]', open ? 'flex' : 'hidden md:flex')}
        >
          <h2 className="hidden font-display text-[28px] leading-none font-black uppercase md:block">
            Your order
          </h2>
          <ul className="flex flex-col gap-3">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3">
                <Image
                  src={l.imageSrc}
                  alt=""
                  width={56}
                  height={64}
                  className="h-16 w-14 bg-bg object-cover"
                />
                <div className="min-w-0 flex-1 text-sm leading-snug">
                  <p className="font-bold">
                    {l.name} · {l.packLabel}
                  </p>
                  <p className="text-muted-on-cream">
                    {l.mode === 'subscription' ? `Every ${l.frequencyLabel ?? ''}` : 'One-time'} ·
                    Qty {l.quantity}
                  </p>
                </div>
                <span className="font-display text-lg font-extrabold">
                  {formatINR(l.unitPrice === null ? null : l.unitPrice * l.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {editable ? (
            <form
              aria-label="Discount code"
              className="flex gap-2 border-t border-line-on-cream pt-3.5"
              onSubmit={(e) => {
                e.preventDefault()
                onApplyDiscount()
              }}
            >
              <label htmlFor="discount-code" className="sr-only">
                Discount code
              </label>
              <input
                id="discount-code"
                value={discountInput}
                onChange={(e) => onDiscountInput(e.target.value)}
                placeholder="Discount code"
                autoComplete="off"
                maxLength={32}
                className={cn(fieldClasses, 'h-12')}
              />
              <Button
                type="submit"
                variant="dark"
                size="sm"
                className="px-4 text-[13px] tracking-[0.08em]"
              >
                Apply
              </Button>
            </form>
          ) : null}
          {quote?.discountMessage ? (
            <p role="alert" className="-mt-1.5 text-sm text-red-800">
              {quote.discountMessage}
            </p>
          ) : null}
          {discountApplied && quote?.discountCode ? (
            <p role="status" className="-mt-1.5 text-sm font-semibold text-amber-on-cream">
              {quote.discountCode} applied.
            </p>
          ) : null}

          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-t border-line-on-cream pt-3.5 text-sm">
            <dt className="text-muted-on-cream">Subtotal</dt>
            <dd className="text-right">{formatINR(quote ? quote.subtotal : cartSubtotal)}</dd>
            {quote && quote.subscriptionSavings > 0 ? (
              <>
                <dt className="text-muted-on-cream">Subscription savings</dt>
                <dd className="text-right">−{formatINR(quote.subscriptionSavings)}</dd>
              </>
            ) : null}
            {quote && quote.discount > 0 ? (
              <>
                <dt className="text-muted-on-cream">Discount</dt>
                <dd className="text-right">−{formatINR(quote.discount)}</dd>
              </>
            ) : null}
            <dt className="text-muted-on-cream">Shipping</dt>
            <dd className="text-right">
              {quote
                ? quote.shipping === 0
                  ? 'Free'
                  : formatINR(quote.shipping)
                : '[₹XX or Free]'}
            </dd>
            {showCodFee && quote && quote.codFee > 0 ? (
              <>
                <dt className="text-muted-on-cream">Cash on delivery fee</dt>
                <dd className="text-right">{formatINR(quote.codFee)}</dd>
              </>
            ) : null}
          </dl>
          <div className="flex items-baseline justify-between border-t border-ink/30 pt-3">
            <span className="text-sm font-bold tracking-[0.08em] uppercase">Total</span>
            <b className="font-display text-[34px] font-black">{total}</b>
          </div>
          <p className="text-xs text-muted-on-cream">{taxNote}</p>
        </div>
      </CreamSurface>
    </aside>
  )
}
