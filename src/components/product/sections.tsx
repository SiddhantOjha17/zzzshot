import { ButtonLink } from '@/components/ui/button'
import { ArrowRightIcon } from '@/components/ui/icons'
import { SectionHeader } from '@/components/ui/section-header'
import { Slab } from '@/components/ui/slab'
import { ZeroWord } from '@/components/ui/zero-device'
import { cn } from '@/lib/cn'
import type { ProductView } from '@/lib/catalogue'

const wrap = 'mx-auto max-w-site px-4 md:px-5'
const pad = 'py-11 md:py-16'
const h2 =
  'font-display font-black uppercase text-[34px] leading-[0.95] md:text-[clamp(40px,5vw,64px)]'

export function ClaimsStrip({ product }: { product: ProductView }) {
  return (
    <section aria-label="Claims" className="border-y border-line">
      <ul
        className={cn(
          wrap,
          'flex flex-wrap justify-between gap-x-7 gap-y-2 py-[18px] font-display text-[22px] font-extrabold tracking-[0.04em] uppercase',
        )}
      >
        {product.claims.map((c) => (
          <li key={c.rest}>{c.lead ? <ZeroWord rest={c.rest} /> : c.rest}</li>
        ))}
      </ul>
    </section>
  )
}

export function WhatIsInIt({ product }: { product: ProductView }) {
  const hasDetails = product.blend.length > 0 || product.specs.length > 0
  return (
    <section aria-labelledby="pdp-in">
      <div className={cn(wrap, pad, 'flex flex-col gap-7')}>
        <SectionHeader number="01" id="pdp-in">
          What is in it
        </SectionHeader>
        <div className="flex flex-wrap items-start gap-x-16 gap-y-7">
          <div className="flex min-w-0 flex-[1_1_460px] flex-col">
            {product.ingredients.map((name, i) => (
              <Slab
                key={name}
                n={product.ingredients.length > 1 ? String(i + 1) : undefined}
                size="md"
              >
                {name}
              </Slab>
            ))}
          </div>
          <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4">
            {hasDetails ? (
              <>
                {product.blend.length > 0 ? (
                  <div
                    role="img"
                    aria-label={`Blend: ${product.blend.map((b) => `${b.percent} percent ${b.name}`).join(', ')}`}
                    className="flex h-14 gap-1.5"
                  >
                    {product.blend.map((b, i) => (
                      <div
                        key={b.name}
                        style={{ flexGrow: b.percent }}
                        className={cn(
                          'flex min-w-0 basis-0 items-center text-bg',
                          i === 0
                            ? 'bg-cream pl-4 [clip-path:polygon(0_0,100%_0,calc(100%-12px)_100%,0_100%)]'
                            : '-ml-3 bg-amber pl-[22px] [clip-path:polygon(12px_0,100%_0,100%_100%,0_100%)]',
                        )}
                      >
                        <span className="font-display text-[28px] font-black">{b.percent}%</span>
                      </div>
                    ))}
                  </div>
                ) : null}
                {product.specs.length > 0 ? (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
                    {product.specs.map((s) => (
                      <div key={s.label} className="contents">
                        <dt className="text-muted">{s.label}</dt>
                        <dd>{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </>
            ) : (
              <p className="text-muted">[Blend, roast and brew details]</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function Nutrition({ product }: { product: ProductView }) {
  const n = product.nutrition
  return (
    <section aria-labelledby="pdp-nut" className="bg-surface">
      <div className={cn(wrap, pad, 'flex flex-wrap items-start gap-x-16 gap-y-7')}>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
          <SectionHeader number="02" id="pdp-nut" tone="surface" className="border-b-0 pb-0">
            Nutrition
          </SectionHeader>
          <p className={h2}>Same panel as the bottle.</p>
        </div>
        <div className="min-w-0 flex-[1_1_520px] border border-cream/30 px-[18px] py-4">
          <p className="border-b border-cream/30 pb-2 text-center text-xs font-semibold tracking-[0.2em] uppercase">
            Nutritional information
          </p>
          <p className="px-0 pt-1.5 pb-2 text-center text-xs text-muted-on-surface">
            Serving size: {n.servingSize} | Servings per pack: {n.servingsPerPack}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-sm tabular-nums">
              <thead>
                <tr className="text-[11px] text-muted-on-surface">
                  <th scope="col" className="py-2 text-left font-medium">
                    <span className="sr-only">Nutrient</span>
                  </th>
                  <th scope="col" className="px-1.5 py-2 text-right font-medium">
                    Per 100 ml
                  </th>
                  <th scope="col" className="px-1.5 py-2 text-right font-medium">
                    Per serve ({n.servingSize})
                  </th>
                  <th scope="col" className="py-2 pl-1.5 text-right font-medium">
                    % RDA* per serve
                  </th>
                </tr>
              </thead>
              <tbody>
                {n.rows.map((r) => (
                  <tr key={r.label} className="border-t border-cream/15">
                    <th
                      scope="row"
                      className={cn('py-[9px] text-left font-medium', r.indent && 'pl-[22px]')}
                    >
                      {r.label}
                    </th>
                    <td className="px-1.5 py-[9px] text-right">{r.per100ml}</td>
                    <td className="px-1.5 py-[9px] text-right">{r.perServe}</td>
                    <td className="py-[9px] pl-1.5 text-right">{r.rdaPercent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-cream/15 pt-2 text-[11px] text-muted-on-surface">
            {n.footnote}
          </p>
        </div>
      </div>
    </section>
  )
}

export function HowToDrinkSection({ product }: { product: ProductView }) {
  if (product.howToDrink.length === 0) return null
  return (
    <section aria-labelledby="pdp-drink">
      <div className={cn(wrap, pad, 'flex flex-col gap-7')}>
        <SectionHeader number="03" id="pdp-drink">
          How to drink it
        </SectionHeader>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-x-8">
          {product.howToDrink.map((h) => (
            <div key={h.title} className="flex flex-col gap-1.5 border-b border-line py-4">
              <h3 className="font-display text-[28px] leading-none font-extrabold uppercase">
                {h.title}
              </h3>
              <p className="text-muted">{h.text}</p>
            </div>
          ))}
        </div>
        <ButtonLink href="/recipes" variant="ghost" className="self-start">
          All 7 recipes <ArrowRightIcon size={16} />
        </ButtonLink>
      </div>
    </section>
  )
}

export function Questions({ product }: { product: ProductView }) {
  if (product.faqs.length === 0) return null
  return (
    <section id="faq" aria-labelledby="pdp-faq" className="border-t border-line">
      <div className={cn(wrap, pad, 'flex flex-wrap items-start gap-x-16 gap-y-7')}>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
          <SectionHeader number="04" id="pdp-faq" className="border-b-0 pb-0">
            Questions
          </SectionHeader>
          <p className={h2}>Before you buy.</p>
          <a
            href="/faq"
            className="inline-flex min-h-11 items-center self-start text-sm font-semibold"
          >
            See all questions
          </a>
        </div>
        {/* Native <details>: keyboard and screen-reader friendly, and the answers stay in the page for search. */}
        <div className="min-w-0 flex-[1_1_560px] border-t border-cream/15">
          {product.faqs.map((f, i) => (
            <details
              key={f.question}
              name="faq"
              open={i === 0}
              className="group border-b border-cream/15"
            >
              <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                {f.question}
                <span aria-hidden="true" className="font-display text-[26px] font-bold text-amber">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>
              <p className="text-soft max-w-[560px] pb-[18px]">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
