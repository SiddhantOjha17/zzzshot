import { notFound } from 'next/navigation'

import { env } from '@/env'

import { UiPreview } from './ui-preview'

export const metadata = { title: 'UI preview', robots: { index: false, follow: false } }
// Must be evaluated per request: the flag is an environment variable, not a build-time constant.
export const dynamic = 'force-dynamic'

/** Component kitchen sink for design review and tests. Off unless UI_PREVIEW=1. */
export default function UiPreviewPage() {
  if (env.UI_PREVIEW !== '1') notFound()
  return <UiPreview />
}
