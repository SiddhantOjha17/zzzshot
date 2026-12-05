import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

export type StepState = 'upcoming' | 'current' | 'done'

/** One numbered step. Done steps collapse to a one-line summary with a Change button. */
export function Step({
  n,
  id,
  title,
  state,
  summary,
  onChange,
  children,
}: {
  n: number
  id: string
  title: string
  state: StepState
  summary?: ReactNode
  onChange?: () => void
  children?: ReactNode
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      data-state={state}
      className="border-t border-cream/15 py-[18px] last:border-b"
    >
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-8 flex-none items-center justify-center border font-display text-lg font-extrabold',
            state === 'current' && 'border-amber bg-amber text-bg',
            state === 'done' && 'border-cream bg-cream text-bg',
            state === 'upcoming' && 'border-cream/30 text-muted',
          )}
        >
          {state === 'done' ? '✓' : n}
        </span>
        <h2
          id={`${id}-title`}
          className={cn(
            'flex-1 text-[15px] font-bold tracking-[0.1em] uppercase',
            state === 'upcoming' && 'text-muted',
          )}
        >
          {title}
          {state === 'done' ? <span className="sr-only"> (done)</span> : null}
        </h2>
        {state === 'done' && onChange ? (
          <button type="button" onClick={onChange} className="min-h-11 px-1.5 text-sm underline">
            Change<span className="sr-only"> {title.toLowerCase()}</span>
          </button>
        ) : null}
      </div>
      {state === 'done' && summary ? <p className="text-soft mt-1.5 ml-[46px]">{summary}</p> : null}
      {state === 'current' ? <div className="mt-4">{children}</div> : null}
    </section>
  )
}
