'use client'

import Image from 'next/image'
import { useState } from 'react'

import type { CatalogueImage } from '@/lib/catalogue'

/**
 * Main photo with a thumbnail strip. Picking a pack in the buy box passes that pack's photo in
 * as `followImage`, and the main photo switches to it; clicking a thumbnail still browses freely.
 * Shows a labelled placeholder when there are no photos.
 */
export function Gallery({
  images,
  productName,
  followImage = null,
}: {
  images: CatalogueImage[]
  productName: string
  followImage?: CatalogueImage | null
}) {
  const [shownSrc, setShownSrc] = useState<string | null>(followImage?.src ?? null)
  const [lastFollowed, setLastFollowed] = useState<string | null>(followImage?.src ?? null)

  // When the chosen pack changes, show its photo. (Setting state while rendering is React's
  // recommended way to reset state from a changed prop; it avoids a flash of the old photo.)
  if ((followImage?.src ?? null) !== lastFollowed) {
    setLastFollowed(followImage?.src ?? null)
    setShownSrc(followImage?.src ?? null)
  }

  if (images.length === 0 && !followImage) {
    return (
      <div className="flex aspect-[4/5] max-h-[760px] items-center justify-center border border-dashed border-cream/30 text-xs tracking-[0.1em] text-muted uppercase">
        [{productName} photos]
      </div>
    )
  }

  const shown =
    images.find((i) => i.src === shownSrc) ??
    (followImage && followImage.src === shownSrc ? followImage : null) ??
    images[0] ??
    followImage!

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="relative aspect-[4/5] max-h-[760px] overflow-hidden bg-surface">
        <Image
          key={shown.src}
          src={shown.src}
          alt={shown.alt}
          fill
          priority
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
                aria-pressed={img.src === shown.src}
                onClick={() => setShownSrc(img.src)}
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
