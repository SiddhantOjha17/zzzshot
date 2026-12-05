import type { Payload } from 'payload'

export type ReserveItem = { variantId: number; quantity: number }

export type Reservation = { release: () => Promise<void> }

export type ReserveResult =
  | { ok: true; reservation: Reservation }
  | { ok: false; reason: 'sold-out'; variantId: number }
  | { ok: false; reason: 'discount-used' }

/**
 * Claim stock (and one use of a discount code) in a single database transaction, so two
 * shoppers can never both get the last pack. Each claim is one guarded UPDATE: it only
 * succeeds if enough stock is left at that instant. If anything fails, nothing is taken.
 *
 * `release` hands the claim back, for when a later step (writing the order) fails.
 * Rows are always touched in the same order so concurrent orders cannot deadlock.
 */
export async function reserve(
  payload: Payload,
  items: ReserveItem[],
  discountCodeId: number | null,
): Promise<ReserveResult> {
  const ordered = [...items].sort((a, b) => a.variantId - b.variantId)
  const client = await payload.db.pool.connect()
  try {
    await client.query('BEGIN')
    for (const item of ordered) {
      const res = await client.query(
        `UPDATE variants SET stock = stock - $1
         WHERE id = $2 AND paused IS NOT TRUE AND stock >= $1
         RETURNING id`,
        [item.quantity, item.variantId],
      )
      if (res.rowCount === 0) {
        await client.query('ROLLBACK')
        return { ok: false, reason: 'sold-out', variantId: item.variantId }
      }
    }
    if (discountCodeId !== null) {
      const res = await client.query(
        `UPDATE discount_codes SET used_count = COALESCE(used_count, 0) + 1
         WHERE id = $1 AND active IS NOT FALSE AND (max_uses IS NULL OR COALESCE(used_count, 0) < max_uses)
         RETURNING id`,
        [discountCodeId],
      )
      if (res.rowCount === 0) {
        await client.query('ROLLBACK')
        return { ok: false, reason: 'discount-used' }
      }
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }

  return {
    ok: true,
    reservation: {
      release: async () => {
        const undo = await payload.db.pool.connect()
        try {
          await undo.query('BEGIN')
          for (const item of ordered) {
            await undo.query('UPDATE variants SET stock = stock + $1 WHERE id = $2', [
              item.quantity,
              item.variantId,
            ])
          }
          if (discountCodeId !== null) {
            await undo.query(
              'UPDATE discount_codes SET used_count = GREATEST(0, COALESCE(used_count, 0) - 1) WHERE id = $1',
              [discountCodeId],
            )
          }
          await undo.query('COMMIT')
        } catch (error) {
          await undo.query('ROLLBACK').catch(() => {})
          console.error('Could not release a stock reservation', error)
        } finally {
          undo.release()
        }
      },
    },
  }
}
