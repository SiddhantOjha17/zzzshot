'use client'

import Image from 'next/image'
import { useState } from 'react'

import type { CatalogueImage } from '@/lib/catalogue'

/** Main photo with a thumbnail strip. Shows a labelled placeholder when there are no photos. */
export function Gallery({
  images,
  productName,
}: {
  images: CatalogueImage[]
  productName: string
}) {
  const [index, setIndex] = useState(0)

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/5] max-h-[760px] items-center justify-center border border-dashed border-cream/30 text-xs tracking-[0.1em] text-muted uppercase">
        [{productName} photos]
      </div>
    )
  }

  const current = images[index] ?? images[0]!
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="relative aspect-[4/5] max-h-[760px] overflow-hidden bg-surface">
        <Image
          key={current.src}
          src={current.src}
          alt={current.alt}
          fill
          priority={index === 0}
          sizes="(min-width: 761px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      {images.length > 1 ? (
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <li key={img.src} className="flex-none">
              <button
                type="button"
                aria-label={`Show photo ${i + 1}: ${img.alt}`}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className="relative block h-[88px] w-[72px] overflow-hidden border-2 border-transparent bg-surface opacity-70 aria-pressed:border-amber aria-pressed:opacity-100"
              >
                <Image src={img.src} alt="" fill sizes="72px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
