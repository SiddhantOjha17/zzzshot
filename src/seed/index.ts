import fs from 'node:fs'
import path from 'node:path'
import type { Payload } from 'payload'

import { paragraphs } from '@/lib/lexical'

import {
  COLD_BREW,
  COLD_BREW_GALLERY,
  COLD_BREW_LITE,
  COLD_BREW_PACKS,
  DEMO,
  DEMO_DISCOUNTS,
  DEMO_PINCODES,
  LEGAL_PAGES,
} from './content'

type Options = { demo?: boolean; imagesDir?: string }
type Log = (message: string) => void

type ManifestEntry = { slug: string; alt: string; file: string }

/**
 * Creates the starting catalogue and content. Safe to run any number of times:
 * it only creates what is missing and never overwrites what the owners have edited.
 * `demo` also fills fake prices and stock so a developer can test checkout.
 */
export async function seed(
  payload: Payload,
  { demo = false, imagesDir }: Options = {},
  log: Log = () => {},
) {
  const dir = imagesDir ?? path.resolve(process.cwd(), 'public/images')
  const manifest: ManifestEntry[] = JSON.parse(
    fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'),
  )

  // Media -----------------------------------------------------------------
  const mediaBySlug = new Map<string, number>()
  for (const entry of manifest) {
    const existing = await payload.find({
      collection: 'media',
      where: { filename: { equals: entry.file } },
      limit: 1,
      depth: 0,
    })
    if (existing.docs[0]) {
      mediaBySlug.set(entry.slug, existing.docs[0].id)
      continue
    }
    const created = await payload.create({
      collection: 'media',
      data: { alt: entry.alt },
      filePath: path.join(dir, entry.file),
    })
    mediaBySlug.set(entry.slug, created.id)
    log(`media    ${entry.file}`)
  }
  const media = (slug: string) => {
    const id = mediaBySlug.get(slug)
    if (id === undefined) throw new Error(`Seed image "${slug}" missing from ${dir}/manifest.json`)
    return id
  }

  // Products --------------------------------------------------------------
  async function ensureProduct(
    content: typeof COLD_BREW | typeof COLD_BREW_LITE,
    images: string[],
  ) {
    const found = await payload.find({
      collection: 'products',
      where: { slug: { equals: content.slug } },
      limit: 1,
      depth: 0,
    })
    if (found.docs[0]) return found.docs[0]
    log(`product  ${content.slug}`)
    return payload.create({
      collection: 'products',
      data: {
        ...content,
        ...(demo && content.status === 'available'
          ? { subscriptionDiscountPercent: DEMO.subscriptionDiscountPercent }
          : {}),
        images: images.map((slug) => ({ image: media(slug) })),
      },
    })
  }
  const coldBrew = await ensureProduct(COLD_BREW, COLD_BREW_GALLERY)
  await ensureProduct(COLD_BREW_LITE, [])

  // Packs -----------------------------------------------------------------
  for (const pack of COLD_BREW_PACKS) {
    const found = await payload.find({
      collection: 'variants',
      where: { sku: { equals: pack.sku } },
      limit: 1,
      depth: 0,
    })
    const existing = found.docs[0]
    if (existing) {
      // Demo mode tops up only what is still empty, so it never overwrites a real price or count.
      if (demo && (existing.price == null || (existing.stock ?? 0) === 0)) {
        log(`variant  ${pack.sku} (demo values for empty fields)`)
        await payload.update({
          collection: 'variants',
          id: existing.id,
          data: {
            ...(existing.price == null ? { price: DEMO.prices[pack.bottles] } : {}),
            ...((existing.stock ?? 0) === 0 ? { stock: DEMO.stock } : {}),
          },
        })
      }
      continue
    }
    log(`variant  ${pack.sku}`)
    await payload.create({
      collection: 'variants',
      data: {
        product: coldBrew.id,
        label: pack.label,
        bottles: pack.bottles,
        sku: pack.sku,
        sortOrder: pack.sortOrder,
        image: media(pack.imageSlug),
        stock: demo ? DEMO.stock : 0,
        paused: false,
        price: demo ? DEMO.prices[pack.bottles] : null,
      },
    })
  }

  if (demo && coldBrew.subscriptionDiscountPercent == null) {
    log('product  cold-brew (demo subscription discount)')
    await payload.update({
      collection: 'products',
      id: coldBrew.id,
      data: { subscriptionDiscountPercent: DEMO.subscriptionDiscountPercent },
    })
  }

  // Legal pages -----------------------------------------------------------
  for (const page of LEGAL_PAGES) {
    const found = await payload.find({
      collection: 'legal-pages',
      where: { slug: { equals: page.slug } },
      limit: 1,
      depth: 0,
    })
    if (found.docs[0]) continue
    log(`legal    ${page.slug}`)
    await payload.create({
      collection: 'legal-pages',
      data: { ...page, body: paragraphs('[Policy text pending from the owners.]') },
    })
  }

  // Demo delivery coverage, only when asked for and only where missing ---------
  if (demo) {
    for (const p of DEMO_PINCODES) {
      const found = await payload.find({
        collection: 'pincodes',
        where: { pincode: { equals: p.pincode } },
        limit: 1,
        depth: 0,
      })
      if (found.docs[0]) continue
      log(`pincode  ${p.pincode}`)
      await payload.create({ collection: 'pincodes', data: p as never })
    }
  }

  if (demo) {
    for (const d of DEMO_DISCOUNTS) {
      const found = await payload.find({
        collection: 'discount-codes',
        where: { code: { equals: d.code } },
        limit: 1,
        depth: 0,
      })
      if (found.docs[0]) continue
      log(`discount ${d.code}`)
      await payload.create({ collection: 'discount-codes', data: d as never })
    }
  }

  // Settings: only on a fresh database, or when explicitly demoing ------------
  if (demo) {
    log('settings demo values')
    await payload.updateGlobal({
      slug: 'site-settings',
      data: {
        ordersEnabled: true,
        freeShippingThreshold: DEMO.freeShippingThreshold,
        shippingFee: DEMO.shippingFee,
        codEnabled: true,
        codFee: DEMO.codFee,
        frequencies: DEMO.frequencies,
      },
    })
  }
}
