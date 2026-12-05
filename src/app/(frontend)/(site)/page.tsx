import { Eyebrow } from '@/components/ui/eyebrow'

// Foundation placeholder. The real home page is built from design/home.dc.html in Step 4.
export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-site flex-col justify-center gap-6 px-4 md:px-5">
      <Eyebrow rule>Cold brew coffee shot · 60 ml</Eyebrow>
      <h1 className="font-display text-[52px] leading-[0.9] font-black uppercase md:text-[clamp(68px,11vw,156px)] md:leading-[0.86]">
        Two ingredients. One shot.
      </h1>
      <p className="font-display text-2xl font-extrabold tracking-wide text-amber uppercase">
        Bottoms Up!!!
      </p>
    </div>
  )
}
