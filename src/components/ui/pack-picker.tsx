'use client'

import { cn } from '@/lib/cn'
import type { Pack } from '@/lib/catalogue'

/**
 * Pick a pack size. Built for cream surfaces (home card, buy box). A sold-out or paused
 * pack stays visible but cannot be picked.
 */
export function PackPicker({
  packs,
  value,
  onChange,
  legendClassName,
}: {
  packs: Pack[]
  value: string
  onChange: (id: string) => void
  legendClassName?: string
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className={cn('mb-2 text-xs font-bold tracking-[0.12em] uppercase', legendClassName)}>
        Pack
      </legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(88px,1fr))] gap-2">
        {packs.map((pack) => (
          <button
            key={pack.id}
            type="button"
            aria-pressed={pack.id === value}
            disabled={pack.soldOut}
            onClick={() => onChange(pack.id)}
            className={cn(
              'flex h-16 flex-col items-center justify-center gap-[3px] rounded-[2px] border border-ink/30 text-ink',
              'aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-cream',
              'disabled:cursor-not-allowed disabled:opacity-45',
            )}
          >
            <span className="font-display text-[30px] leading-none font-black">{pack.bottles}</span>
            <span className="text-[11px] tracking-[0.06em] uppercase">
              {pack.soldOut ? 'Sold out' : pack.bottles === 1 ? 'Bottle' : 'Pack'}
            </span>
            <span className="sr-only">{pack.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
