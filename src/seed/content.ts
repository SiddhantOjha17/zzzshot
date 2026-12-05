/**
 * Seed content. Product facts come from docs/brief.md section 2 and the nutrition panel
 * document; commercial values (prices, stock, discounts) are deliberately left empty.
 * Anything in [square brackets] is a fact the owners have not supplied yet.
 */
export const COLD_BREW = {
  name: 'Cold Brew',
  slug: 'cold-brew',
  status: 'available' as const,
  shortDescription: 'Water, coffee. Unsweetened.',
  sortOrder: 1,
  volumeMl: 60,
  caffeineMg: 140,
  sweetener: 'None',
  ingredients: [{ name: 'Water' }, { name: 'Coffee' }],
  claims: [
    { lead: 'Z', rest: 'ero sugar' },
    { lead: 'Z', rest: 'ero preservatives' },
    { lead: 'Z', rest: 'ero dairy' },
    { lead: '', rest: 'Vegan' },
  ],
  blend: [
    { name: 'Arabica', percent: 70 },
    { name: 'Robusta', percent: 30 },
  ],
  specs: [
    { label: 'Arabica', value: '70%, from Chikmagalur' },
    { label: 'Robusta', value: '30%, from Coorg' },
    { label: 'Roast', value: 'Medium-dark' },
    // Open item 13: the questionnaire says 18 hours, the brief says 18 to 20. Confirm before launch.
    { label: 'Brew', value: 'Steeped cold for 18 to 20 hours' },
  ],
  nutritionRows: [
    { label: 'Energy (kcal)', per100ml: '15.6', perServe: '9.3', rdaPercent: '0.5%' },
    { label: 'Protein (g)', per100ml: '0.8', perServe: '0.5', rdaPercent: '–' },
    { label: 'Carbohydrate (g)', per100ml: '3.2', perServe: '1.9', rdaPercent: '–' },
    {
      label: 'of which Total Sugars (g)',
      per100ml: '<0.1',
      perServe: '<0.1',
      rdaPercent: '–',
      indent: true,
    },
    {
      label: 'of which Added Sugars (g)',
      per100ml: '0',
      perServe: '0',
      rdaPercent: '0%',
      indent: true,
    },
    { label: 'Total Fat (g)', per100ml: '<0.1', perServe: '<0.1', rdaPercent: '<0.1%' },
    // Waiting on a lab retest. Kept editable in admin.
    { label: 'Sodium (mg)', per100ml: '[__]', perServe: '[__]', rdaPercent: '[__]%' },
  ],
  howToDrink: [
    { title: 'Straight', text: 'Open it and drink it cold, straight from the fridge.' },
    {
      title: 'With milk',
      text: 'Ice, 150 ml cold milk, then the shot. A pinch of cinnamon if you like.',
    },
    { title: 'With water', text: 'Ice, the shot and 120 ml cold water. Stir.' },
  ],
  faqs: [
    { question: 'How much caffeine is in one bottle?', answer: '140 mg, in one 60 ml bottle.' },
    {
      question: 'Can I mix it with milk or water?',
      answer:
        'Yes. Drink it straight, or mix it with milk or water. How much you add depends on how strong you like it.',
    },
    {
      question: 'Does it need to be refrigerated?',
      answer: 'Yes. Keep it in the fridge, and put it there as soon as your order arrives.',
    },
    {
      question: 'How many can I have in a day?',
      answer:
        'No more than 2 bottles in a day. It is not recommended for children, pregnant or lactating women or persons sensitive to caffeine.',
    },
    {
      question: 'How long does it last?',
      answer: '[Shelf life unopened, and how long it keeps once opened.]',
    },
  ],
}

export const COLD_BREW_LITE = {
  name: 'Cold Brew Lite',
  slug: 'cold-brew-lite',
  status: 'coming-soon' as const,
  launchMonth: '[MONTH]',
  shortDescription: 'Sweetened with monk fruit.',
  sortOrder: 2,
  volumeMl: 60,
  caffeineMg: 80,
  sweetener: 'Monk fruit',
  ingredients: [{ name: '[Ingredients]' }],
  claims: [
    { lead: '', rest: '80 mg caffeine' },
    { lead: '', rest: 'Monk fruit' },
    { lead: '', rest: '[Claim]' },
    { lead: '', rest: '[Claim]' },
  ],
  blend: [],
  specs: [],
  nutritionRows: [
    { label: 'Energy (kcal)', per100ml: '[__]', perServe: '[__]', rdaPercent: '[__]' },
    { label: 'Carbohydrate (g)', per100ml: '[__]', perServe: '[__]', rdaPercent: '–' },
    {
      label: 'of which Added Sugars (g)',
      per100ml: '[__]',
      perServe: '[__]',
      rdaPercent: '[__]',
      indent: true,
    },
  ],
  howToDrink: COLD_BREW.howToDrink,
  faqs: COLD_BREW.faqs.map((f) =>
    f.question.startsWith('How much caffeine')
      ? { ...f, answer: '80 mg, in one 60 ml bottle.' }
      : f,
  ),
}

/** Pack sizes for Cold Brew. Admin-driven; these are the sizes the design shows. */
export const COLD_BREW_PACKS = [
  { label: '1 bottle', bottles: 1, sku: 'CB-1', sortOrder: 1, imageSlug: 'bottle-single' },
  { label: 'Pack of 3', bottles: 3, sku: 'CB-3', sortOrder: 2, imageSlug: 'pack-3' },
  { label: 'Pack of 6', bottles: 6, sku: 'CB-6', sortOrder: 3, imageSlug: 'pack-6' },
]

/** Gallery order for the Cold Brew product page. */
export const COLD_BREW_GALLERY = [
  'bottle-single',
  'straight-cold',
  'pack-3',
  'pack-6',
  'track-real',
]

export const LEGAL_PAGES = [
  { title: 'Shipping', slug: 'shipping' },
  { title: 'Returns and refunds', slug: 'returns' },
  { title: 'Terms', slug: 'terms' },
  { title: 'Privacy', slug: 'privacy' },
  { title: 'Grievance officer', slug: 'grievance-officer' },
]

/** Fake numbers so a developer can click through checkout. Never used in production. */
export const DEMO = {
  prices: { 1: 199, 3: 549, 6: 999 } as Record<number, number>,
  stock: 100,
  subscriptionDiscountPercent: 10,
  frequencies: [
    { label: '2 weeks', intervalDays: 14 },
    { label: '4 weeks', intervalDays: 28 },
    { label: '6 weeks', intervalDays: 42 },
  ],
  freeShippingThreshold: 999,
  shippingFee: 60,
  codFee: 40,
}

/**
 * Demo delivery coverage. Developer-only (loaded by `pnpm db:seed:demo`): the real list is the
 * owners' to supply (brief open item 6). One serviceable pincode with and without COD, and one
 * that is deliberately switched off so the "we do not deliver here" message can be tried.
 */
export const DEMO_PINCODES = [
  {
    pincode: '400001',
    city: 'Mumbai',
    state: 'Maharashtra',
    serviceable: true,
    codAvailable: true,
    minDays: 1,
    maxDays: 3,
  },
  {
    pincode: '400050',
    city: 'Mumbai',
    state: 'Maharashtra',
    serviceable: true,
    codAvailable: false,
    minDays: 1,
    maxDays: 3,
  },
  {
    pincode: '560001',
    city: 'Bengaluru',
    state: 'Karnataka',
    serviceable: false,
    codAvailable: false,
    minDays: null,
    maxDays: null,
  },
]

/** A developer-only code for trying the discount box. */
export const DEMO_DISCOUNTS = [{ code: 'WELCOME10', kind: 'percent' as const, percentOff: 10 }]
