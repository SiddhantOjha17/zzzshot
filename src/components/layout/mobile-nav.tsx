'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import { CloseIcon, MenuIcon } from '@/components/ui/icons'
import { MAIN_NAV } from '@/lib/site'

/** Phone-only menu. A native modal <dialog>: focus trap, Escape and inert page for free. */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-haspopup="dialog"
        className="-ml-2.5 flex h-11 w-11 items-center justify-center md:hidden"
      >
        <MenuIcon />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="m-0 mr-auto h-dvh max-h-none w-[min(320px,85vw)] animate-drawer-in-left border-r border-cream/15 bg-bg p-0 text-cream backdrop:animate-fade-in backdrop:bg-black/70 md:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-end border-b border-line pr-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="flex h-11 w-11 items-center justify-center"
            >
              <CloseIcon />
            </button>
          </div>
          <nav aria-label="Main" className="flex flex-col px-5 py-4">
            {MAIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-14 items-center border-b border-line font-display text-[32px] font-black uppercase no-underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  )
}
