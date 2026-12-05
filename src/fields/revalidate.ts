import { revalidateTag } from 'next/cache'

/** Mark cached storefront data stale. Safe to call outside a request (seed script, tests). */
export function invalidate(tag: string) {
  try {
    revalidateTag(tag, { expire: 0 })
  } catch {
    // No Next.js request context (scripts, tests): nothing is cached there.
  }
}
