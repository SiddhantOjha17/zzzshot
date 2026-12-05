/**
 * Money is integer paise inside the app (no float errors). The admin edits rupees
 * because owners think in rupees; the database stores rupees as exact decimals and
 * these helpers convert at the edge. Until the owners set a price the value is
 * null and the design's placeholder is shown, never a made-up number.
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

/** Rupees as stored in the admin (e.g. 499.5) to integer paise (49950). null stays null. */
export function rupeesToPaise(rupees: number | string | null | undefined): number | null {
  if (rupees === null || rupees === undefined || rupees === '') return null
  const n = typeof rupees === 'string' ? Number(rupees) : rupees
  if (!Number.isFinite(n)) return null
  return Math.round(n * 100)
}

export function paiseToRupees(paise: number | null | undefined): number | null {
  return paise == null ? null : paise / 100
}
