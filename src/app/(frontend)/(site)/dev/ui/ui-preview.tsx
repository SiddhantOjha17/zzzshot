'use client'

import { useState } from 'react'

import { useCart } from '@/components/cart/cart-provider'
import { Button, ButtonLink } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { SelectField, TextField } from '@/components/ui/field'
import { ArrowRightIcon } from '@/components/ui/icons'
import { KeepRefrigeratedBand } from '@/components/ui/keep-refrigerated'
import { QuantityStepper } from '@/components/ui/quantity-stepper'
import { SectionHeader } from '@/components/ui/section-header'
import { Slab } from '@/components/ui/slab'
import { CreamSurface } from '@/components/ui/surface'
import { ZeroWord } from '@/components/ui/zero-device'
import type { CartLine } from '@/lib/cart'

// Fixture data for the preview only. Prices are deliberately null (placeholders).
const SAMPLE: CartLine[] = [
  {
    id: 'cold-brew-6:subscription',
    variantId: 'cold-brew-6',
    productSlug: 'cold-brew',
    name: 'Cold Brew',
    packLabel: 'Pack of 6',
    imageSrc: '/images/pack-6.jpg',
    imageAlt: 'Six ZZZ Shot Cold Brew bottles',
    quantity: 1,
    mode: 'subscription',
    unitPrice: null,
    compareAtUnitPrice: null,
    subscriptionUnitPrice: null,
    frequencyLabel: 'Every X weeks',
  },
  {
    id: 'cold-brew-1:one-time',
    variantId: 'cold-brew-1',
    productSlug: 'cold-brew',
    name: 'Cold Brew',
    packLabel: '1 bottle',
    imageSrc: '/images/bottle-single.jpg',
    imageAlt: 'One ZZZ Shot Cold Brew bottle',
    quantity: 2,
    mode: 'one-time',
    unitPrice: null,
    compareAtUnitPrice: null,
    subscriptionUnitPrice: null,
    frequencyLabel: null,
  },
]

export function UiPreview() {
  const { dispatch, openCart } = useCart()
  const [qty, setQty] = useState(1)

  return (
    <div className="mx-auto flex max-w-site flex-col gap-14 px-4 py-12 md:px-5">
      <h1 className="font-display text-5xl font-black uppercase">UI preview</h1>

      <section aria-labelledby="p-buttons" className="flex flex-col gap-4">
        <SectionHeader number="01" id="p-buttons">
          Buttons
        </SectionHeader>
        <div className="flex flex-wrap items-center gap-3.5">
          <Button>Add to cart</Button>
          <Button size="lg">
            Checkout <ArrowRightIcon />
          </Button>
          <Button variant="ghost">Notify me</Button>
          <Button disabled>Disabled</Button>
          <ButtonLink href="/shop" size="sm">
            Link button
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="p-fields" className="flex flex-col gap-4">
        <SectionHeader number="02" id="p-fields">
          Form fields
        </SectionHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label="Email" type="email" placeholder="you@example.com" autoComplete="off" />
          <TextField label="Pincode" note="Optional" hint="6 digits" inputMode="numeric" />
          <TextField label="Full name" error="Enter your full name" defaultValue="" />
          <SelectField label="State" defaultValue="">
            <option value="">Select state</option>
            <option>Karnataka</option>
            <option>Maharashtra</option>
          </SelectField>
        </div>
        <CreamSurface className="grid gap-4 p-5 md:grid-cols-2">
          <TextField label="Discount code" placeholder="Discount code" />
          <div className="flex items-end gap-3">
            <QuantityStepper value={qty} onChange={setQty} size="lg" />
            <Button variant="dark">Apply</Button>
          </div>
        </CreamSurface>
      </section>

      <section aria-labelledby="p-motifs" className="flex flex-col gap-4">
        <SectionHeader number="03" id="p-motifs">
          Motifs
        </SectionHeader>
        <Eyebrow rule>Cold brew coffee shot · 60 ml</Eyebrow>
        <ul className="flex flex-col font-display text-[28px] font-extrabold tracking-[0.04em] uppercase">
          <li>
            <ZeroWord rest="ero sugar" />
          </li>
          <li>
            <ZeroWord rest="ero preservatives" />
          </li>
          <li>
            <ZeroWord rest="ero dairy" />
          </li>
        </ul>
        <div>
          <Slab n="1">Water</Slab>
          <Slab n="2">Coffee</Slab>
        </div>
      </section>

      <section aria-labelledby="p-cart" className="flex flex-col gap-4">
        <SectionHeader number="04" id="p-cart">
          Cart drawer
        </SectionHeader>
        <div className="flex flex-wrap gap-3.5">
          <Button
            onClick={() => {
              dispatch({ type: 'replace', lines: SAMPLE })
              openCart()
            }}
          >
            Fill cart and open
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              dispatch({ type: 'replace', lines: [] })
              openCart()
            }}
          >
            Empty cart and open
          </Button>
        </div>
      </section>

      <KeepRefrigeratedBand />
    </div>
  )
}
