import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { SUBSCRIBE_MESSAGES, subscribe } from '@/lib/subscribe'

import { getTestPayload, resetDatabase } from './helpers'

let payload: Payload
beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(() => resetDatabase(payload))
afterAll(async () => payload?.db.destroy?.())

const count = async () => (await payload.count({ collection: 'subscribers' })).totalDocs

describe('subscribe', () => {
  it('stores a newsletter sign-up with a normalised email', async () => {
    const r = await subscribe(payload, { email: '  Fan@Example.COM ', source: 'newsletter' })
    expect(r).toEqual({ status: 'ok', message: SUBSCRIBE_MESSAGES.newsletter })
    const row = (await payload.find({ collection: 'subscribers' })).docs[0]!
    expect(row.email).toBe('fan@example.com')
    expect(row.source).toBe('newsletter')
  })

  it('treats signing up twice as success without storing a second row', async () => {
    await subscribe(payload, { email: 'fan@example.com', source: 'newsletter' })
    const again = await subscribe(payload, { email: 'FAN@example.com', source: 'newsletter' })
    expect(again.status).toBe('ok')
    expect(await count()).toBe(1)
  })

  it('rejects an invalid email and stores nothing', async () => {
    for (const email of ['', 'nope', 'a@b', null, undefined]) {
      expect((await subscribe(payload, { email, source: 'newsletter' })).status).toBe('error')
    }
    expect(await count()).toBe(0)
  })

  it('records a notify-me request against the product', async () => {
    const lite = await payload.create({ collection: 'products', data: { name: 'Lite' } as never })
    const r = await subscribe(payload, {
      email: 'fan@example.com',
      source: 'notify',
      productId: String(lite.id),
    })
    expect(r.message).toBe(SUBSCRIBE_MESSAGES.notify)
    const row = (await payload.find({ collection: 'subscribers', depth: 0 })).docs[0]!
    expect(row.source).toBe('notify')
    expect(row.product).toBe(lite.id)
  })

  it('refuses a notify-me request with no product', async () => {
    expect((await subscribe(payload, { email: 'fan@example.com', source: 'notify' })).status).toBe(
      'error',
    )
    expect(await count()).toBe(0)
  })

  it('does not store a sign-up when the honeypot field is filled, but looks like success', async () => {
    const r = await subscribe(payload, {
      email: 'bot@example.com',
      source: 'newsletter',
      company: 'Spam Inc',
    })
    expect(r.status).toBe('ok')
    expect(await count()).toBe(0)
  })

  it('rejects an unknown source', async () => {
    expect((await subscribe(payload, { email: 'a@b.co', source: 'admin' })).status).toBe('error')
  })
})
