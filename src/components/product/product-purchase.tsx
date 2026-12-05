'use client'

import { useState } from 'react'

import type { ProductView } from '@/lib/catalogue'

import { BuyBox, defaultPackId } from './buy-box'
import { Gallery } from './gallery'

/** The photo gallery and the buy box side by side, sharing the chosen pack so the photo follows it. */
export function ProductPurchase({
  product,
  frequencies,
  taxNote,
  deliveryEstimate,
}: {
  product: ProductView
  frequencies: string[]
  taxNote: string
  deliveryEstimate: string
}) {
  const [packId, setPackId] = useState(() => defaultPackId(product))
  const pack = product.packs.find((p) => p.id === packId)

  return (
    <>
      <div className="min-w-0 flex-[1_1_520px]">
        <Gallery
          images={product.images}
          productName={product.name}
          followImage={pack?.image ?? null}
        />
      </div>
      <BuyBox
        product={product}
        frequencies={frequencies}
        taxNote={taxNote}
        deliveryEstimate={deliveryEstimate}
        packId={packId}
        onPackChange={setPackId}
      />
    </>
  )
}
