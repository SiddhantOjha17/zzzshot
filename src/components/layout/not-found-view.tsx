import { ButtonLink } from '@/components/ui/button'
import { Eyebrow } from '@/components/ui/eyebrow'

export function NotFoundView() {
  return (
    <section className="lanes">
      <div className="mx-auto flex min-h-[60dvh] max-w-site flex-col justify-center gap-6 px-4 py-16 md:px-5">
        <Eyebrow rule>Error 404</Eyebrow>
        <h1 className="font-display text-[52px] leading-[0.9] font-black uppercase md:text-[clamp(68px,11vw,156px)] md:leading-[0.86]">
          Page not found.
        </h1>
        <p className="max-w-[470px] text-lg">
          The page you are looking for is not here. It may have moved, or the link may be wrong.
        </p>
        <div className="flex flex-wrap gap-3.5">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/shop" variant="ghost" size="md">
            Shop
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
