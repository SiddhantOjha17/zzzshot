import { describe, expect, it } from 'vitest'

import { parseEnv } from '@/lib/env-schema'

const valid = {
  DATABASE_URL: 'postgres://zzz:zzz@localhost:5433/zzz',
  PAYLOAD_SECRET: 'x'.repeat(32),
  NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
}

describe('parseEnv', () => {
  it('accepts a complete environment', () => {
    expect(parseEnv(valid).DATABASE_URL).toBe(valid.DATABASE_URL)
  })

  it('rejects a short secret', () => {
    expect(() => parseEnv({ ...valid, PAYLOAD_SECRET: 'short' })).toThrow(/PAYLOAD_SECRET/)
  })

  it('rejects a non-postgres database URL', () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: 'mongodb://localhost/x' })).toThrow(
      /DATABASE_URL/,
    )
  })

  it('reports every missing variable at once', () => {
    expect(() => parseEnv({})).toThrow(
      /DATABASE_URL[\s\S]*PAYLOAD_SECRET[\s\S]*NEXT_PUBLIC_SITE_URL/,
    )
  })
})
