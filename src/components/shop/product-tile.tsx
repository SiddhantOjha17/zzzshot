import Image from 'next/image'
import Link from 'next/link'

import { EmailSignup } from '@/components/forms/email-signup'
import { AvailableTile } from './available-tile'
import { Eyebrow } from '@/components/ui/eyebrow'
import type { ProductView } from '@/lib/catalogue'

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

  return <AvailableTile product={product} />
}
