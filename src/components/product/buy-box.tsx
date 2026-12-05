'use client'

import { useId, useState } from 'react'

import { useCart } from '@/components/cart/cart-provider'
import { EmailSignup } from '@/components/forms/email-signup'
import { Button } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { SnowflakeIcon, TruckIcon } from '@/components/ui/icons'
import { PackPicker } from '@/components/ui/pack-picker'
import { QuantityStepper } from '@/components/ui/quantity-stepper'
import { buildCartLine } from '@/lib/cart-line'
import type { PurchaseMode } from '@/lib/cart'
import type { ProductView } from '@/lib/catalogue'
import { cn } from '@/lib/cn'
import { formatINR } from '@/lib/money'
import { CAFFEINE_WARNING } from '@/lib/site'

type Props = {
  product: ProductView
  frequencies: string[]
  taxNote: string
  deliveryEstimate: string
  /** The fixed add-to-cart bar for phones. Off for previews that show several buy boxes. */
  mobileBar?: boolean
  /** Controlled pack choice, so the photo gallery can follow it. Leave out to let the box manage it. */
  packId?: string
  onPackChange?: (id: string) => void
}

export function defaultPackId(product: ProductView): string {
  const inStock = product.packs.filter((p) => !p.soldOut)
  // The middle pack is the one most people pick; fall back to whatever is left.
  return (inStock[Math.min(1, inStock.length - 1)] ?? product.packs[0])?.id ?? ''
}

/** The cream buy box, plus the sticky bar shown on phones. One state drives both. */
export function BuyBox({
  product,
  frequencies,
  taxNote,
  deliveryEstimate,
  mobileBar = true,
  packId: controlledPackId,
  onPackChange,
}: Props) {
  const uid = useId()
  const { dispatch, openCart } = useCart()
  const comingSoon = product.status === 'coming-soon'
  const offered = product.subscriptionDiscountPercent !== null

  const [ownPackId, setOwnPackId] = useState(() => defaultPackId(product))
  const packId = controlledPackId ?? ownPackId
  const setPackId = onPackChange ?? setOwnPackId
  const [mode, setMode] = useState<PurchaseMode>(offered ? 'subscription' : 'one-time')
  const [freq, setFreq] = useState(0)
  const [wantedQty, setQty] = useState(1)

  const pack = product.packs.find((p) => p.id === packId)
  // Never more than the pack allows (per-line limit and what is in stock).
  const maxQty = Math.max(1, pack?.maxQuantity ?? 1)
  const qty = Math.min(wantedQty, maxQty)
  const subscribing = mode === 'subscription' && offered && pack?.subscriptionPrice != null
  const price = subscribing ? pack?.subscriptionPrice : pack?.price
  const perBottle = price == null || !pack ? null : Math.round(price / pack.bottles)
  const frequency = frequencies[freq] ?? frequencies[0] ?? null

  const addLabel = !pack
    ? 'Not for sale yet'
    : pack.soldOut
      ? 'Sold out'
      : pack.price === null
        ? 'Not for sale yet'
        : subscribing
          ? `Subscribe · ${pack.label.toLowerCase()}`
          : `Add ${pack.label.toLowerCase()} to cart`

  function add() {
    if (!pack?.buyable) return
    dispatch({
      type: 'add',
      line: buildCartLine({
        product,
        pack,
        mode: subscribing ? 'subscription' : 'one-time',
        frequencyLabel: frequency,
        quantity: qty,
      }),
    })
    openCart()
  }

  const barSummary = comingSoon
    ? `Coming in ${product.launchMonth ?? '[MONTH]'}`
    : pack
      ? `${pack.label.toLowerCase()} · ${subscribing ? `every ${frequency ?? ''}` : 'one-time'}`
      : ''

  return (
    <>
      <div
        data-surface="cream"
        className="box-border flex min-w-0 flex-[1_1_400px] flex-col gap-5 self-start bg-cream px-6 py-7 text-ink md:sticky md:top-[84px]"
      >
        <div className="flex flex-col gap-1.5">
          <Eyebrow>
            {product.volumeMl} ml{product.caffeineMg ? ` · ${product.caffeineMg} mg caffeine` : ''}
          </Eyebrow>
          <h1 className="font-display text-[46px] leading-[0.92] font-black uppercase md:text-[64px]">
            {product.name}
          </h1>
          {product.shortDescription ? (
            <p className="text-[15px] text-muted-on-cream">{product.shortDescription}</p>
          ) : null}
        </div>

        {comingSoon ? (
          <EmailSignup
            id="pdp-notify"
            source="notify"
            productId={product.id}
            label={`Coming in ${product.launchMonth ?? '[MONTH]'}. Get an email the day it is out.`}
            buttonLabel="Notify me"
            size="lg"
          />
        ) : (
          <>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-[40px] leading-none font-extrabold">
                {formatINR(price)}
              </span>
              {subscribing ? (
                <>
                  <span className="text-[15px] text-muted-on-cream line-through">
                    {formatINR(pack?.price)}
                  </span>
                  <span className="text-[13px] font-bold tracking-[0.06em] text-amber-on-cream uppercase">
                    Save {product.subscriptionDiscountPercent}%
                  </span>
                </>
              ) : null}
              <span className="basis-full text-[13px] text-muted-on-cream">
                {formatINR(perBottle)} a bottle · {taxNote}
              </span>
            </div>

            <PackPicker packs={product.packs} value={packId} onChange={setPackId} />

            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-2 text-xs font-bold tracking-[0.12em] uppercase">
                How to buy
              </legend>
              {(
                [
                  {
                    id: 'subscription' as const,
                    title: `Subscribe and save ${product.subscriptionDiscountPercent ?? 'XX'}%`,
                    sub: 'Pause, skip or cancel any time.',
                    price: pack?.subscriptionPrice,
                    disabled: !offered,
                  },
                  {
                    id: 'one-time' as const,
                    title: 'One-time purchase',
                    sub: 'Buy once, no schedule.',
                    price: pack?.price,
                    disabled: false,
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={cn(
                    'flex min-h-16 cursor-pointer items-center gap-3 rounded-[2px] border border-ink/30 px-3.5 py-3',
                    'has-[:checked]:border-ink has-[:checked]:bg-cream-raised has-[:checked]:outline has-[:checked]:outline-1 has-[:checked]:outline-ink',
                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-on-cream',
                    opt.disabled && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <input
                    type="radio"
                    name={`purchase-mode-${uid}`}
                    value={opt.id}
                    checked={mode === opt.id}
                    disabled={opt.disabled}
                    onChange={() => setMode(opt.id)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="flex size-[18px] flex-none items-center justify-center rounded-full border-2 border-ink peer-checked:after:size-2 peer-checked:after:rounded-full peer-checked:after:bg-ink"
                  />
                  <span className="flex flex-1 flex-col gap-0.5 text-left">
                    <span className="text-[15px] font-bold">{opt.title}</span>
                    <span className="text-[13px] text-muted-on-cream">{opt.sub}</span>
                  </span>
                  <span className="font-display text-[22px] font-extrabold">
                    {formatINR(opt.price)}
                  </span>
                </label>
              ))}
              {subscribing ? (
                <div className="flex flex-col gap-2 pt-1">
                  <p className="text-[13px] font-semibold">Deliver every</p>
                  <div className="flex flex-wrap gap-2">
                    {frequencies.map((label, i) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={i === freq}
                        onClick={() => setFreq(i)}
                        className="min-h-11 rounded-[2px] border border-ink/30 px-4 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-cream"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </fieldset>

            <div className="flex gap-2.5">
              <QuantityStepper value={qty} onChange={setQty} max={maxQty} size="lg" />
              <Button size="lg" className="flex-1" disabled={!pack?.buyable} onClick={add}>
                {addLabel}
              </Button>
            </div>

            {pack?.soldOut ? (
              <EmailSignup
                id={`restock-${uid}`}
                source="notify"
                productId={product.id}
                label="This pack is sold out. Get an email when it is back."
                buttonLabel="Notify me"
                variant="dark"
              />
            ) : null}
          </>
        )}

        <p className="-mt-1 border-l-[3px] border-amber-on-cream pl-2.5 text-xs leading-normal text-muted-on-cream">
          {CAFFEINE_WARNING}
        </p>

        <ul className="flex flex-col border-t border-line-on-cream text-sm">
          <li className="flex gap-3 border-b border-line-on-cream py-3">
            <SnowflakeIcon className="mt-0.5 flex-none" />
            <span>
              <b>Keep refrigerated.</b> Put it in the fridge as soon as it arrives.
            </span>
          </li>
          <li className="flex gap-3 border-b border-line-on-cream py-3">
            <TruckIcon className="mt-0.5 flex-none" />
            <span>{deliveryEstimate}</span>
          </li>
        </ul>
      </div>

      {/* Phone: sticky bar with price, what is selected, and the main action. */}
      {mobileBar ? (
        <div
          data-mobile-bar
          className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-cream/20 bg-bg px-4 py-2.5 md:hidden"
        >
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="font-display text-2xl font-extrabold">
              {comingSoon ? '' : formatINR(price)}
            </span>
            <span className="truncate text-xs text-muted">{barSummary}</span>
          </div>
          {comingSoon ? (
            <Button
              size="sm"
              onClick={() => {
                const field = document.getElementById('pdp-notify')
                field?.scrollIntoView({ block: 'center' })
                field?.focus()
              }}
            >
              Notify me
            </Button>
          ) : (
            <Button size="sm" disabled={!pack?.buyable} onClick={add}>
              {pack?.soldOut ? 'Sold out' : 'Add to cart'}
            </Button>
          )}
        </div>
      ) : null}
    </>
  )
}
