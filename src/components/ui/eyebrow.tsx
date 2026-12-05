import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

/** Small uppercase label. `rule` adds the slanted amber marker used in hero eyebrows. */
export function Eyebrow({
  children,
  rule,
  className,
}: {
  children: ReactNode
  rule?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-muted uppercase on-cream:text-muted-on-cream',
        className,
      )}
    >
      {rule ? (
        <span aria-hidden="true" className="inline-block h-[3px] w-6 -skew-x-[24deg] bg-amber" />
      ) : null}
      {children}
    </div>
  )
}
