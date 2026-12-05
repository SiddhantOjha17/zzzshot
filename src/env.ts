import { parseEnv } from '@/lib/env-schema'

/** Validated, typed environment. Import this instead of reading process.env. */
export const env = parseEnv(process.env)
