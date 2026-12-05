import type { ComponentProps } from 'react'

import { cn } from '@/lib/cn'

/**
 * A cream accent surface. Pages stay dark; cream is only for the announcement bar,
 * slabs, the buy box, product cards, the cart subtotal and the checkout summary
 * (brief section 3). Descendants switch styling with the `on-cream:` variant.
 */
export function CreamSurface({ className, ...props }: ComponentProps<'div'>) {
  return <div data-surface="cream" className={cn('bg-cream text-ink', className)} {...props} />
}
