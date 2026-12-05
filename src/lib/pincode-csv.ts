export type PincodeRow = {
  pincode: string
  city?: string
  state?: string
  serviceable: boolean
  codAvailable: boolean
  minDays?: number
  maxDays?: number
}

export type CsvIssue = { line: number; message: string }

const YES = new Set(['', 'yes', 'y', 'true', '1'])
const NO = new Set(['no', 'n', 'false', '0'])

function splitLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"'
        i++
      } else quoted = !quoted
    } else if (c === ',' && !quoted) {
      out.push(cur.trim())
      cur = ''
    } else cur += c
  }
  out.push(cur.trim())
  return out
}

/** Parse and validate a whole file first, so a bad row never leaves a half-finished import. */
export function parsePincodeCsv(text: string): { rows: PincodeRow[]; errors: CsvIssue[] } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/)
  const errors: CsvIssue[] = []
  const rows: PincodeRow[] = []
  const first = lines.findIndex((l) => l.trim() !== '')
  if (first === -1) return { rows, errors: [{ line: 1, message: 'The file is empty.' }] }

  const header = splitLine(lines[first]!).map((h) => h.toLowerCase())
  if (!header.includes('pincode'))
    return { rows, errors: [{ line: first + 1, message: 'Header row must include "pincode".' }] }
  const col = (name: string) => header.indexOf(name)
  const seen = new Set<string>()

  const flag = (value: string | undefined, line: number, name: string): boolean => {
    const v = (value ?? '').toLowerCase()
    if (YES.has(v)) return true
    if (NO.has(v)) return false
    errors.push({ line, message: `${name} must be yes or no, got "${value}".` })
    return true
  }
  const days = (value: string | undefined, line: number, name: string): number | undefined => {
    if (!value) return undefined
    const n = Number(value)
    if (!Number.isInteger(n) || n < 0)
      errors.push({ line, message: `${name} must be a whole number, got "${value}".` })
    else return n
    return undefined
  }

  for (let i = first + 1; i < lines.length; i++) {
    if (lines[i]!.trim() === '') continue
    const line = i + 1
    const cells = splitLine(lines[i]!)
    const get = (name: string) => (col(name) >= 0 ? cells[col(name)] : undefined)
    const pincode = get('pincode') ?? ''
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      errors.push({ line, message: `"${pincode}" is not a 6-digit pincode.` })
      continue
    }
    if (seen.has(pincode)) {
      errors.push({ line, message: `Pincode ${pincode} appears more than once.` })
      continue
    }
    seen.add(pincode)
    rows.push({
      pincode,
      city: get('city') || undefined,
      state: get('state') || undefined,
      serviceable: flag(get('serviceable'), line, 'serviceable'),
      codAvailable: flag(get('codavailable'), line, 'codAvailable'),
      minDays: days(get('mindays'), line, 'minDays'),
      maxDays: days(get('maxdays'), line, 'maxDays'),
    })
  }
  return { rows, errors }
}
