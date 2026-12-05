'use client'

import { useEffect, useState } from 'react'

import { sendCodeAction, verifyCodeAction } from '@/actions/auth'
import { Button } from '@/components/ui/button'
import { fieldClasses, TextField } from '@/components/ui/field'
import { cn } from '@/lib/cn'
import { formatPhone, normalizePhone } from '@/lib/phone'

import { OtpInput } from './otp-input'

/** Step 1: mobile number, then the 6-digit code. This is also the login: no password. */
export function PhoneStep({
  email,
  onEmail,
  onVerified,
}: {
  email: string
  onEmail: (v: string) => void
  onVerified: () => void
}) {
  const [phone, setPhone] = useState('')
  const [phase, setPhase] = useState<'phone' | 'code'>('phone')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(0)

  const number = normalizePhone(phone)

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function send() {
    if (!number) return setError('Enter a 10-digit mobile number.')
    setBusy(true)
    setError(null)
    const result = await sendCodeAction(number)
    setBusy(false)
    if (!result.ok) return setError(result.message)
    setPhase('code')
    setCode('')
    setWait(result.resendInSeconds)
  }

  async function verify() {
    if (code.length !== 6) return setError('Enter the 6-digit code.')
    setBusy(true)
    setError(null)
    const result = await verifyCodeAction(number ?? '', code)
    setBusy(false)
    if (!result.ok) return setError(result.message)
    onVerified()
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void (phase === 'phone' ? send() : verify())
      }}
      className="flex flex-col gap-4"
    >
      <p className="text-soft text-[15px]">
        We use your number to sign you in and to send order updates on WhatsApp and SMS. No password
        needed.
      </p>

      {phase === 'phone' ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ck-phone" className="text-[13px] font-semibold">
            Mobile number
          </label>
          <div className="flex gap-2">
            <span className="flex h-[52px] items-center rounded-[2px] border border-cream/20 bg-surface px-3.5 font-semibold">
              +91
            </span>
            <input
              id="ck-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10-digit number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'phone-error' : undefined}
              className={cn(fieldClasses)}
            />
          </div>
        </div>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[13px] font-semibold">
            Enter the 6-digit code sent to +91 {formatPhone(number ?? '')}
          </legend>
          <OtpInput value={code} onChange={setCode} disabled={busy} invalid={!!error} />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted">
            {wait > 0 ? (
              <span>Resend code in 0:{String(wait).padStart(2, '0')}</span>
            ) : (
              <button
                type="button"
                className="underline"
                disabled={busy}
                onClick={() => void send()}
              >
                Resend code
              </button>
            )}
            <button
              type="button"
              className="text-cream underline"
              onClick={() => {
                setPhase('phone')
                setError(null)
              }}
            >
              Change number
            </button>
          </div>
        </fieldset>
      )}

      {error ? (
        <p id="phone-error" role="alert" className="text-sm text-red-300">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={busy}>
        {busy ? 'One moment…' : phase === 'phone' ? 'Send OTP' : 'Verify and continue'}
      </Button>

      <TextField
        label="Email for your invoice"
        note="Optional"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => onEmail(e.target.value)}
      />
    </form>
  )
}
