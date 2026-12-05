import config from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { ButtonLink } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { getCustomerId } from '@/lib/auth'
import { formatINR, rupeesToPaise } from '@/lib/money'
import { formatPhone } from '@/lib/phone'
import { getSiteSettings } from '@/lib/site-settings'

export const metadata: Metadata = { title: 'Order placed' }
// Per shopper: depends on who is signed in.
export const dynamic = 'force-dynamic'

const METHOD_LABEL = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Netbanking',
  cod: 'Cash on delivery',
} as const

export default async function OrderPlacedPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params
  const customerId = await getCustomerId()
  // Not signed in, or not their order: it simply does not exist for them.
  if (customerId === null) notFound()

  const payload = await getPayload({ config })
  const found = await payload.find({
    collection: 'orders',
    where: { orderNumber: { equals: number }, customer: { equals: customerId } },
    limit: 1,
    depth: 0,
  })
  const order = found.docs[0]
  if (!order) notFound()

  const settings = await getSiteSettings()
  const pin = await payload.find({
    collection: 'pincodes',
    where: { pincode: { equals: order.shippingAddress.pincode } },
    limit: 1,
    depth: 0,
  })
  const rule = pin.docs[0]
  const arriving =
    rule?.minDays != null && rule?.maxDays != null
      ? rule.minDays === rule.maxDays
        ? `${rule.minDays} ${rule.minDays === 1 ? 'day' : 'days'}`
        : `${rule.minDays}–${rule.maxDays} days`
      : settings.deliveryEstimate

  const method = METHOD_LABEL[order.payment.method]
  const total = formatINR(rupeesToPaise(order.totals.total))
  const subscriptions = order.items.filter((i) => i.purchaseMode === 'subscription')
  const row = 'flex justify-between gap-4 border-b border-cream/15 py-3.5'

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-[22px] px-4 py-10 md:px-5">
      <Eyebrow rule>Order #{order.orderNumber}</Eyebrow>
      <h1 className="font-display text-[52px] leading-[0.86] font-black uppercase md:text-[96px]">
        Bottoms <span className="text-amber">Up!!!</span>
      </h1>
      <p className="max-w-[520px] text-lg">
        Your order is placed. We will send updates on WhatsApp and SMS to +91{' '}
        {formatPhone(order.contactPhone)}.
      </p>

      <dl className="max-w-[720px] border-t border-cream/15">
        <div className={row}>
          <dt className="text-muted">Arriving</dt>
          <dd className="text-right">{arriving}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted">Paid with</dt>
          <dd className="text-right">
            {method}
            {order.payment.method === 'cod' ? ` · ${total} due on delivery` : ''}
          </dd>
        </div>
        {subscriptions.length > 0 ? (
          <div className={row}>
            <dt className="text-muted">Subscription</dt>
            <dd className="text-right">
              {subscriptions
                .map((s) => `${s.packLabel}, every ${s.frequencyLabel ?? ''}`)
                .join('; ')}
            </dd>
          </div>
        ) : null}
      </dl>

      <ul className="max-w-[720px]">
        {order.items.map((item, i) => (
          <li
            key={i}
            className="flex justify-between gap-4 border-b border-cream/15 py-3 text-[15px]"
          >
            <span>
              {item.productName} · {item.packLabel} × {item.quantity}
            </span>
            <span className="font-display text-lg font-extrabold">
              {formatINR(rupeesToPaise(item.unitPrice * item.quantity))}
            </span>
          </li>
        ))}
        <li className="flex justify-between gap-4 py-3.5">
          <span className="text-sm font-bold tracking-[0.08em] uppercase">Total</span>
          <b className="font-display text-[28px] font-black">{total}</b>
        </li>
      </ul>

      <div className="flex max-w-[720px] flex-col gap-0.5 bg-amber px-4 py-3.5 text-bg">
        <p className="font-display text-[22px] font-black tracking-[0.06em] uppercase">
          Keep refrigerated
        </p>
        <p className="text-sm font-medium">
          Put the bottles straight in the fridge when they arrive.
        </p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/account">View my order</ButtonLink>
        <ButtonLink href="/shop" variant="ghost" size="md">
          Continue shopping
        </ButtonLink>
      </div>
      {subscriptions.length > 0 ? (
        <p className="text-[13px] text-muted">
          Pause, skip or cancel your subscription any time from your account.
        </p>
      ) : null}
    </div>
  )
}
