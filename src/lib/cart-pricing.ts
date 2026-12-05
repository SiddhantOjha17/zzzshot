import { buildCartLine } from './cart-line'
import { MAX_LINE_QUANTITY } from './cart'
import type { CartLine, StoredLine } from './cart'
import type { Pack, ProductView } from './catalogue'

export type PricedCart = { lines: CartLine[]; notices: string[] }

/**
 * The server's answer to "what is in this cart, and what does it cost?".
 *
 * The browser sends only which pack, how it is bought and how many. Names, prices,
 * discounts and availability all come from the catalogue here, so nothing a visitor edits
 * in their browser can change what they pay. Lines that cannot be sold are removed, and
 * each correction is explained in `notices`.
 */
export function priceCart(
  stored: readonly StoredLine[],
  products: readonly ProductView[],
  frequencyLabels: readonly string[],
): PricedCart {
  const packs = new Map<string, { product: ProductView; pack: Pack }>()
  for (const product of products)
    for (const pack of product.packs) packs.set(pack.id, { product, pack })

  const notices: string[] = []
  const merged = new Map<string, CartLine>()

  for (const item of stored) {
    const found = packs.get(item.variantId)
    if (!found || found.product.status !== 'available') {
      notices.push('An item in your cart is no longer available and was removed.')
      continue
    }
    const { product, pack } = found
    const name = `${product.name}, ${pack.label}`

    if (pack.soldOut) {
      notices.push(`${name} is sold out and was removed.`)
      continue
    }
    if (pack.price === null) {
      notices.push(`${name} is not for sale yet and was removed.`)
      continue
    }

    let mode = item.mode
    let frequencyLabel = item.frequencyLabel
    if (mode === 'subscription') {
      if (product.subscriptionDiscountPercent === null || pack.subscriptionPrice === null) {
        mode = 'one-time'
        frequencyLabel = null
        notices.push(`${name} cannot be subscribed to, so it is a one-time purchase.`)
      } else if (!frequencyLabel || !frequencyLabels.includes(frequencyLabel)) {
        frequencyLabel = frequencyLabels[0] ?? null
      }
    } else {
      frequencyLabel = null
    }

    const line = buildCartLine({ product, pack, mode, frequencyLabel, quantity: item.quantity })
    const existing = merged.get(line.id)
    if (existing) existing.quantity += line.quantity
    else merged.set(line.id, line)
  }

  const lines = [...merged.values()]
  for (const line of lines) {
    const cap = Math.min(MAX_LINE_QUANTITY, line.maxQuantity)
    if (line.quantity > cap) {
      notices.push(
        cap === MAX_LINE_QUANTITY
          ? `The most you can order of ${line.name}, ${line.packLabel} is ${cap}.`
          : `Only ${cap} of ${line.name}, ${line.packLabel} are available.`,
      )
      line.quantity = cap
    }
  }
  return { lines, notices: [...new Set(notices)] }
}
