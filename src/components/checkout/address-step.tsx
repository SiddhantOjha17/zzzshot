'use client'

import { useId, useState } from 'react'

import { EmailSignup } from '@/components/forms/email-signup'
import { Button } from '@/components/ui/button'
import { SelectField, TextField } from '@/components/ui/field'
import { CheckIcon } from '@/components/ui/icons'
import { addressSchema, gstSchema } from '@/lib/checkout-schema'
import type { AddressInput } from '@/lib/checkout-schema'
import { cn } from '@/lib/cn'
import { INDIAN_STATES } from '@/lib/india'
import type { PincodeRule } from '@/lib/quote'

import type { SessionInfo } from '@/actions/auth'

type Saved = Extract<SessionInfo, { signedIn: true }>['addresses'][number]

export type AddressChoice = {
  address: AddressInput
  saveAddress: boolean
  gst: { gstin: string; businessName: string } | null
}

type Draft = {
  fullName: string
  pincode: string
  line1: string
  line2: string
  landmark: string
  city: string
  state: string
  type: 'home' | 'work' | 'other'
}

const toDraft = (s: Saved): Draft => ({
  fullName: s.fullName,
  pincode: s.pincode,
  line1: s.line1,
  line2: s.line2,
  landmark: s.landmark ?? '',
  city: s.city,
  state: s.state,
  type: s.type,
})

function daysText(rule: PincodeRule, fallback: string): string {
  const { minDays: min, maxDays: max } = rule
  if (min !== null && max !== null)
    return min === max ? `${min} ${min === 1 ? 'day' : 'days'}` : `${min}–${max} days`
  return fallback
}

/** Step 2: where to deliver. Saved addresses first, or a new one; the pincode is checked as it is typed. */
export function AddressStep({
  customerName,
  initial,
  saved,
  rule,
  deliveryEstimate,
  onPincode,
  onConfirm,
}: {
  customerName: string | null
  /** The address entered earlier, when coming back with Change. */
  initial: AddressInput | null
  saved: Saved[]
  /** Delivery rule for the pincode currently shown, from the server. null until it has been checked. */
  rule: PincodeRule | null
  deliveryEstimate: string
  onPincode: (pincode: string | null) => void
  onConfirm: (choice: AddressChoice) => void
}) {
  const uid = useId()
  const [selected, setSelected] = useState<string>(initial ? 'new' : (saved[0]?.id ?? 'new'))
  const [draft, setDraft] = useState<Draft>({
    fullName: initial?.fullName ?? customerName ?? '',
    pincode: initial?.pincode ?? '',
    line1: initial?.line1 ?? '',
    line2: initial?.line2 ?? '',
    landmark: initial?.landmark ?? '',
    city: initial?.city ?? '',
    state: initial?.state ?? '',
    type: initial?.type ?? 'home',
  })
  const [saveAddress, setSaveAddress] = useState(true)
  const [gstOpen, setGstOpen] = useState(false)
  const [gst, setGst] = useState({ gstin: '', businessName: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const usingSaved = selected !== 'new'
  const savedChoice = saved.find((s) => s.id === selected)
  const current: Draft = usingSaved && savedChoice ? toDraft(savedChoice) : draft
  const ruleForCurrent = rule && rule.pincode === current.pincode ? rule : null
  const blocked = ruleForCurrent !== null && !ruleForCurrent.serviceable

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }))
    if (patch.pincode !== undefined)
      onPincode(/^[1-9][0-9]{5}$/.test(patch.pincode) ? patch.pincode : null)
  }

  function choose(id: string) {
    setSelected(id)
    const s = saved.find((x) => x.id === id)
    onPincode(s ? s.pincode : /^[1-9][0-9]{5}$/.test(draft.pincode) ? draft.pincode : null)
  }

  function submit() {
    const parsedAddress = addressSchema.safeParse(current)
    const next: Record<string, string> = {}
    if (!parsedAddress.success) {
      for (const issue of parsedAddress.error.issues) next[String(issue.path[0])] ??= issue.message
    }
    const parsedGst = gstOpen && (gst.gstin || gst.businessName) ? gstSchema.safeParse(gst) : null
    if (parsedGst && !parsedGst.success) {
      for (const issue of parsedGst.error.issues)
        next[`gst-${String(issue.path[0])}`] ??= issue.message
    }
    setErrors(next)
    if (Object.keys(next).length > 0 || !parsedAddress.success || blocked) return
    onConfirm({
      address: parsedAddress.data,
      saveAddress: usingSaved ? false : saveAddress,
      gst: parsedGst?.success ? parsedGst.data : null,
    })
  }

  return (
    <div className="flex flex-col gap-3.5">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="flex flex-col gap-3.5"
      >
        {saved.length > 0 ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-semibold">Deliver to</legend>
            {[...saved.map((s) => ({ id: s.id, saved: s })), { id: 'new', saved: null }].map(
              (opt) => (
                <label
                  key={opt.id}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-[2px] border border-cream/20 px-3.5 py-3',
                    'has-[:checked]:border-amber has-[:checked]:bg-surface has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber',
                  )}
                >
                  <input
                    type="radio"
                    name={`address-${uid}`}
                    checked={selected === opt.id}
                    onChange={() => choose(opt.id)}
                    className="mt-1 accent-amber"
                  />
                  <span className="text-[15px]">
                    {opt.saved ? (
                      <>
                        <b>{opt.saved.fullName}</b> ·{' '}
                        {opt.saved.type === 'home'
                          ? 'Home'
                          : opt.saved.type === 'work'
                            ? 'Work'
                            : 'Other'}
                        <br />
                        <span className="text-soft">
                          {opt.saved.line1}, {opt.saved.line2}, {opt.saved.city} {opt.saved.pincode}
                        </span>
                      </>
                    ) : (
                      <b>Use a different address</b>
                    )}
                  </span>
                </label>
              ),
            )}
          </fieldset>
        ) : null}

        {!usingSaved ? (
          <>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
              <TextField
                label="Full name"
                autoComplete="name"
                value={draft.fullName}
                error={errors.fullName}
                onChange={(e) => change({ fullName: e.target.value })}
              />
              <TextField
                label="Pincode"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                placeholder="6-digit pincode"
                value={draft.pincode}
                error={errors.pincode}
                onChange={(e) => change({ pincode: e.target.value.replace(/\D/g, '') })}
              />
            </div>
            <PincodeNotice rule={ruleForCurrent} fallback={deliveryEstimate} />
            <TextField
              label="Flat, house no., building"
              autoComplete="address-line1"
              value={draft.line1}
              error={errors.line1}
              onChange={(e) => change({ line1: e.target.value })}
            />
            <TextField
              label="Area, street, sector"
              autoComplete="address-line2"
              value={draft.line2}
              error={errors.line2}
              onChange={(e) => change({ line2: e.target.value })}
            />
            <TextField
              label="Landmark"
              note="Optional"
              value={draft.landmark}
              onChange={(e) => change({ landmark: e.target.value })}
            />
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
              <TextField
                label="City"
                autoComplete="address-level2"
                value={draft.city}
                error={errors.city}
                onChange={(e) => change({ city: e.target.value })}
              />
              <SelectField
                label="State"
                autoComplete="address-level1"
                value={draft.state}
                error={errors.state}
                onChange={(e) => change({ state: e.target.value })}
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </SelectField>
            </div>
            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold">Save as</legend>
              <div className="flex flex-wrap gap-2">
                {(['home', 'work', 'other'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={draft.type === t}
                    onClick={() => change({ type: t })}
                    className="min-h-11 rounded-[2px] border border-cream/30 px-[18px] text-sm font-semibold capitalize aria-pressed:border-cream aria-pressed:bg-cream aria-pressed:text-bg"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="size-5 accent-amber"
              />
              Save this address to my account
            </label>
          </>
        ) : (
          <PincodeNotice rule={ruleForCurrent} fallback={deliveryEstimate} />
        )}

        <div className="border-t border-line pt-1.5">
          <button
            type="button"
            aria-expanded={gstOpen}
            aria-controls={`gst-${uid}`}
            onClick={() => setGstOpen((o) => !o)}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold"
          >
            <span aria-hidden="true" className="font-display text-[22px] text-amber">
              {gstOpen ? '−' : '+'}
            </span>
            Add GST details for a business purchase
          </button>
          {gstOpen ? (
            <div
              id={`gst-${uid}`}
              className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5 pt-2"
            >
              <TextField
                label="GSTIN"
                maxLength={15}
                value={gst.gstin}
                error={errors['gst-gstin']}
                onChange={(e) => setGst((g) => ({ ...g, gstin: e.target.value.toUpperCase() }))}
              />
              <TextField
                label="Business name"
                value={gst.businessName}
                error={errors['gst-businessName']}
                onChange={(e) => setGst((g) => ({ ...g, businessName: e.target.value }))}
              />
            </div>
          ) : null}
        </div>

        <Button type="submit" size="lg" disabled={blocked}>
          Continue to payment
        </Button>
      </form>
      {/* Outside the address form: a form cannot sit inside another form. */}
      {blocked && ruleForCurrent ? (
        <div className="flex flex-col gap-2 border border-red-300/40 bg-surface px-3 py-3 text-sm">
          <p>Leave your email and we will tell you when we reach your area.</p>
          <EmailSignup
            id="area-request"
            source="area"
            pincode={ruleForCurrent.pincode}
            label="Email"
            buttonLabel="Tell me"
            variant="ghost"
          />
        </div>
      ) : null}
    </div>
  )
}

function PincodeNotice({ rule, fallback }: { rule: PincodeRule | null; fallback: string }) {
  if (!rule) return null
  if (rule.serviceable) {
    return (
      <p role="status" className="flex items-start gap-2.5 bg-surface px-3 py-2.5 text-sm">
        <CheckIcon className="mt-0.5 flex-none text-amber" />
        <span>
          We deliver to {rule.pincode}. Arrives in {daysText(rule, fallback)}.
        </span>
      </p>
    )
  }
  return (
    <p role="alert" className="border border-red-300/40 bg-surface px-3 py-2.5 text-sm">
      <b>We do not deliver to {rule.pincode} yet.</b>
    </p>
  )
}
