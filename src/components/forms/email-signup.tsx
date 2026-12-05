'use client'

import { useActionState } from 'react'

import { subscribeAction } from '@/actions/subscribe'
import { Button } from '@/components/ui/button'
import { fieldClasses } from '@/components/ui/field'
import { cn } from '@/lib/cn'

type Props = {
  id: string
  source: 'newsletter' | 'notify' | 'area'
  /** Required for notify-me: the product the person is waiting for. */
  productId?: string
  /** For area requests: the pincode we do not deliver to yet. */
  pincode?: string
  /** Visible label above the field. */
  label: string
  buttonLabel: string
  variant?: 'primary' | 'ghost' | 'dark'
  /** Taller field and button, for the big newsletter block and the cream buy box. */
  size?: 'md' | 'lg'
  className?: string
}

/** Email box + button used for the newsletter and for "notify me when it is out". */
export function EmailSignup({
  id,
  source,
  productId,
  pincode,
  label,
  buttonLabel,
  variant = 'primary',
  size = 'md',
  className,
}: Props) {
  const [state, action, pending] = useActionState(subscribeAction, null)
  const done = state?.status === 'ok'

  return (
    <form action={action} aria-label={label} className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input type="hidden" name="source" value={source} />
      {productId ? <input type="hidden" name="productId" value={productId} /> : null}
      {pincode ? <input type="hidden" name="pincode" value={pincode} /> : null}
      {/* Honeypot, hidden from people and from assistive tech. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sr-only"
      />
      <div className="flex flex-wrap gap-2.5">
        <input
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          disabled={done}
          aria-describedby={`${id}-status`}
          className={cn(
            fieldClasses,
            'min-w-0 flex-[1_1_180px]',
            size === 'lg' ? 'h-[54px]' : 'h-12',
          )}
        />
        <Button
          type="submit"
          variant={variant}
          size={size === 'lg' ? 'lg' : 'sm'}
          disabled={pending || done}
          className={variant === 'ghost' ? 'tracking-[0.08em]' : undefined}
        >
          {pending ? 'Sending…' : buttonLabel}
        </Button>
      </div>
      <p
        id={`${id}-status`}
        role="status"
        className={cn(
          'min-h-5 text-sm',
          state?.status === 'error'
            ? 'text-red-300 on-cream:text-red-800'
            : 'font-semibold text-amber on-cream:text-amber-on-cream',
        )}
      >
        {state?.message}
      </p>
    </form>
  )
}
