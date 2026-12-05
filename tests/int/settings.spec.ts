import { describe, expect, it } from 'vitest'

import { toSiteSettings } from '@/lib/site-settings'

describe('toSiteSettings', () => {
  it('treats an empty record as safe defaults: orders closed, no prices decided', () => {
    const s = toSiteSettings({})
    expect(s.ordersEnabled).toBe(false)
    expect(s.freeShippingThreshold).toBeNull()
    expect(s.cod).toEqual({ enabled: false, fee: null, maxOrderValue: null })
    expect(s.fssaiLicenceNumber).toBeNull()
    expect(s.taxNote).toBe('[Tax note]')
    expect(s.frequencies.map((f) => f.label)).toEqual(['X weeks', 'Y weeks', 'Z weeks'])
  })

  it('converts rupees to paise', () => {
    const s = toSiteSettings({ freeShippingThreshold: 499.5, shippingFee: 60, codFee: 40 })
    expect(s.freeShippingThreshold).toBe(49950)
    expect(s.shippingFee).toBe(6000)
    expect(s.cod.fee).toBe(4000)
  })

  it('hides the announcement when switched off or empty', () => {
    expect(
      toSiteSettings({ announcementEnabled: false, announcementText: 'Hi' }).announcement,
    ).toBeNull()
    expect(toSiteSettings({ announcementText: '   ' }).announcement).toBeNull()
    expect(
      toSiteSettings({
        announcementText: 'Hi',
        announcementLinkLabel: 'Go',
        announcementLinkHref: '/x',
      }).announcement,
    ).toEqual({
      text: 'Hi',
      linkLabel: 'Go',
      linkHref: '/x',
    })
  })

  it('only opens orders when explicitly switched on', () => {
    expect(toSiteSettings({ ordersEnabled: true }).ordersEnabled).toBe(true)
    expect(toSiteSettings({ ordersEnabled: null }).ordersEnabled).toBe(false)
  })
})
