import Image from 'next/image'
import Link from 'next/link'

import { EmailSignup } from '@/components/forms/email-signup'
import { ButtonLink } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { ArrowRightIcon } from '@/components/ui/icons'
import type { ProductView } from '@/lib/catalogue'
import { formatINR } from '@/lib/money'

const nameClass = 'font-display text-[38px] leading-[0.95] font-black uppercase md:text-5xl'

/** One product in the shop grid: cream card when it is on sale, dashed when coming soon. */
export function ProductTile({ product }: { product: ProductView }) {
  const photo = product.images[0]
  const href = `/products/${product.slug}`
  const spec = `${product.volumeMl} ml${product.caffeineMg ? ` · ${product.caffeineMg} mg caffeine` : ''}`

  if (product.status === 'coming-soon') {
    return (
      <article className="flex flex-col border border-dashed border-cream/30">
        <div className="flex aspect-[5/4] items-center justify-center border-b border-dashed border-cream/30 p-4 text-center text-xs tracking-[0.1em] text-muted uppercase">
          {photo ? (
            <Image
              src={photo.src}
              alt={photo.alt}
              width={800}
              height={640}
              className="size-full object-cover"
            />
          ) : (
            `[${product.name} photo]`
          )}
        </div>
        <div className="flex flex-1 flex-col gap-4 px-5 py-[22px]">
          <div className="flex flex-col gap-1">
            <Eyebrow className="text-amber">Coming in {product.launchMonth ?? '[MONTH]'}</Eyebrow>
            <h2 className={nameClass}>
              <Link href={href} className="no-underline">
                {product.name}
              </Link>
            </h2>
            <p className="text-[15px] text-muted">
              {spec}
              {product.sweetener && product.sweetener !== 'None'
                ? ` · Sweetened with ${product.sweetener.toLowerCase()}`
                : ''}
            </p>
          </div>
          <div className="mt-auto border-t border-line pt-4">
            <EmailSignup
              id={`notify-${product.slug}`}
              source="notify"
              productId={product.id}
              label="Get an email the day it is out."
              buttonLabel="Notify me"
              variant="ghost"
            />
          </div>
        </div>
      </article>
    )
  }

  return (
    <article data-surface="cream" className="flex flex-col bg-cream text-ink">
      <Link
        href={href}
        className="relative block aspect-[5/4] overflow-hidden bg-bg"
        aria-label={product.name}
      >
        {photo ? (
          <Image
            src={(product.packs.find((p) => p.bottles === 3)?.image ?? photo).src}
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
        <ul className="flex flex-wrap gap-1.5">
          {product.packs.map((p) => (
            <li
              key={p.id}
              className="border border-ink/25 px-2.5 py-1 text-xs font-semibold tracking-[0.06em] uppercase"
            >
              {p.label}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-on-cream pt-4">
          <p className="text-sm text-muted-on-cream">
            From{' '}
            <b className="font-display text-[32px] font-extrabold text-ink">
              {formatINR(product.fromPrice)}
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
