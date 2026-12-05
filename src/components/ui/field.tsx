import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

/** Shared look for text inputs and selects, on dark and on cream surfaces. */
export const fieldClasses = cn(
  'block h-[52px] w-full min-w-0 rounded-[2px] border border-cream/20 bg-surface px-3.5 text-base text-cream',
  'placeholder:text-muted focus:border-amber',
  'on-cream:border-ink/30 on-cream:bg-cream-raised on-cream:text-ink on-cream:placeholder:text-muted-on-cream on-cream:focus:border-amber-on-cream',
  'aria-[invalid=true]:border-red-400 on-cream:aria-[invalid=true]:border-red-700',
)

type CommonProps = {
  label: string
  /** Shown beside the label, e.g. "Optional". */
  note?: string
  hint?: ReactNode
  error?: string
  className?: string
}

function Wrapper({
  id,
  label,
  note,
  hint,
  error,
  className,
  children,
}: CommonProps & { id: string; children: ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[13px] font-semibold">
        {label}
        {note ? (
          <span className="ml-1.5 font-normal text-muted on-cream:text-muted-on-cream">{note}</span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-muted on-cream:text-muted-on-cream">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-300 on-cream:text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function describedBy(id: string, hint: ReactNode, error?: string) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined
}

export function TextField({
  label,
  note,
  hint,
  error,
  className,
  id: idProp,
  ...props
}: CommonProps & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId()
  const id = idProp ?? auto
  return (
    <Wrapper {...{ id, label, note, hint, error, className }}>
      <input
        id={id}
        className={fieldClasses}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...props}
      />
    </Wrapper>
  )
}

export function SelectField({
  label,
  note,
  hint,
  error,
  className,
  id: idProp,
  children,
  ...props
}: CommonProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId()
  const id = idProp ?? auto
  return (
    <Wrapper {...{ id, label, note, hint, error, className }}>
      <select
        id={id}
        className={cn(fieldClasses, 'appearance-auto')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...props}
      >
        {children}
      </select>
    </Wrapper>
  )
}
