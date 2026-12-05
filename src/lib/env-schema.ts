import { z } from 'zod'

/**
 * Every environment variable the app reads, validated once at startup.
 * Add new variables here (and to .env.example) so a missing secret fails
 * loudly at boot instead of at the first request that needs it.
 */
export const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine((v) => /^postgres(ql)?:\/\//.test(v), 'DATABASE_URL must be a postgres:// URL'),
  PAYLOAD_SECRET: z.string().min(32, 'PAYLOAD_SECRET must be at least 32 characters'),
  /**
   * How OTP codes are delivered. `console` prints them in the server log and is for local
   * development and tests ONLY (it refuses to start on a real https site). Unset means "no
   * SMS provider connected": sign-in then reports that SMS is unavailable. Never accepts a code silently.
   */
  OTP_PROVIDER: z.enum(['console']).optional(),
  /** With OTP_PROVIDER=console: use this fixed 6-digit code instead of a random one (tests). */
  DEV_OTP_CODE: z
    .string()
    .regex(/^\d{6}$/, 'DEV_OTP_CODE must be 6 digits')
    .optional(),
  /** Where uploads are stored on disk. Defaults to ./media. Tests point it at a temp folder. */
  MEDIA_DIR: z.string().min(1).optional(),
  /** '1' exposes the /dev/ui component preview. Leave unset in production. */
  UI_PREVIEW: z.enum(['0', '1']).optional(),
  NEXT_PUBLIC_SITE_URL: z.url(
    'NEXT_PUBLIC_SITE_URL must be a full URL, e.g. https://thezzzshot.com',
  ),
})

export type Env = z.infer<typeof envSchema>

export function parseEnv(raw: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(raw)
  if (!result.success) {
    const problems = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n')
    throw new Error(`Invalid environment variables:\n${problems}\nSee .env.example.`)
  }
  return result.data
}
