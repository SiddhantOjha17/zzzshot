import { HomeShopCard } from '@/components/home/shop-card'
import {
  Beans,
  ComingSoonCard,
  Hero,
  HowToDrink,
  Ingredients,
  Newsletter,
  Scoreboard,
  Story,
} from '@/components/home/sections'
import { KeepRefrigeratedBand } from '@/components/ui/keep-refrigerated'
import { SectionHeader } from '@/components/ui/section-header'
import { getProducts } from '@/lib/catalogue'

export default async function HomePage() {
  const products = await getProducts()
  const featured = products.find((p) => p.status === 'available') ?? products[0]
  const comingSoon = products.filter((p) => p.status === 'coming-soon')

  return (
    <>
      <Hero product={featured} />
      <Scoreboard />
      <Ingredients product={featured} />
      <Beans product={featured} />
      <HowToDrink />
      <section id="shop" aria-labelledby="shop-h">
        <div className="mx-auto flex max-w-site flex-col gap-7 px-4 py-12 md:px-5 md:py-[72px]">
          <SectionHeader number="05" id="shop-h">
            Shop
          </SectionHeader>
          <div className="flex flex-wrap gap-4">
            {featured ? <HomeShopCard product={featured} /> : null}
            {comingSoon.map((p) => (
              <ComingSoonCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>
      <KeepRefrigeratedBand />
      <Story />
      <Newsletter />
    </>
  )
}
