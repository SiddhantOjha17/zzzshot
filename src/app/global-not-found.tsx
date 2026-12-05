import type { Metadata } from 'next'

import { fontVariables } from '@/app/fonts'
import { NotFoundView } from '@/components/layout/not-found-view'
import { SiteShell } from '@/components/layout/site-shell'

import './(frontend)/globals.css'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false },
}

// Used for URLs that match no route at all. The app has two root layouts (storefront and
// admin), so there is no single layout to build a 404 from; this renders its own document.
export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <SiteShell>
          <NotFoundView />
        </SiteShell>
      </body>
    </html>
  )
}
