/** The label's Z-ero device: an amber, skewed Z followed by the rest of the word. */
export function ZeroWord({ rest }: { rest: string }) {
  return (
    <>
      <span aria-hidden="true" className="inline-block -skew-x-[14deg] text-amber">
        Z
      </span>
      <span className="sr-only">Z</span>
      {rest}
    </>
  )
}
