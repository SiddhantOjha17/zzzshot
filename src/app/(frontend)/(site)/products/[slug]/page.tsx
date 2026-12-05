import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { BuyBox } from '@/components/product/buy-box'
import { Gallery } from '@/components/product/gallery'
import {
  ClaimsStrip,
  HowToDrinkSection,
  Nutrition,
  Questions,
  WhatIsInIt,
} from '@/components/product/sections'
import { getProduct, getProducts } from '@/lib/catalogue'
import { getSiteSettings } from '@/lib/site-settings'

type Params = { slug: string }

// Pages for products added later are built on first visit.
export async function generateStaticParams(): Promise<Params[]> {
  return (await getProducts()).map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  if (!product) return {}
  const description =
    product.seo.description ??
    `${product.name}: ${product.ingredients.join(', ').toLowerCase()}. ${product.volumeMl} ml${product.caffeineMg ? `, ${product.caffeineMg} mg caffeine` : ''}.`
  const image = product.seo.image ?? product.images[0]
  return {
    title: product.seo.title ?? product.name,
    description,
    openGraph: {
      title: product.seo.title ?? product.name,
      description,
      images: image ? [{ url: image.src, alt: image.alt }] : undefined,
    },
  }
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const [product, settings] = await Promise.all([
    getProduct((await params).slug),
    getSiteSettings(),
  ])
  if (!product) notFound()

  return (
    <div>
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex max-w-site gap-2 px-4 py-4 text-[13px] text-muted md:px-5"
      >
        <Link href="/shop" className="text-muted">
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-cream" aria-current="page">
          {product.name}
        </span>
      </nav>

      <section
        aria-label="Buy"
        className="mx-auto flex max-w-site flex-wrap items-start gap-x-10 gap-y-6 pb-14 md:px-5"
      >
        <div className="min-w-0 flex-[1_1_520px]">
          <Gallery images={product.images} productName={product.name} />
        </div>
        <BuyBox
          product={product}
          frequencies={settings.frequencies.map((f) => f.label)}
          taxNote={settings.taxNote}
          deliveryEstimate={settings.deliveryEstimate}
        />
      </section>

      <ClaimsStrip product={product} />
      <WhatIsInIt product={product} />
      <Nutrition product={product} />
      <HowToDrinkSection product={product} />
      <Questions product={product} />
    </div>
  )
}
