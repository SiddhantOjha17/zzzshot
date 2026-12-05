'use client'

import { cn } from '@/lib/cn'

type Props = {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  /** `lg` is the 54px product-page size; default is the 40px cart size. */
  size?: 'md' | 'lg'
  label?: string
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  size = 'md',
  label = 'Quantity',
}: Props) {
  const button = cn(
    'flex items-center justify-center text-current disabled:opacity-40',
    size === 'lg' ? 'h-[52px] w-11 text-xl' : 'h-[38px] w-10 text-lg',
  )
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex items-center rounded-[2px] border border-cream/25 on-cream:border-ink/30',
        size === 'lg' ? 'h-[54px]' : 'h-10',
      )}
    >
      <button
        type="button"
        className={button}
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span
        aria-live="polite"
        className={cn(
          'text-center font-display font-extrabold',
          size === 'lg' ? 'min-w-7 text-[22px]' : 'min-w-[22px] text-lg',
        )}
      >
        {value}
      </span>
      <button
        type="button"
        className={button}
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
