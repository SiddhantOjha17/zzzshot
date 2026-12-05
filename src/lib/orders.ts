import { randomInt } from 'node:crypto'

export const ORDER_STATUSES = [
  { label: 'Awaiting payment', value: 'awaiting-payment' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Packed', value: 'packed' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Refunded', value: 'refunded' },
] as const

export const PAYMENT_METHODS = [
  { label: 'UPI', value: 'upi' },
  { label: 'Card', value: 'card' },
  { label: 'Netbanking', value: 'netbanking' },
  { label: 'Cash on delivery', value: 'cod' },
] as const

export const PAYMENT_STATUSES = [
  { label: 'Unpaid', value: 'unpaid' },
  { label: 'Paid', value: 'paid' },
  { label: 'Failed', value: 'failed' },
  { label: 'Refunded', value: 'refunded' },
] as const

// No ambiguous characters (0/O, 1/I): customers read these out over the phone.
const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Unguessable enough that order numbers cannot be enumerated: ~33 million combinations. */
export function generateOrderNumber(random: (max: number) => number = (m) => randomInt(m)) {
  let id = ''
  for (let i = 0; i < 5; i++) id += ORDER_ALPHABET[random(ORDER_ALPHABET.length)]
  return `ZZZ-${id}`
}
