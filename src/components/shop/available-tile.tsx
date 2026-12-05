'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { ButtonLink } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { ArrowRightIcon } from '@/components/ui/icons'
import type { ProductView } from '@/lib/catalogue'
import { formatINR } from '@/lib/money'

const nameClass = 'font-display text-[38px] leading-[0.95] font-black uppercase md:text-5xl'

/**
 * The cream card for a product that is on sale. Picking a pack changes the photo and shows
 * that pack's price; with nothing picked it shows the 3-pack photo and the "from" price.
 */
export function AvailableTile({ product }: { product: ProductView }) {
  const [packId, setPackId] = useState<string | null>(null)
  const href = `/products/${product.slug}`
  const pack = product.packs.find((p) => p.id === packId) ?? null
  const fallback = product.packs.find((p) => p.bottles === 3) ?? product.packs[0]
  const photo = pack?.image ?? fallback?.image ?? product.images[0]
  const spec = `${product.volumeMl} ml${product.caffeineMg ? ` · ${product.caffeineMg} mg caffeine` : ''}`

  return (
    <article data-surface="cream" className="flex flex-col bg-cream text-ink">
      <Link
        href={href}
        className="relative block aspect-[5/4] overflow-hidden bg-bg"
        aria-label={product.name}
      >
        {photo ? (
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 761px) 45vw, 100vw"
            className="object-cover"
          />
        ) : null}
        <span className="absolute top-3 left-3 bg-amber px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] text-bg uppercase">
          Subscribe · save {product.subscriptionDiscountPercent ?? 'XX'}%
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-4 px-5 py-[22px]">
        <div className="flex flex-col gap-1">
          <Eyebrow>{spec}</Eyebrow>
          <h2 className={nameClass}>
            <Link href={href} className="no-underline">
              {product.name}
            </Link>
          </h2>
          {product.shortDescription ? (
            <p className="text-[15px] text-muted-on-cream">{product.shortDescription}</p>
          ) : null}
        </div>

        <ul aria-label="Pack sizes" className="flex flex-wrap gap-1.5">
          {product.packs.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={p.id === packId}
                disabled={p.soldOut}
                onClick={() => setPackId(p.id === packId ? null : p.id)}
                className="min-h-11 border border-ink/25 px-3 text-xs font-semibold tracking-[0.06em] uppercase disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-cream"
              >
                {p.label}
                {p.soldOut ? <span className="sr-only"> (sold out)</span> : null}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-on-cream pt-4">
          <p className="text-sm text-muted-on-cream" aria-live="polite">
            {pack ? `${pack.label} · ` : 'From '}
            <b className="font-display text-[32px] font-extrabold text-ink">
              {formatINR(pack ? pack.price : product.fromPrice)}
            </b>
          </p>
          <ButtonLink href={href} size="sm">
            Choose pack <ArrowRightIcon size={16} />
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}
