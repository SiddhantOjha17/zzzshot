import type { NumberField } from 'payload'

/** A price in rupees, at most 2 decimals, never negative. Optional until the owners set it. */
export function rupees(
  name: string,
  opts: { label?: string; description?: string; required?: boolean } = {},
): NumberField {
  return {
    name,
    type: 'number',
    label: opts.label,
    required: opts.required,
    min: 0,
    admin: {
      description:
        opts.description ?? 'In rupees, for example 499 or 499.50. Leave empty until decided.',
      step: 0.01,
    },
    validate: (value: number | null | undefined) => {
      if (value === null || value === undefined) return true
      // A custom validate replaces Payload's built-in one, so the minimum is checked here too.
      if (value < 0) return 'A price cannot be negative.'
      if (Math.round(value * 100) / 100 !== value) return 'Use at most 2 decimal places.'
      return true
    },
  }
}
