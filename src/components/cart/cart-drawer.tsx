'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useId, useRef } from 'react'

import { Button, buttonClasses, ButtonLink } from '@/components/ui/button'
import { ArrowRightIcon, CloseIcon } from '@/components/ui/icons'
import { QuantityStepper } from '@/components/ui/quantity-stepper'
import { CreamSurface } from '@/components/ui/surface'
import { shippingProgress } from '@/lib/cart'
import type { CartLine } from '@/lib/cart'
import { cn } from '@/lib/cn'
import { formatINR } from '@/lib/money'

import { useCart } from './cart-provider'

function CartLineItem({ line }: { line: CartLine }) {
  const { dispatch, closeCart, defaultFrequencyLabel } = useCart()
  const isSubscription = line.mode === 'subscription'
  const lineTotal = line.unitPrice === null ? null : line.unitPrice * line.quantity

  return (
    <li className="flex flex-col gap-3 border-b border-line py-[18px]">
      <div className="flex gap-3.5">
        <Image
          src={line.imageSrc}
          alt={line.imageAlt}
          width={76}
          height={92}
          sizes="76px"
          className="h-[92px] w-[76px] flex-none bg-surface object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <Link
              href={`/products/${line.productSlug}`}
              onClick={closeCart}
              className="font-display text-[22px] leading-none font-extrabold uppercase no-underline"
            >
              {line.name}
            </Link>
            <span className="font-display text-xl font-extrabold">{formatINR(lineTotal)}</span>
          </div>
          <div className="text-[13px] text-muted">{line.packLabel}</div>
          <div
            className={cn(
              'text-[13px] font-semibold',
              isSubscription ? 'text-amber' : 'text-muted',
            )}
          >
            {isSubscription
              ? `Subscription · every ${line.frequencyLabel ?? defaultFrequencyLabel} · save ${line.discountPercent ?? 'XX'}%`
              : 'One-time purchase'}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-3">
            <QuantityStepper
              value={line.quantity}
              max={line.maxQuantity}
              onChange={(quantity) => dispatch({ type: 'set-quantity', id: line.id, quantity })}
            />
            <button
              type="button"
              onClick={() => dispatch({ type: 'remove', id: line.id })}
              className="min-h-10 px-1 text-[13px] text-muted underline"
            >
              Remove
              <span className="sr-only">
                {' '}
                {line.name}, {line.packLabel}
              </span>
            </button>
          </div>
        </div>
      </div>
      {!isSubscription && line.canSubscribe ? (
        <button
          type="button"
          onClick={() =>
            dispatch({
              type: 'switch-to-subscription',
              id: line.id,
              frequencyLabel: defaultFrequencyLabel,
            })
          }
          className="flex min-h-11 items-center justify-between gap-3 rounded-[2px] border border-dashed border-cream/30 bg-surface px-3 py-2 text-left text-[13px]"
        >
          <span>Subscribe instead and save {line.discountPercent ?? 'XX'}% on this item</span>
          <span className="text-xs font-bold tracking-[0.06em] text-amber uppercase">Switch</span>
        </button>
      ) : null}
    </li>
  )
}

export function CartDrawer() {
  const {
    lines,
    totals,
    notices,
    isOpen,
    closeCart,
    freeShippingThreshold,
    ordersOpen,
    ordersClosedMessage,
  } = useCart()
  const ref = useRef<HTMLDialogElement>(null)
  // Unique so two drawers on one page (the UI preview) never share an id.
  const titleId = useId()

  // The native <dialog> gives us the focus trap, Escape to close and an inert page behind it.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  const progress = shippingProgress(totals.subtotal, freeShippingThreshold)
  const remaining =
    totals.subtotal !== null && freeShippingThreshold !== null
      ? Math.max(0, freeShippingThreshold - totals.subtotal)
      : null

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={closeCart}
      // The dialog is exactly as wide as the panel, so a click on the dialog itself is a backdrop click.
      onClick={(e) => e.target === e.currentTarget && closeCart()}
      className="m-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-[440px] animate-drawer-in overflow-hidden border-l border-cream/15 bg-bg p-0 text-cream backdrop:animate-fade-in backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 flex-none items-center justify-between border-b border-line pr-2 pl-5">
          <h2 id={titleId} className="font-display text-[30px] leading-none font-black uppercase">
            Your cart <span className="text-amber">{totals.count}</span>
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="flex h-11 w-11 items-center justify-center"
          >
            <CloseIcon />
          </button>
        </div>

        {notices.length > 0 ? (
          <ul
            role="status"
            className="flex flex-none flex-col gap-1 border-b border-line bg-surface px-5 py-3 text-[13px]"
          >
            {notices.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        ) : null}

        {lines.length > 0 ? (
          <>
            <div className="flex flex-none flex-col gap-2 border-b border-line px-5 py-3.5 text-[13px]">
              {remaining === 0 ? (
                <p>
                  <b>You have free shipping.</b>
                </p>
              ) : (
                <p>
                  You are <b>{formatINR(remaining)}</b> away from free shipping.
                </p>
              )}
              <div
                role="progressbar"
                aria-label="Progress to free shipping"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-1.5 overflow-hidden bg-surface"
              >
                <div
                  className="-ml-1 h-full origin-left -skew-x-[24deg] bg-amber"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <ul className="min-h-0 flex-1 overflow-y-auto px-5">
              {lines.map((line) => (
                <CartLineItem key={line.id} line={line} />
              ))}
            </ul>

            <CreamSurface className="flex flex-none flex-col gap-2.5 px-5 pt-[18px] pb-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold tracking-[0.08em] uppercase">Subtotal</span>
                <span className="font-display text-[30px] font-extrabold">
                  {formatINR(totals.subtotal)}
                </span>
              </div>
              {totals.hasSubscription ? (
                <div className="flex justify-between text-[13px] text-muted-on-cream">
                  <span>Subscription savings</span>
                  <span>−{totals.savings === null ? '₹XX' : formatINR(totals.savings)}</span>
                </div>
              ) : null}
              <p className="text-xs text-muted-on-cream">
                Shipping and any discount code at checkout. [Tax note]
              </p>
              {ordersOpen ? (
                <ButtonLink href="/checkout" size="lg" block onClick={closeCart}>
                  Checkout <ArrowRightIcon />
                </ButtonLink>
              ) : (
                <>
                  <Button size="lg" block disabled>
                    Checkout
                  </Button>
                  <p role="status" className="text-center text-sm font-semibold">
                    {ordersClosedMessage}
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={closeCart}
                className="min-h-9 self-center text-sm font-semibold underline"
              >
                Continue shopping
              </button>
            </CreamSurface>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-start gap-[18px] px-5 py-10">
            <p className="font-display text-[56px] leading-[0.9] font-black uppercase">
              Nothing here yet.
            </p>
            <p className="text-muted">Pick a pack of 1, 3 or 6. Subscribers save XX%.</p>
            <Link
              href="/shop"
              onClick={closeCart}
              className={cn(buttonClasses({ size: 'md' }), 'px-[26px]')}
            >
              Shop Cold Brew
            </Link>
          </div>
        )}
      </div>
    </dialog>
  )
}
