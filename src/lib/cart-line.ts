import { lineId } from './cart'
import type { CartLine, PurchaseMode } from './cart'
import type { Pack, ProductView } from './catalogue'

// Shown only if neither the pack nor the product has a photo.
const FALLBACK_IMAGE = { src: '/images/bottle-single.jpg', alt: 'A ZZZ Shot Cold Brew bottle' }

/** Turn "a pack of this product, bought this way" into a cart line. */
export function buildCartLine(args: {
  product: ProductView
  pack: Pack
  mode: PurchaseMode
  /** Interval label, e.g. "2 weeks". Only used for subscriptions. */
  frequencyLabel?: string | null
  quantity?: number
}): CartLine {
  const { product, pack, mode, quantity = 1 } = args
  const subscribing = mode === 'subscription'
  const image = pack.image ?? product.images[0] ?? FALLBACK_IMAGE
  return {
    id: lineId(pack.id, mode, subscribing ? (args.frequencyLabel ?? null) : null),
    variantId: pack.id,
    productSlug: product.slug,
    name: product.name,
    packLabel: pack.label,
    imageSrc: image.src,
    imageAlt: image.alt,
    quantity,
    maxQuantity: Math.max(1, pack.maxQuantity),
    mode,
    unitPrice: subscribing ? (pack.subscriptionPrice ?? pack.price) : pack.price,
    compareAtUnitPrice: pack.price,
    subscriptionUnitPrice: pack.subscriptionPrice,
    canSubscribe: product.subscriptionDiscountPercent !== null && pack.price !== null,
    discountPercent: product.subscriptionDiscountPercent,
    frequencyLabel: subscribing ? (args.frequencyLabel ?? null) : null,
  }
}
