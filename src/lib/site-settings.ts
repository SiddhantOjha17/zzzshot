/**
 * Site-wide commercial settings. Step 3 replaces this with a Payload global
 * editable in /admin; callers will not change. Values here are the design's
 * placeholders, deliberately obvious.
 */
export type SiteSettings = {
  announcement: { text: string; linkLabel: string; linkHref: string } | null
  /** Paise. null = not decided yet. */
  freeShippingThreshold: number | null
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return {
    announcement: {
      text: 'Free shipping over ₹XXX',
      linkLabel: 'Subscribe and save XX%',
      linkHref: '/shop#subscribe',
    },
    freeShippingThreshold: null,
  }
}
