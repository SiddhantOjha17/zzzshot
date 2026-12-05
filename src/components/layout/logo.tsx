import Image from 'next/image'
import Link from 'next/link'

import { BRAND } from '@/lib/site'

// 350x342 transparent cutout from a small PNG: fit for small sizes only (brief open item 12, SVG pending).
const LOGO_ASPECT = 350 / 342
export function Logo({ height = 42 }: { height?: number }) {
  return (
    <Link href="/" aria-label={`${BRAND.name} home`} className="flex items-center">
      <Image
        src="/images/logo-on-dark.png"
        alt={BRAND.name}
        width={Math.round(height * LOGO_ASPECT)}
        height={height}
        priority
        style={{ height, width: 'auto' }}
      />
    </Link>
  )
}
