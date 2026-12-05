import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import type { SiteSetting } from '@/payload-types'

import { rupeesToPaise } from './money'

/**
 * Commercial and legal settings, as the storefront needs them. Money is integer paise
 * here (the admin stores rupees). null always means "the owners have not decided yet".
 */
export type SiteSettings = {
  ordersEnabled: boolean
  ordersClosedMessage: string
  announcement: { text: string; linkLabel: string; linkHref: string } | null
  freeShippingThreshold: number | null
  shippingFee: number | null
  minimumOrderValue: number | null
  cod: { enabled: boolean; fee: number | null; maxOrderValue: number | null }
  frequencies: { label: string; intervalDays: number | null }[]
  deliveryEstimate: string
  taxNote: string
  fssaiLicenceNumber: string | null
}

const DEFAULT_FREQUENCIES = [
  { label: 'X weeks', intervalDays: null },
  { label: 'Y weeks', intervalDays: null },
  { label: 'Z weeks', intervalDays: null },
]

/** Pure mapping from the stored global to what pages use. Exported for tests. */
export function toSiteSettings(raw: Partial<SiteSetting>): SiteSettings {
  const frequencies = raw.frequencies?.length ? raw.frequencies : DEFAULT_FREQUENCIES
  const announcementText = raw.announcementText?.trim()
  return {
    // Selling is opt-in: an unset or missing value means closed.
    ordersEnabled: raw.ordersEnabled === true,
    ordersClosedMessage: raw.ordersClosedMessage || 'Orders open soon.',
    announcement:
      raw.announcementEnabled !== false && announcementText
        ? {
            text: announcementText,
            linkLabel: raw.announcementLinkLabel ?? '',
            linkHref: raw.announcementLinkHref ?? '/shop',
          }
        : null,
    freeShippingThreshold: rupeesToPaise(raw.freeShippingThreshold),
    shippingFee: rupeesToPaise(raw.shippingFee),
    minimumOrderValue: rupeesToPaise(raw.minimumOrderValue),
    cod: {
      enabled: raw.codEnabled === true,
      fee: rupeesToPaise(raw.codFee),
      maxOrderValue: rupeesToPaise(raw.codMaxOrderValue),
    },
    frequencies: frequencies.map((f) => ({ label: f.label, intervalDays: f.intervalDays ?? null })),
    deliveryEstimate: raw.deliveryEstimate || '[Delivery estimate]',
    taxNote: raw.taxNote || '[Tax note]',
    fssaiLicenceNumber: raw.fssaiLicenceNumber?.trim() || null,
  }
}

// Cached across requests; the global's afterChange hook invalidates the 'site-settings' tag,
// so an owner's edit shows up on the next page view.
const loadSiteSettings = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    return toSiteSettings(await payload.findGlobal({ slug: 'site-settings', depth: 0 }))
  },
  ['site-settings'],
  { tags: ['site-settings'] },
)

export const getSiteSettings = (): Promise<SiteSettings> => loadSiteSettings()
