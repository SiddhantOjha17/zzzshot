import type { ProductView } from '@/lib/catalogue'
import { formatINR } from '@/lib/money'

/** "Which one?": one column per product, one row per thing people compare. */
export function CompareTable({ products }: { products: ProductView[] }) {
  const rows: { label: string; value: (p: ProductView) => string }[] = [
    { label: 'Caffeine', value: (p) => (p.caffeineMg ? `${p.caffeineMg} mg` : '[__]') },
    { label: 'Sweetener', value: (p) => p.sweetener ?? '[__]' },
    {
      label: 'Ingredients',
      value: (p) => (p.ingredients.length ? p.ingredients.join(', ') : '[__]'),
    },
    { label: 'Bottle', value: (p) => `${p.volumeMl} ml` },
    {
      label: 'Price',
      value: (p) => (p.fromPrice === null ? '[₹XXX]' : `From ${formatINR(p.fromPrice)}`),
    },
  ]
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[340px] border-collapse text-[15px]">
        <caption className="sr-only">Comparison of our products</caption>
        <thead>
          <tr>
            <td className="w-[32%]" />
            {products.map((p) => (
              <th
                key={p.id}
                scope="col"
                className={`px-3 py-3 text-left font-display text-2xl font-extrabold uppercase last:pr-0 ${p.status === 'coming-soon' ? 'text-muted' : ''}`}
              >
                {p.name}
                {p.status === 'coming-soon' ? (
                  <small className="font-sans text-[11px] font-semibold tracking-[0.12em]">
                    {' '}
                    SOON
                  </small>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <th
                scope="row"
                className="py-3.5 pr-3 text-left text-xs font-semibold tracking-[0.12em] text-muted uppercase"
              >
                {r.label}
              </th>
              {products.map((p) => (
                <td key={p.id} className="px-3 py-3.5 last:pr-0">
                  {r.value(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
