'use client'

import { useState } from 'react'

import { CartDrawer } from '@/components/cart/cart-drawer'
import { CartProvider, useCart } from '@/components/cart/cart-provider'
import { OrdersClosed } from '@/components/checkout/checkout-flow'
import { BuyBox } from '@/components/product/buy-box'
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
import type { ProductView } from '@/lib/catalogue'

// Fixture data for the preview only. Prices are deliberately null (placeholders).
const SAMPLE: CartLine[] = [
  {
    id: 'cold-brew-6:subscription:X weeks',
    variantId: 'cold-brew-6',
    productSlug: 'cold-brew',
    name: 'Cold Brew',
    packLabel: 'Pack of 6',
    imageSrc: '/images/pack-6.jpg',
    imageAlt: 'Six ZZZ Shot Cold Brew bottles',
    quantity: 1,
    maxQuantity: 10,
    mode: 'subscription',
    unitPrice: null,
    compareAtUnitPrice: null,
    subscriptionUnitPrice: null,
    canSubscribe: true,
    discountPercent: null,
    frequencyLabel: 'X weeks',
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
    maxQuantity: 10,
    mode: 'one-time',
    unitPrice: null,
    compareAtUnitPrice: null,
    subscriptionUnitPrice: null,
    canSubscribe: true,
    discountPercent: null,
    frequencyLabel: null,
  },
]

const pack = (id: string, bottles: number, over: Partial<ProductView['packs'][number]> = {}) => ({
  id,
  label: bottles === 1 ? '1 bottle' : `Pack of ${bottles}`,
  bottles,
  price: bottles * 20000,
  subscriptionPrice: null,
  image: null,
  soldOut: false,
  buyable: true,
  maxQuantity: 10,
  ...over,
})

const baseProduct: ProductView = {
  id: '999',
  slug: 'fixture',
  name: 'Fixture Brew',
  status: 'available',
  launchMonth: null,
  shortDescription: 'A product used only to preview states.',
  volumeMl: 60,
  caffeineMg: 100,
  sweetener: null,
  images: [],
  subscriptionDiscountPercent: null,
  ingredients: [],
  claims: [],
  blend: [],
  specs: [],
  nutrition: { servingSize: '60 ml', servingsPerPack: '1', footnote: '', rows: [] },
  howToDrink: [],
  faqs: [],
  seo: { title: null, description: null, image: null },
  packs: [],
  fromPrice: null,
  fromPerBottle: null,
}

/** No subscription % set yet: the design's XX% placeholder, option disabled. */
const NO_DISCOUNT: ProductView = {
  ...baseProduct,
  name: 'No discount set',
  packs: [pack('a1', 1), pack('a3', 3)],
}

/** Every pack sold out or paused: greyed out, with a notify-me box. */
const SOLD_OUT: ProductView = {
  ...baseProduct,
  name: 'All sold out',
  subscriptionDiscountPercent: 10,
  packs: [
    pack('b1', 1, { soldOut: true, buyable: false, maxQuantity: 0 }),
    pack('b3', 3, { soldOut: true, buyable: false, maxQuantity: 0 }),
  ],
}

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

      <section aria-labelledby="p-states" className="flex flex-col gap-4">
        <SectionHeader number="05" id="p-states">
          Buy box states
        </SectionHeader>
        <div className="flex flex-wrap gap-6">
          <div className="min-w-0 flex-[1_1_400px]" data-testid="state-no-discount">
            <BuyBox
              product={NO_DISCOUNT}
              frequencies={['2 weeks']}
              taxNote="[Tax note]"
              deliveryEstimate="[Delivery estimate]"
              mobileBar={false}
            />
          </div>
          <div className="min-w-0 flex-[1_1_400px]" data-testid="state-sold-out">
            <BuyBox
              product={SOLD_OUT}
              frequencies={['2 weeks']}
              taxNote="[Tax note]"
              deliveryEstimate="[Delivery estimate]"
              mobileBar={false}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="p-closed" className="flex flex-col gap-4">
        <SectionHeader number="06" id="p-closed">
          Shop closed (orders off)
        </SectionHeader>
        {/* A second cart, switched to "orders closed", so the blocked-checkout state can be seen. */}
        <CartProvider
          freeShippingThreshold={null}
          ordersOpen={false}
          ordersClosedMessage="Orders open soon."
          defaultFrequencyLabel="2 weeks"
        >
          <ClosedCartDemo />
          <CartDrawer />
        </CartProvider>
      </section>

      <section aria-labelledby="p-checkout-closed" className="flex flex-col gap-4">
        <SectionHeader number="07" id="p-checkout-closed">
          Checkout while orders are closed
        </SectionHeader>
        <div data-testid="state-checkout-closed">
          <OrdersClosed message="Orders open soon." />
        </div>
      </section>

      <KeepRefrigeratedBand />
    </div>
  )
}

function ClosedCartDemo() {
  const { dispatch, openCart } = useCart()
  return (
    <div>
      <Button
        variant="ghost"
        onClick={() => {
          dispatch({ type: 'replace', lines: SAMPLE })
          openCart()
        }}
      >
        Open cart with orders closed
      </Button>
    </div>
  )
}
