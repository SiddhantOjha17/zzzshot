import { cn } from '@/lib/cn'

/** "02  WHAT IS IN IT" with a hairline underneath. Number in amber, label muted. */
export function SectionHeader({
  number,
  children,
  id,
  className,
  tone = 'dark',
}: {
  number: string
  children: string
  id?: string
  className?: string
  /** `surface` is for the brown beans/nutrition sections. */
  tone?: 'dark' | 'surface'
}) {
  return (
    <div
      className={cn(
        'flex items-baseline gap-4 border-b pb-3.5',
        tone === 'surface' ? 'border-cream/15' : 'border-line',
        className,
      )}
    >
      <span className="font-display text-[22px] font-extrabold text-amber on-cream:text-amber-on-cream">
        {number}
      </span>
      <h2
        id={id}
        className={cn(
          'text-[13px] font-semibold tracking-[0.16em] uppercase',
          tone === 'surface' ? 'text-muted-on-surface' : 'text-muted',
        )}
      >
        {children}
      </h2>
    </div>
  )
}
