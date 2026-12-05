'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { formatINR } from '@/lib/money'
import type { PaymentMethod, Quote } from '@/lib/quote'
import { cn } from '@/lib/cn'

const OPTIONS: { id: PaymentMethod; title: string; sub: string }[] = [
  { id: 'upi', title: 'UPI', sub: 'Google Pay, PhonePe, Paytm or any UPI app' },
  { id: 'card', title: 'Credit or debit card', sub: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', title: 'Netbanking', sub: 'All major banks' },
  { id: 'cod', title: 'Cash on delivery', sub: 'Pay when it arrives' },
]

/** Step 3: choose how to pay, then place the order. */
export function PaymentStep({
  quote,
  method,
  onMethod,
  onPlace,
  placing,
  error,
}: {
  quote: Quote | null
  method: PaymentMethod | null
  onMethod: (m: PaymentMethod) => void
  onPlace: () => void
  placing: boolean
  error: string | null
}) {
  const problems = quote?.problems ?? []
  const total = quote ? formatINR(quote.total) : '₹XXX'
  const canPlace = !!quote && !!method && problems.length === 0 && !placing

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (canPlace) onPlace()
      }}
      className="flex flex-col gap-3.5"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Payment method</legend>
        {OPTIONS.map((o) => {
          const availability = quote?.methods[o.id]
          const disabled = !availability?.available
          const on = method === o.id
          const sub =
            o.id === 'cod' && !disabled
              ? `Pay when it arrives${quote && quote.codFeeIfChosen > 0 ? ` · ${formatINR(quote.codFeeIfChosen)} fee` : ''}`
              : disabled && availability?.reason
                ? availability.reason
                : o.sub
          return (
            <div
              key={o.id}
              className={cn(
                'rounded-[2px] border',
                on ? 'border-amber bg-surface' : 'border-cream/20',
                disabled && 'opacity-60',
              )}
            >
              <label
                className={cn(
                  'flex min-h-16 items-center gap-3 px-3.5 py-3',
                  disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                )}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value={o.id}
                  checked={on}
                  disabled={disabled}
                  onChange={() => onMethod(o.id)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-[18px] flex-none items-center justify-center rounded-full border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-amber',
                    on
                      ? 'border-amber after:size-2 after:rounded-full after:bg-amber'
                      : 'border-cream/50',
                  )}
                />
                <span className="flex flex-1 flex-col gap-0.5">
                  <b>{o.title}</b>
                  <span className="text-[13px] text-muted">{sub}</span>
                </span>
              </label>
              {on && o.id === 'cod' ? (
                <p className="text-soft px-3.5 pb-3.5 pl-11 text-sm">
                  Keep {total} ready in cash
                  {quote && quote.codFee > 0
                    ? `. It includes the ${formatINR(quote.codFee)} cash on delivery fee`
                    : ''}
                  .
                </p>
              ) : null}
            </div>
          )
        })}
      </fieldset>

      {problems.length > 0 || error ? (
        <ul role="alert" className="flex flex-col gap-1 text-sm text-red-300">
          {[...problems, ...(error ? [error] : [])].map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}

      <Button type="submit" size="lg" disabled={!canPlace} className="h-14 text-base">
        {placing
          ? 'Placing your order…'
          : method === 'cod'
            ? `Place order · ${total}`
            : `Pay ${total}`}
      </Button>
      <p className="text-xs text-muted">
        By placing this order you agree to our{' '}
        <Link href="/terms" className="text-soft">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/returns" className="text-soft">
          Refund policy
        </Link>
        .
      </p>
    </form>
  )
}
