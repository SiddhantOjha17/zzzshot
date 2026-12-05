import Link from 'next/link'

import type { SiteSettings } from '@/lib/site-settings'

export function AnnouncementBar({ announcement }: { announcement: SiteSettings['announcement'] }) {
  if (!announcement) return null
  return (
    <div className="bg-cream text-xs tracking-[0.02em] text-ink">
      <p className="mx-auto max-w-site px-4 py-2.5 text-center md:px-5">
        {announcement.text} ·{' '}
        <Link href={announcement.linkHref} className="font-semibold text-amber-on-cream">
          {announcement.linkLabel}
        </Link>
      </p>
    </div>
  )
}
