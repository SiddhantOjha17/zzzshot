/** Full-width amber strip with the skewed heading. Home, Shop and order-placed. */
export function KeepRefrigeratedBand() {
  return (
    <section aria-label="Storage" className="bg-amber text-bg">
      <div className="mx-auto flex max-w-site flex-wrap items-center justify-between gap-x-8 gap-y-1.5 px-4 py-4 md:px-5">
        <p className="origin-left -skew-x-12 font-display text-[22px] font-black tracking-[0.06em] uppercase md:text-[30px]">
          Keep refrigerated
        </p>
        <p className="max-w-[620px] text-sm font-medium">
          Nothing in the bottle keeps it fresh except the cold. Put it in the fridge as soon as it
          arrives.
        </p>
      </div>
    </section>
  )
}
