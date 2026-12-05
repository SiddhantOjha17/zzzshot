import { Big_Shoulders, Instrument_Sans } from 'next/font/google'

const display = Big_Shoulders({
  subsets: ['latin'],
  axes: ['opsz'],
  weight: 'variable',
  variable: '--font-big-shoulders',
  display: 'swap',
  // next/font has no metrics for this family; the 'Arial Narrow' fallback in the theme is used.
  adjustFontFallback: false,
})

const sans = Instrument_Sans({
  subsets: ['latin'],
  weight: 'variable',
  variable: '--font-instrument-sans',
  display: 'swap',
})

export const fontVariables = `${display.variable} ${sans.variable}`
