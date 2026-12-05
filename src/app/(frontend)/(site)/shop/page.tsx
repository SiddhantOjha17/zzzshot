import type { Metadata } from 'next'

import { CompareTable } from '@/components/shop/compare-table'
import { ProductTile } from '@/components/shop/product-tile'
import { Eyebrow } from '@/components/ui/eyebrow'
import { KeepRefrigeratedBand } from '@/components/ui/keep-refrigerated'
import { getProducts } from '@/lib/catalogue'
import { getSiteSettings } from '@/lib/site-settings'
import { joinWithOr } from '@/lib/text'

export const metadata: Metadata = {
  title: 'Shop',
  description:
    '60 ml cold brew shots made with beans from Chikmagalur and Coorg. Buy once, or subscribe and we deliver on your schedule.',
}

export default async function ShopPage() {
  const [products, settings] = await Promise.all([getProducts(), getSiteSettings()])
  const subscribable = products.find((p) => p.status === 'available')
  const packSizes = subscribable?.packs.map((p) => String(p.bottles)) ?? []
  const saving = subscribable?.subscriptionDiscountPercent ?? null

  return (
    <>
      <section className="border-b border-line lanes">
        <div className="mx-auto flex max-w-site flex-wrap items-end justify-between gap-x-12 gap-y-5 px-4 pt-10 pb-8 md:px-5 md:pt-12 md:pb-10">
          <div className="flex flex-col gap-3.5">
            <Eyebrow rule>
              Shop · {products.length} {products.length === 1 ? 'product' : 'products'}
            </Eyebrow>
            <h1 className="font-display text-5xl leading-[0.88] font-black uppercase md:text-[clamp(56px,8vw,112px)]">
              Cold brew shots
            </h1>
          </div>
          <p className="max-w-[400px]">
            60 ml bottles, made with beans from Chikmagalur and Coorg. Buy once, or subscribe and we
            deliver on your schedule.
          </p>
        </div>
      </section>

      <section aria-label="Products">
        <div className="mx-auto grid max-w-site grid-cols-[repeat(auto-fit,minmax(min(360px,100%),1fr))] gap-4 px-4 py-11 md:px-5 md:py-16">
          {products.map((p) => (
            <ProductTile key={p.id} product={p} />
          ))}
        </div>
      </section>

      {products.length > 1 ? (
        <section aria-labelledby="compare-h" className="border-t border-line">
          <div className="mx-auto flex max-w-site flex-col gap-6 px-4 py-11 md:px-5 md:py-16">
            <h2
              id="compare-h"
              className="font-display text-[34px] leading-[0.95] font-black uppercase md:text-[clamp(40px,5vw,64px)]"
            >
              Which one?
            </h2>
            <CompareTable products={products} />
          </div>
        </section>
      ) : null}

      <section id="subscribe" aria-labelledby="subscribe-h" className="bg-surface">
        <div className="mx-auto flex max-w-site flex-wrap gap-x-16 gap-y-7 px-4 py-11 md:px-5 md:py-16">
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5">
            <p
              id="subscribe-h"
              className="text-xs font-semibold tracking-[0.14em] text-muted-on-surface uppercase"
            >
              Subscriptions
            </p>
            <h2 className="font-display text-[34px] leading-[0.95] font-black uppercase md:text-[clamp(40px,5vw,64px)]">
              Never run out of the fridge.
            </h2>
            <p className="max-w-[420px]">
              Save {saving ?? 'XX'}% on every delivery. Choose a pack on the product page, then pick
              Subscribe.
            </p>
          </div>
          <ol className="flex min-w-0 flex-[1_1_460px] flex-col">
            {[
              `Pick a pack of ${joinWithOr(packSizes.length ? packSizes : ['1', '3', '6'])}, and how often: every ${joinWithOr(settings.frequencies.map((f) => f.label))}.`,
              'We deliver on that schedule, at the subscriber price.',
              'Pause, skip a delivery or cancel from your account, any time.',
            ].map((text, i) => (
              <li
                key={text}
                className="flex items-baseline gap-5 border-t border-cream/15 py-4 last:border-b"
              >
                <span className="font-display text-[22px] font-extrabold text-amber">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <KeepRefrigeratedBand />
    </>
  )
}
