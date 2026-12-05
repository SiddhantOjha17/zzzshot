import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import type { Payload } from 'payload'

import type { Media, Product, Variant } from '@/payload-types'

import { MAX_LINE_QUANTITY } from './cart'
import { rupeesToPaise } from './money'

/**
 * What the storefront needs to render products, in plain serialisable data.
 * Money is integer paise here. null means "the owners have not set it yet".
 */
export type CatalogueImage = {
  src: string
  alt: string
  width: number | null
  height: number | null
}

export type Pack = {
  id: string
  label: string
  bottles: number
  /** One-time price for the whole pack. */
  price: number | null
  /** Price for the whole pack when subscribing. null if the product has no subscription offer. */
  subscriptionPrice: number | null
  image: CatalogueImage | null
  /** Out of stock or paused by the owners. */
  soldOut: boolean
  /** Can be put in a cart right now. */
  buyable: boolean
  /**
   * Most one order line can hold: at most MAX_LINE_QUANTITY, and never more than is in stock.
   * Deliberately not the raw stock count, which is not public.
   */
  maxQuantity: number
}

export type ProductView = {
  id: string
  slug: string
  name: string
  status: 'available' | 'coming-soon'
  launchMonth: string | null
  shortDescription: string | null
  volumeMl: number
  caffeineMg: number | null
  sweetener: string | null
  images: CatalogueImage[]
  /** The "Subscribe and save N%". null = not set: the design's XX% placeholder is shown, disabled. */
  subscriptionDiscountPercent: number | null
  ingredients: string[]
  claims: { lead: string; rest: string }[]
  blend: { name: string; percent: number }[]
  specs: { label: string; value: string }[]
  nutrition: {
    servingSize: string
    servingsPerPack: string
    footnote: string
    rows: {
      label: string
      per100ml: string
      perServe: string
      rdaPercent: string
      indent: boolean
    }[]
  }
  howToDrink: { title: string; text: string }[]
  faqs: { question: string; answer: string }[]
  seo: { title: string | null; description: string | null; image: CatalogueImage | null }
  packs: Pack[]
  /** Cheapest pack price, for "From ₹XXX". */
  fromPrice: number | null
  /** Cheapest price per bottle, for "From ₹XXX a bottle". */
  fromPerBottle: number | null
}

/** Price per pack when subscribing. Rounded to the nearest paisa. */
export function subscriptionPrice(
  pricePaise: number | null,
  percent: number | null,
): number | null {
  if (pricePaise === null || percent === null) return null
  return Math.round((pricePaise * (100 - percent)) / 100)
}

/**
 * Payload returns absolute media URLs because the config sets serverURL (which we keep for
 * CSRF safety). next/image only accepts same-site paths, so keep just the path and query.
 */
export function relativeMediaUrl(url: string): string {
  if (!/^https?:\/\//i.test(url)) return url
  const parsed = new URL(url)
  return parsed.pathname + parsed.search
}

function toImage(media: number | Media | null | undefined): CatalogueImage | null {
  if (!media || typeof media === 'number' || !media.url) return null
  return {
    src: relativeMediaUrl(media.url),
    alt: media.alt,
    width: media.width ?? null,
    height: media.height ?? null,
  }
}

export function toPack(variant: Variant, discountPercent: number | null): Pack {
  const price = rupeesToPaise(variant.price)
  const soldOut = variant.paused === true || (variant.stock ?? 0) <= 0
  return {
    id: String(variant.id),
    label: variant.label,
    bottles: variant.bottles,
    price,
    subscriptionPrice: subscriptionPrice(price, discountPercent),
    image: toImage(variant.image),
    soldOut,
    buyable: !soldOut && price !== null,
    maxQuantity: soldOut ? 0 : Math.min(MAX_LINE_QUANTITY, variant.stock ?? 0),
  }
}

/** Pure mapping from stored documents to what pages use. Exported for tests. */
export function toProductView(doc: Product, variants: Variant[]): ProductView {
  const discount = doc.subscriptionDiscountPercent ?? null
  const packs = variants
    .filter((v) => (typeof v.product === 'number' ? v.product : v.product.id) === doc.id)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.bottles - b.bottles)
    .map((v) => toPack(v, discount))

  const prices = packs.flatMap((p) => (p.price === null ? [] : [p]))
  const fromPrice = prices.length ? Math.min(...prices.map((p) => p.price!)) : null
  const fromPerBottle = prices.length
    ? Math.min(...prices.map((p) => Math.round(p.price! / p.bottles)))
    : null

  return {
    id: String(doc.id),
    slug: doc.slug,
    name: doc.name,
    status: doc.status === 'available' ? 'available' : 'coming-soon',
    launchMonth: doc.launchMonth ?? null,
    shortDescription: doc.shortDescription ?? null,
    volumeMl: doc.volumeMl,
    caffeineMg: doc.caffeineMg ?? null,
    sweetener: doc.sweetener ?? null,
    images: (doc.images ?? []).flatMap((i) => {
      const img = toImage(i.image)
      return img ? [img] : []
    }),
    subscriptionDiscountPercent: discount,
    ingredients: (doc.ingredients ?? []).map((i) => i.name),
    claims: (doc.claims ?? []).map((c) => ({ lead: c.lead ?? '', rest: c.rest })),
    blend: (doc.blend ?? []).map((b) => ({ name: b.name, percent: b.percent })),
    specs: (doc.specs ?? []).map((s) => ({ label: s.label, value: s.value })),
    nutrition: {
      servingSize: doc.servingSize ?? '60 ml',
      servingsPerPack: doc.servingsPerPack ?? '1',
      footnote:
        doc.nutritionFootnote ??
        '*% RDA is based on a 2000 kcal diet. Values are approximate averages.',
      rows: (doc.nutritionRows ?? []).map((r) => ({
        label: r.label,
        per100ml: r.per100ml,
        perServe: r.perServe,
        rdaPercent: r.rdaPercent,
        indent: r.indent === true,
      })),
    },
    howToDrink: (doc.howToDrink ?? []).map((h) => ({ title: h.title, text: h.text })),
    faqs: (doc.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
    seo: {
      title: doc.metaTitle ?? null,
      description: doc.metaDescription ?? null,
      image: toImage(doc.ogImage),
    },
    packs,
    fromPrice,
    fromPerBottle,
  }
}

/** Reads the catalogue straight from the database (uncached). Checkout uses this so money is never decided from a cache. */
export async function loadProducts(payload: Payload): Promise<ProductView[]> {
  const [products, variants] = await Promise.all([
    payload.find({
      collection: 'products',
      where: { status: { not_equals: 'hidden' } },
      sort: 'sortOrder',
      depth: 2,
      limit: 100,
      pagination: false,
    }),
    payload.find({ collection: 'variants', depth: 1, limit: 500, pagination: false }),
  ])
  return products.docs.map((p) => toProductView(p, variants.docs))
}

// Cached across requests. Saving a product or pack in the admin invalidates the 'products' tag.
const cachedProducts = unstable_cache(
  async () => loadProducts(await getPayload({ config })),
  ['catalogue-products'],
  { tags: ['products'] },
)

/** All visible products, in the order the owners set. */
export const getProducts = (): Promise<ProductView[]> => cachedProducts()

export async function getProduct(slug: string): Promise<ProductView | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null
}
