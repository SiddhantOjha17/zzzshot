import Image from 'next/image'
import Link from 'next/link'

import { EmailSignup } from '@/components/forms/email-signup'
import { ButtonLink } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'
import { ArrowRightIcon, InstagramIcon } from '@/components/ui/icons'
import { SectionHeader } from '@/components/ui/section-header'
import { Slab } from '@/components/ui/slab'
import { ZeroWord } from '@/components/ui/zero-device'
import { cn } from '@/lib/cn'
import type { ProductView } from '@/lib/catalogue'
import { formatINR } from '@/lib/money'
import { BRAND } from '@/lib/site'

const h2 =
  'font-display font-black uppercase text-[38px] leading-[0.95] md:text-[clamp(44px,6vw,80px)]'
const wrap = 'mx-auto max-w-site px-4 md:px-5'
const pad = 'py-12 md:py-[72px]'

export function Hero({ product }: { product: ProductView | undefined }) {
  return (
    <section id="top" className="border-b border-line lanes">
      <div className={cn(wrap, 'flex flex-wrap items-stretch')}>
        <div className="flex min-w-0 flex-[1_1_520px] flex-col justify-center gap-5 py-8 md:gap-7 md:pt-14 md:pb-12">
          <Eyebrow rule>Cold brew coffee shot · 60 ml</Eyebrow>
          <h1 className="font-display text-[52px] leading-[0.9] font-black tracking-[-0.01em] text-balance uppercase md:text-[clamp(68px,11vw,156px)] md:leading-[0.86]">
            Two ingredients. One shot.
          </h1>
          <p className="max-w-[470px] text-base leading-[1.55] md:text-lg">
            Water and coffee from Chikmagalur and Coorg, steeped cold for 18 to 20 hours. Drink it
            cold, straight or over milk and ice.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3.5">
            <ButtonLink href="#shop">
              Shop now <ArrowRightIcon />
            </ButtonLink>
            <span className="text-[15px] text-muted">
              From{' '}
              <b className="font-display text-[22px] font-extrabold text-cream">
                {formatINR(product?.fromPerBottle)}
              </b>{' '}
              a bottle
            </span>
          </div>
          <p className="hidden origin-left -skew-x-12 self-start font-display text-[26px] font-extrabold tracking-[0.04em] text-amber uppercase md:block">
            {BRAND.tagline}
          </p>
        </div>
        <div className="relative min-h-[400px] min-w-0 flex-[1_1_380px] md:min-h-[520px]">
          <Image
            src="/images/track-real.jpg"
            alt="A ZZZ Shot cold brew bottle on the rail of an indoor running track"
            fill
            priority
            sizes="(min-width: 761px) 50vw, 100vw"
            className="object-cover object-[50%_40%] [clip-path:polygon(18%_0,100%_0,100%_100%,0_100%)]"
          />
        </div>
      </div>
    </section>
  )
}

const SCORES = [
  { n: '60', unit: 'ML', label: 'One bottle, one shot' },
  { n: '140', unit: 'MG', label: 'Caffeine per bottle' },
  { n: '18–20', unit: 'HRS', label: 'Steeped cold' },
  { n: '02', unit: '', label: 'Ingredients' },
]

export function Scoreboard() {
  return (
    <section aria-label="The shot in numbers" className="border-b border-line">
      <div className="mx-auto grid max-w-site grid-cols-[repeat(auto-fit,minmax(min(170px,50%),1fr))]">
        {SCORES.map((s) => (
          <div
            key={s.label}
            className="border-r border-b border-line px-4 py-[18px] md:px-5 md:py-7"
          >
            <div className="font-display text-[44px] leading-[0.9] font-extrabold tabular-nums md:text-[72px]">
              {s.n}
              {s.unit ? (
                <span className="ml-1 text-base text-amber md:text-[26px]">{s.unit}</span>
              ) : null}
            </div>
            <div className="mt-2 text-xs tracking-[0.1em] text-muted uppercase">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Ingredients({ product }: { product: ProductView | undefined }) {
  const ingredients = product?.ingredients.length ? product.ingredients : ['Water', 'Coffee']
  const zeros = (product?.claims ?? []).filter((c) => c.lead)
  return (
    <section id="ingredients" aria-labelledby="ingredients-h">
      <div className={cn(wrap, pad, 'flex flex-col gap-9')}>
        <SectionHeader number="02" id="ingredients-h">
          What is in it
        </SectionHeader>
        <div className="flex flex-wrap items-end gap-x-16 gap-y-7">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col">
            {ingredients.map((name, i) => (
              <Slab key={name} n={String(i + 1)}>
                {name}
              </Slab>
            ))}
          </div>
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 pb-2">
            <p className="text-base md:text-lg">
              That is the whole ingredients list. It is the same list printed on the bottle.
            </p>
            <ul className="flex flex-col font-display text-[22px] leading-tight font-extrabold tracking-[0.04em] uppercase md:text-[28px]">
              {zeros.map((c) => (
                <li key={c.rest}>
                  <ZeroWord rest={c.rest} />
                </li>
              ))}
              <li className="text-muted">Vegan. No chemicals.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Beans({ product }: { product: ProductView | undefined }) {
  const blend = product?.blend.length
    ? product.blend
    : [
        { name: 'Arabica', percent: 70 },
        { name: 'Robusta', percent: 30 },
      ]
  const summary = blend.map((b) => `${b.percent} percent ${b.name}`).join(', ')
  return (
    <section id="beans" aria-labelledby="beans-h" className="border-b border-line bg-surface">
      <div className={cn(wrap, pad, 'flex flex-col gap-8')}>
        <SectionHeader number="03" id="beans-h" tone="surface">
          The beans
        </SectionHeader>
        <h3 className={cn(h2, 'max-w-[820px] text-balance')}>
          Grown in Karnataka. Steeped, never boiled.
        </h3>
        <div
          role="img"
          aria-label={`Blend: ${summary}`}
          className="flex h-[60px] gap-1.5 md:h-[88px]"
        >
          {blend.map((b, i) => (
            <div
              key={b.name}
              style={{ flexGrow: b.percent }}
              className={cn(
                'flex min-w-0 basis-0 items-center justify-between text-bg',
                i === 0
                  ? 'bg-cream pr-[26px] pl-4 [clip-path:polygon(0_0,100%_0,calc(100%-14px)_100%,0_100%)]'
                  : '-ml-3.5 bg-amber pr-3.5 pl-[26px] [clip-path:polygon(14px_0,100%_0,100%_100%,0_100%)]',
              )}
            >
              <span className="font-display text-[28px] font-black md:text-5xl">{b.percent}%</span>
              <span className="hidden text-[13px] font-bold tracking-[0.12em] uppercase md:inline">
                {b.name}
              </span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-x-10 gap-y-5">
          {[
            [
              '70% Arabica · Chikmagalur',
              'We chose Chikmagalur for its coffee-growing heritage. The altitude, rainfall and soil there shape how the beans taste.',
            ],
            ['30% Robusta · Coorg', 'The other 30% comes from Coorg, also in Karnataka.'],
            [
              'Medium-dark roast · 18–20 hrs',
              'We roast medium-dark, then steep the grounds in cold water for 18 to 20 hours. No heat at any point.',
            ],
          ].map(([title, text]) => (
            <div key={title} className="flex flex-col gap-1.5 border-t border-cream/15 pt-3.5">
              <h4 className="text-xs font-semibold tracking-[0.12em] text-muted-on-surface uppercase">
                {title}
              </h4>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const WAYS = [
  {
    n: '01',
    name: 'Straight',
    how: 'Open it and drink it cold, straight from the fridge.',
    src: '/images/straight-cold.jpg',
    alt: 'A chilled ZZZ Shot bottle covered in condensation',
  },
  {
    n: '02',
    name: 'Iced latte',
    how: 'Ice, 150 ml cold milk, 1 shot, a pinch of cinnamon.',
    src: '/images/iced-latte.jpg',
    alt: 'Cold brew poured into a glass of iced milk',
  },
  {
    n: '03',
    name: 'Iced americano',
    how: 'Ice, 1 shot and 120 ml cold water. Stir.',
    src: '/images/iced-americano.jpg',
    alt: 'Cold brew poured over a glass of ice',
  },
  {
    n: '04',
    name: 'Coffee tonic',
    how: 'Ice, 120 ml tonic water, 1 shot on top, orange peel.',
    src: '/images/coffee-tonic.jpg',
    alt: 'Cold brew poured over tonic water with an orange peel',
  },
]

export function HowToDrink() {
  return (
    <section id="drink" aria-labelledby="drink-h" className="border-b border-line">
      {/* No right padding on the strip so the cards run off the edge and invite a swipe. */}
      <div className={cn('mx-auto flex max-w-site flex-col gap-7 pl-4 md:pl-5', pad)}>
        <SectionHeader number="04" id="drink-h" className="mr-4">
          How to drink it
        </SectionHeader>
        <div className="mr-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h3 className={h2}>Always cold.</h3>
          <p className="max-w-[420px]">
            Straight from the fridge, or mixed with milk or water. How strong you make it is up to
            you.
          </p>
        </div>
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pr-4 [&::-webkit-scrollbar]:hidden">
          {WAYS.map((w) => (
            <li key={w.n} className="flex-[1_0_240px] snap-start">
              <Link
                href="/recipes"
                className="group flex flex-col gap-3 no-underline hover:text-cream"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-surface">
                  <Image
                    src={w.src}
                    alt={w.alt}
                    fill
                    sizes="(min-width: 761px) 25vw, 70vw"
                    className="object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-bg px-[9px] py-0.5 font-display text-lg font-extrabold">
                    {w.n}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-display text-2xl leading-none font-extrabold uppercase group-hover:text-amber">
                    {w.name}
                  </span>
                  <span className="text-sm text-muted">{w.how}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/recipes" variant="ghost" className="self-start">
          All 7 recipes <ArrowRightIcon size={16} />
        </ButtonLink>
      </div>
    </section>
  )
}

export function ComingSoonCard({ product }: { product: ProductView }) {
  return (
    <article className="flex min-w-0 flex-[1_1_300px] flex-col justify-between gap-[22px] border border-dashed border-cream/30 px-5 py-6">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold tracking-[0.14em] text-amber uppercase">
          Coming in {product.launchMonth ?? '[MONTH]'}
        </p>
        <h3 className="font-display text-[38px] leading-[0.95] font-black uppercase md:text-5xl">
          {product.name}
        </h3>
      </div>
      <dl className="border-t border-line">
        {product.caffeineMg ? (
          <div className="flex items-baseline justify-between border-b border-line py-2.5">
            <dt className="text-sm text-muted">Caffeine</dt>
            <dd className="font-display text-[28px] font-extrabold">
              {product.caffeineMg}
              <span className="ml-[3px] text-[15px]">MG</span>
            </dd>
          </div>
        ) : null}
        {product.sweetener ? (
          <div className="flex items-baseline justify-between border-b border-line py-2.5">
            <dt className="text-sm text-muted">Sweetener</dt>
            <dd className="text-[15px] font-semibold">{product.sweetener}</dd>
          </div>
        ) : null}
      </dl>
      <ButtonLink href="#newsletter" variant="ghost" size="sm">
        Tell me when it is out
      </ButtonLink>
    </article>
  )
}

export function Story() {
  return (
    <section id="story" aria-labelledby="story-h">
      <div className={cn(wrap, pad, 'flex flex-col gap-8')}>
        <SectionHeader number="06" id="story-h">
          Our story
        </SectionHeader>
        <div className="flex flex-wrap items-center gap-x-14 gap-y-7">
          <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-[18px]">
            <h3 className="font-display text-[40px] leading-[0.9] font-black text-balance uppercase md:text-[clamp(48px,7vw,96px)]">
              Made for one athlete first.
            </h3>
            <p className="max-w-[520px] text-base md:text-lg">
              Saanya has made this cold brew for herself since school, back when she was training as
              an athlete. When she went looking for something like it in the market, there was
              nothing.
            </p>
            <p className="max-w-[520px] text-base md:text-lg">
              In April 2026, the two of us, Saanya and Satvik, started The ZZZ Shot to bottle it.
            </p>
            <Link
              href="/our-story"
              className="inline-flex min-h-11 items-center gap-2.5 self-start text-sm font-semibold tracking-[0.08em] uppercase no-underline"
            >
              Read our story <ArrowRightIcon size={16} />
            </Link>
          </div>
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
            <div className="relative aspect-video overflow-hidden [clip-path:polygon(8%_0,100%_0,100%_100%,0_100%)]">
              <Image
                src="/images/dawn-shoes.jpg"
                alt="Running shoes, keys and a chilled ZZZ Shot bottle on a kitchen counter at dawn"
                fill
                sizes="(min-width: 761px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex min-h-24 items-center justify-center border border-dashed border-cream/30 p-4 text-center text-xs tracking-[0.08em] text-muted uppercase">
              [Founder photo: Saanya and Satvik]
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Newsletter() {
  return (
    <section id="newsletter" className="border-b border-line lanes">
      <div className={cn(wrap, pad, 'flex flex-wrap items-end justify-between gap-x-16 gap-y-7')}>
        <p className="min-w-0 flex-[1_1_460px] origin-bottom-left -skew-x-[8deg] font-display text-[64px] leading-[0.82] font-black uppercase md:text-[clamp(72px,13vw,176px)]">
          Bottoms <span className="text-amber">Up!!!</span>
        </p>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
          <EmailSignup
            id="newsletter-email"
            source="newsletter"
            label="New recipes, restocks and the Lite launch, by email."
            buttonLabel="Sign up"
            size="lg"
          />
          <a
            href={BRAND.instagramUrl}
            rel="noopener"
            className="inline-flex min-h-11 items-center gap-2.5 self-start font-semibold no-underline"
          >
            <InstagramIcon />
            Follow us on Instagram
          </a>
        </div>
      </div>
    </section>
  )
}
