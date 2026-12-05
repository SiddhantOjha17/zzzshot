'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { useCart } from '@/components/cart/cart-provider'
import { Button } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { PackPicker } from '@/components/ui/pack-picker'
import { buildCartLine } from '@/lib/cart-line'
import type { ProductView } from '@/lib/catalogue'
import { formatINR } from '@/lib/money'
import { CAFFEINE_WARNING } from '@/lib/site'

/** The cream product card in the home page's Shop section: pick a pack, add it to the cart. */
export function HomeShopCard({ product }: { product: ProductView }) {
  const { dispatch, openCart } = useCart()
  // Start on the middle pack (3 in the design), the one most people pick.
  const [packId, setPackId] = useState(
    product.packs[Math.min(1, product.packs.length - 1)]?.id ?? '',
  )
  const pack = product.packs.find((p) => p.id === packId)
  const photo = pack?.image ?? product.images[0]
  const perBottle = pack?.price == null ? null : Math.round(pack.price / pack.bottles)

  const label = !pack
    ? 'Not for sale yet'
    : pack.soldOut
      ? 'Sold out'
      : pack.price === null
        ? 'Not for sale yet'
        : `Add ${pack.label.toLowerCase()} to cart`

  return (
    <article
      data-surface="cream"
      className="flex min-w-0 flex-[999_1_560px] flex-wrap border border-cream bg-cream text-ink"
    >
      <div className="relative aspect-square max-h-[520px] min-w-0 flex-[1_1_280px] bg-bg">
        {photo ? (
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-[18px] px-5 py-6">
        <div className="flex flex-col gap-1">
          <Eyebrow>
            {product.volumeMl} ml{product.caffeineMg ? ` · ${product.caffeineMg} mg caffeine` : ''}
          </Eyebrow>
          <h3 className="font-display text-[38px] leading-[0.95] font-black uppercase md:text-5xl">
            {product.name}
          </h3>
          {product.shortDescription ? (
            <p className="text-[15px] text-muted-on-cream">{product.shortDescription}</p>
          ) : null}
        </div>

        <PackPicker packs={product.packs} value={packId} onChange={setPackId} />

        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-line-on-cream pt-3.5">
          <span className="font-display text-4xl leading-none font-extrabold">
            {formatINR(pack?.price)}
          </span>
          <span className="text-[13px] text-muted-on-cream">
            {formatINR(perBottle)} a bottle · Subscribe and save{' '}
            {product.subscriptionDiscountPercent ?? 'XX'}%
          </span>
        </div>

        <Button
          size="lg"
          block
          disabled={!pack?.buyable}
          onClick={() => {
            if (!pack) return
            dispatch({ type: 'add', line: buildCartLine({ product, pack, mode: 'one-time' }) })
            openCart()
          }}
        >
          {label}
        </Button>
        <p className="text-xs leading-normal text-muted-on-cream">{CAFFEINE_WARNING}</p>
        <div className="flex flex-wrap gap-x-5 text-sm font-semibold">
          <Link href={`/products/${product.slug}`} className="inline-flex min-h-9 items-center">
            Full details and nutrition
          </Link>
          <Link href={`/products/${product.slug}#faq`} className="inline-flex min-h-9 items-center">
            Questions? Read the FAQ
          </Link>
        </div>
      </div>
    </article>
  )
}
