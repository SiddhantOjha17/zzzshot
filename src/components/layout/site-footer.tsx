import Image from 'next/image'
import Link from 'next/link'

import { InstagramIcon } from '@/components/ui/icons'
import { BRAND, FOOTER_COLUMNS } from '@/lib/site'

export function SiteFooter({ fssaiLicence }: { fssaiLicence: string | null }) {
  return (
    <footer className="bg-bg">
      <div className="mx-auto flex max-w-site flex-col gap-9 px-4 pt-12 pb-6 md:px-5">
        <div className="flex flex-wrap justify-between gap-x-14 gap-y-8">
          <div className="flex flex-[1_1_220px] flex-col gap-3">
            <Image
              src="/images/logo-on-dark.png"
              alt={BRAND.name}
              width={84}
              height={82}
              style={{ width: 84, height: 'auto' }}
            />
            <p className="text-sm text-muted">{BRAND.blurb}</p>
            <a
              href={BRAND.instagramUrl}
              aria-label={`${BRAND.name} on Instagram`}
              rel="noopener"
              className="-ml-2.5 flex h-11 w-11 items-center justify-center hover:text-amber"
            >
              <InstagramIcon />
            </a>
          </div>
          <nav
            aria-label="Footer"
            className="grid flex-[3_1_560px] grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-6 text-[15px]"
          >
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-0.5">
                <h2 className="mb-1.5 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
                  {col.title}
                </h2>
                {col.links.map((link) => (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    className="flex min-h-[34px] items-center no-underline hover:text-amber"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1.5 border-t border-line pt-[18px] text-xs text-muted">
          <span>© 2026 {BRAND.name}. Made in India.</span>
          <span>
            FSSAI Lic. No. {fssaiLicence ?? '[XXXXXXXXXXXXXX]'} · GSTIN {BRAND.gstin}
          </span>
        </div>
      </div>
    </footer>
  )
}
