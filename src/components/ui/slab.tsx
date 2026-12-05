import { cn } from '@/lib/cn'

/** WATER / COFFEE: a cream slab with a slanted right edge, numbered like a lane. */
export function Slab({
  n,
  children,
  className,
  size = 'lg',
}: {
  n?: string
  children: string
  className?: string
  /** `lg` is the home page size; `md` is the product page size. */
  size?: 'lg' | 'md'
}) {
  return (
    <div
      data-surface="cream"
      className={cn(
        'mb-2 flex items-baseline gap-[18px] bg-cream py-0.5 pr-[30px] pl-4 text-ink',
        '[clip-path:polygon(0_0,100%_0,calc(100%-22px)_100%,0_100%)]',
        className,
      )}
    >
      {n ? (
        <span className="w-5 font-display text-lg font-bold text-muted-on-cream" aria-hidden="true">
          {n}
        </span>
      ) : null}
      <span
        className={cn(
          'font-display leading-[0.95] font-black uppercase',
          size === 'lg'
            ? 'text-[60px] md:text-[clamp(64px,10vw,128px)]'
            : 'text-[52px] md:text-[clamp(56px,8vw,104px)]',
        )}
      >
        {children}
      </span>
    </div>
  )
}
