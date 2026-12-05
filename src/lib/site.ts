/**
 * Fixed brand facts from docs/brief.md section 2. These are not commercial
 * values (those live in the database); change them only when the facts change.
 */
export const BRAND = {
  name: 'The ZZZ Shot',
  tagline: 'Bottoms Up!!!',
  blurb: 'Cold brew coffee shots, made in India.',
  instagramUrl: 'https://www.instagram.com/thezzzshot',
  phone: { display: '+91 77380 97899', href: 'tel:+917738097899' },
  email: 'thezzzshot@gmail.com',
  gstin: '27JCMPK7334A1ZH',
  // Pending from the owners; stays visibly bracketed until supplied.
  fssaiLicence: null as string | null,
} as const

export const MAIN_NAV = [
  { label: 'Shop', href: '/shop' },
  { label: 'Recipes', href: '/recipes' },
  { label: 'Our Story', href: '/our-story' },
] as const

export const FOOTER_COLUMNS = [
  {
    title: 'Shop',
    links: [
      { label: 'Cold Brew', href: '/products/cold-brew' },
      { label: 'Cold Brew Lite (soon)', href: '/products/cold-brew-lite' },
      { label: 'Subscriptions', href: '/shop#subscribe' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our Story', href: '/our-story' },
      { label: 'Recipes', href: '/recipes' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'FAQ', href: '/faq' },
      { label: 'Contact', href: '/faq#contact' },
      { label: BRAND.phone.display, href: BRAND.phone.href },
      { label: BRAND.email, href: `mailto:${BRAND.email}` },
    ],
  },
  {
    title: 'Policies',
    links: [
      { label: 'Shipping', href: '/shipping' },
      { label: 'Returns and refunds', href: '/returns' },
      { label: 'Terms', href: '/terms' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Grievance officer', href: '/grievance-officer' },
    ],
  },
] as const
