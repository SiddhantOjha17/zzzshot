'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { sessionAction, signOutAction } from '@/actions/auth'
import type { SessionInfo } from '@/actions/auth'
import { placeOrderAction, quoteAction } from '@/actions/checkout'
import type { QuoteResult } from '@/actions/checkout'
import { useCart } from '@/components/cart/cart-provider'
import { ButtonLink } from '@/components/ui/button'
import { toStored } from '@/lib/cart'
import { formatPhone } from '@/lib/phone'
import type { PaymentMethod } from '@/lib/quote'

import { AddressStep } from './address-step'
import type { AddressChoice } from './address-step'
import { OrderSummary } from './order-summary'
import { PaymentStep } from './payment-step'
import { PhoneStep } from './phone-step'
import { Step } from './step'
import type { StepState } from './step'

type SignedIn = Extract<SessionInfo, { signedIn: true }>

const state = (current: number, n: number): StepState =>
  current === n ? 'current' : current > n ? 'done' : 'upcoming'

/** The whole checkout: phone, address, payment, with the order summary beside it. */
export function CheckoutFlow({
  deliveryEstimate,
  taxNote,
}: {
  deliveryEstimate: string
  taxNote: string
}) {
  const router = useRouter()
  const { lines, hydrated, dispatch, refresh } = useCart()

  const [session, setSession] = useState<SessionInfo | null>(null)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [email, setEmail] = useState('')
  const [choice, setChoice] = useState<AddressChoice | null>(null)
  const [pincodeDraft, setPincodeDraft] = useState<string | null>(null)
  const [method, setMethod] = useState<PaymentMethod | null>(null)
  const [discountInput, setDiscountInput] = useState('')
  const [discountCode, setDiscountCode] = useState<string | null>(null)
  const [result, setResult] = useState<QuoteResult | null>(null)
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // One value per checkout, so a double click or a retry can never place two orders.
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const latestQuote = useRef(0)

  // Who is already signed in? (Someone who ordered before skips straight to the address.)
  useEffect(() => {
    sessionAction().then((s) => {
      setSession(s)
      if (s.signedIn) {
        setStep(2)
        setEmail(s.email ?? '')
      }
    })
  }, [])

  const pincode = choice?.address.pincode ?? pincodeDraft
  const storedLines = lines.map(toStored)
  const linesKey = JSON.stringify(storedLines)

  // Ask the server what this costs, whenever something that affects the price changes.
  useEffect(() => {
    if (!hydrated || linesKey === '[]') return
    const request = ++latestQuote.current
    const timer = setTimeout(() => {
      quoteAction({
        lines: JSON.parse(linesKey),
        pincode,
        paymentMethod: method,
        discountCode,
      }).then((r) => {
        if (request !== latestQuote.current || 'error' in r) return
        setResult(r)
        // Cash on delivery is the sensible default when it is the only thing that works.
        if (method === null && r.quote.methods.cod.available) setMethod('cod')
        // The server changed the cart (sold out, capped): show the corrected cart everywhere.
        if (r.notices.length > 0) dispatch({ type: 'replace', lines: r.quote.lines })
      })
    }, 200)
    return () => clearTimeout(timer)
  }, [hydrated, linesKey, pincode, method, discountCode, dispatch])

  async function place() {
    if (!choice || !method) return
    setPlacing(true)
    setError(null)
    const r = await placeOrderAction({
      lines: storedLines,
      address: choice.address,
      saveAddress: choice.saveAddress,
      contactEmail: email.trim(),
      gst: choice.gst ?? undefined,
      paymentMethod: method,
      discountCode: discountCode ?? undefined,
      idempotencyKey,
    })
    if (r.ok) {
      dispatch({ type: 'replace', lines: [] })
      router.push(`/order/${r.orderNumber}`)
      return // stay in "placing" while the next page loads
    }
    setPlacing(false)
    if (r.code === 'auth') {
      setSession({ signedIn: false })
      setStep(1)
    }
    if (r.code === 'cart-changed') refresh()
    setError([r.message, ...('notices' in r && r.notices ? r.notices : [])].join(' '))
  }

  const signedIn = session?.signedIn ? (session as SignedIn) : null

  if (!hydrated || session === null) {
    return (
      <p role="status" className="px-4 py-16 text-center text-muted">
        Loading your checkout…
      </p>
    )
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-[1160px] flex-col items-start gap-4 px-4 py-14 md:px-5">
        <h1 className="font-display text-[44px] leading-none font-black uppercase">
          Nothing to check out.
        </h1>
        <p className="text-soft">Your cart is empty. Pick a pack of 1, 3 or 6 first.</p>
        <ButtonLink href="/shop">Shop Cold Brew</ButtonLink>
      </div>
    )
  }

  const summaryLines = result?.quote.lines ?? lines

  return (
    <div className="mx-auto flex max-w-[1160px] flex-wrap items-start gap-x-10 gap-y-5 px-4 pt-7 pb-14 md:px-5">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <h1 className="mb-4 font-display text-[44px] leading-none font-black uppercase">
          Checkout
        </h1>

        <Step
          n={1}
          id="step-phone"
          title="Mobile number"
          state={state(step, 1)}
          summary={signedIn ? `+91 ${formatPhone(signedIn.phone)} · verified` : undefined}
          onChange={() => {
            void signOutAction().then(() => {
              setSession({ signedIn: false })
              setChoice(null)
              setStep(1)
            })
          }}
        >
          <PhoneStep
            email={email}
            onEmail={setEmail}
            onVerified={() => {
              void sessionAction().then((s) => {
                setSession(s)
                if (s.signedIn) {
                  if (!email) setEmail(s.email ?? '')
                  setStep(2)
                }
              })
            }}
          />
        </Step>

        <Step
          n={2}
          id="step-address"
          title="Delivery address"
          state={state(step, 2)}
          summary={
            choice
              ? `${choice.address.fullName}, ${choice.address.line1}, ${choice.address.line2}, ${choice.address.city} ${choice.address.pincode} · ${choice.address.type[0]!.toUpperCase()}${choice.address.type.slice(1)}`
              : undefined
          }
          onChange={() => setStep(2)}
        >
          {signedIn ? (
            <AddressStep
              customerName={signedIn.name}
              initial={choice?.address ?? null}
              saved={signedIn.addresses}
              rule={result?.pincode ?? null}
              deliveryEstimate={deliveryEstimate}
              onPincode={setPincodeDraft}
              onConfirm={(c) => {
                setChoice(c)
                setStep(3)
              }}
            />
          ) : null}
        </Step>

        <Step n={3} id="step-payment" title="Payment" state={state(step, 3)}>
          <PaymentStep
            quote={result?.quote ?? null}
            method={method}
            onMethod={setMethod}
            onPlace={() => void place()}
            placing={placing}
            error={error}
          />
        </Step>
      </div>

      <OrderSummary
        lines={summaryLines}
        quote={result?.quote ?? null}
        taxNote={taxNote}
        discountInput={discountInput}
        onDiscountInput={setDiscountInput}
        onApplyDiscount={() => setDiscountCode(discountInput.trim() ? discountInput.trim() : null)}
        discountApplied={discountCode !== null}
        showCodFee={method === 'cod'}
      />
    </div>
  )
}

export function OrdersClosed({ message }: { message: string }) {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col items-start gap-4 px-4 py-14 md:px-5">
      <h1 className="font-display text-[44px] leading-none font-black uppercase">{message}</h1>
      <p className="text-soft max-w-[520px]">
        We are not taking orders just yet. Your cart is saved, so everything will be here when we
        open.
      </p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/shop">Back to the shop</ButtonLink>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center text-sm font-semibold underline"
        >
          Home
        </Link>
      </div>
    </div>
  )
}
