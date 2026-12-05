/**
 * Prices are integer paise everywhere in the app. Until the owners set a price
 * the value is null and the design's placeholder is shown, never a made-up number.
 */
export const PRICE_PLACEHOLDER = '₹XXX'

export function formatINR(paise: number | null | undefined): string {
  if (paise == null) return PRICE_PLACEHOLDER
  const rupees = paise / 100
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  }).format(rupees)
}
