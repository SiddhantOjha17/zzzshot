import type { OtpSender } from './otp'

type Config = { OTP_PROVIDER?: 'console'; NEXT_PUBLIC_SITE_URL: string; DEV_OTP_CODE?: string }

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * The connected SMS provider, or null when none is set up (sign-in then says SMS is
 * unavailable; it never lets anyone in without a real code).
 *
 * `console` writes the code to the server log and exists only for development and tests,
 * so it refuses to run on a real site address.
 */
export function getOtpSender(config: Config): OtpSender | null {
  if (config.OTP_PROVIDER !== 'console') return null
  const host = new URL(config.NEXT_PUBLIC_SITE_URL).hostname
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `OTP_PROVIDER=console is for local development only and is refused for ${host}. Connect a real SMS provider or unset it.`,
    )
  }
  return {
    async send(phone, code) {
      console.warn(`[dev otp] +91${phone} code ${code}`)
    },
  }
}

/** The fixed test code, honoured only together with the console provider. */
export const fixedDevCode = (config: Config): string | undefined =>
  config.OTP_PROVIDER === 'console' ? config.DEV_OTP_CODE : undefined
