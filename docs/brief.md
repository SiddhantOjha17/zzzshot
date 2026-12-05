# The ZZZ Shot · Website build brief

This folder is everything needed to build [**thezzzshot.com**](http://thezzzshot.com), a D2C store for The ZZZ Shot, an Indian ready-to-drink cold brew coffee shot. Read this whole file before writing code.

```
BRIEF.md                 this file: product facts, design system, page specs, stack, open items
design/                  the approved page designs (HTML source from the design canvas)
  home.dc.html
  shop.dc.html
  product.dc.html        one template for every product (has a Cold Brew / Lite switch)
  cart-drawer.dc.html
  checkout.dc.html       4 steps in one file: phone OTP, address, payment, order placed
assets/                  web-ready images (watermarks cropped) and the logo
reference/               the founders' questionnaire, the nutrition panel, the bottle label PDF

```

The live design canvas (private to the owner, ask them for screenshots or exports if you need visuals): [https://claude.ai/code/artifact/4968f5ee-cf10-4cc2-a054-e2f7a3fb8aa2](https://claude.ai/code/artifact/4968f5ee-cf10-4cc2-a054-e2f7a3fb8aa2)

---

## 1. Ground rules

1. **Product facts are fixed.** Use the wording in section 2 exactly. Never invent claims (no "energy", "focus", "boost", performance or health claims), statistics, reviews or testimonials. Anything on the site must match the bottle label.
2. **Anything commercial is admin-editable.** Prices, pack sizes, subscription frequencies and discounts, shipping threshold, COD fee, banners, offers and stock are not final. Never hardcode them. Seed the database with obvious placeholders (`₹XXX`, `XX%`, `Every X weeks`).
3. **Placeholders in square brackets** (`[Tax note]`, `[Delivery estimate]`, `[FSSAI Lic. No.]`) mean the owners have not supplied that fact yet. Keep them visible and editable. Never fill them with a guess.
4. **Mobile first.** Most traffic will be on phones. Build and test at 390 px wide first, then scale up. Desktop content max width is 1240 px.
5. **Dark theme only. English only.**
6. **Multiple products.** Cold Brew Lite launches in 2 to 3 months. Shop, product page, cart, checkout and admin must handle N products, each with its own status (available or coming soon).
7. **Avoid generic AI-site patterns:** centered hero with a pill badge, rows of three icon cards, gradients everywhere, glassmorphism, emoji, stock phrases ("elevate your routine", "fuel your day").

---

## 2. Product facts (use exactly)

|                   |                                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Brand name        | THE ZZZ SHOT / The ZZZ Shot                                                                                            |
| Tagline           | Bottoms Up!!! (three exclamation marks, always)                                                                        |
| Product           | Cold Brew, a 60 ml cold brew coffee shot, ready to drink                                                               |
| Caffeine          | 140 mg per bottle                                                                                                      |
| Ingredients       | Water, coffee. Nothing else.                                                                                           |
| Beans             | 70% Arabica (Chikmagalur), 30% Robusta (Coorg). Medium-dark roast.                                                     |
| Brew              | Steeped cold for 18 to 20 hours (see open item 13)                                                                     |
| Claims allowed    | No sugar, no preservatives, dairy-free, vegan, no chemicals                                                            |
| Storage           | Must be refrigerated                                                                                                   |
| How to drink      | Straight and cold, or mixed with milk or water. Strength is personal.                                                  |
| Pack              | 60 ml PET bottle                                                                                                       |
| Country of origin | India                                                                                                                  |
| Instagram         | [https://www.instagram.com/thezzzshot](https://www.instagram.com/thezzzshot) (show as an icon link, not "@thezzzshot") |
| Customer care     | +91 77380 97899 · [thezzzshot@gmail.com](mailto:thezzzshot@gmail.com)                                                  |
| Seller            | Sole proprietorship of Saanya Khan · GSTIN 27JCMPK7334A1ZH                                                             |

**Warning text.** Show verbatim on every product page, directly below the Add to cart button:

> Not recommended for children, pregnant or lactating women or persons sensitive to caffeine. Do not consume more than 2 bottles in a day.

**Cold Brew Lite (coming soon):** 60 ml, 80 mg caffeine, sweetened with monk fruit. Full ingredients, nutrition, price and photos not supplied yet.

**Nutrition panel (Cold Brew).** Copy from `reference/nutrition-panel.docx`; do not retype from memory.

| Per                       | 100 ml   | Serve (60 ml) | % RDA per serve |
| ------------------------- | -------- | ------------- | --------------- |
| Energy (kcal)             | 15.6     | 9.3           | 0.5%            |
| Protein (g)               | 0.8      | 0.5           | –               |
| Carbohydrate (g)          | 3.2      | 1.9           | –               |
| of which Total Sugars (g) | &lt;0.1  | &lt;0.1       | –               |
| of which Added Sugars (g) | 0        | 0             | 0%              |
| Total Fat (g)             | &lt;0.1  | &lt;0.1       | &lt;0.1%        |
| Sodium (mg)               | \[\_\_\] | \[\_\_\]      | \[\_\_\]%       |

Footnote: "*% RDA is based on a 2000 kcal diet. Values are approximate averages." Serving size: 60 ml | Servings per pack: 1. Sodium is waiting on a lab retest; keep it editable in admin.

**Story (always written as "we").** Founded April 2026 by Saanya and Satvik. Saanya, an athlete, has made this cold brew for herself since school. When she looked for something like it in the market, there was nothing. Main audience: people into fitness, then students and working professionals. Why Chikmagalur: its coffee-growing heritage; the altitude, rainfall, soil and traditional cultivation shape the beans' flavour.

---

## 3. Design system

Direction is **"Track"**: Saanya is an athlete and the only real product photo is on an indoor running track. Lane lines, scoreboard numerals, numbered sections like lanes, and the logo's forward slant drive angles.

### Colour tokens

| Token              | Hex                     | Use                                                          |
| ------------------ | ----------------------- | ------------------------------------------------------------ |
| `bg`               | `#0F0C0A`               | warm black page background                                   |
| `surface`          | `#24150F`               | brown surfaces: beans section, inputs, cards on dark         |
| `cream`            | `#F2EADF`               | text on dark, and the **cream accent** surfaces (see rules)  |
| `cream-raised`     | `#FBF6EE`               | inputs and selected cards sitting on cream                   |
| `amber`            | `#E3A21A`               | primary buttons, small markers. **Under 10% of any screen.** |
| `amber-hover`      | `#F2B53A`               | primary button hover                                         |
| `muted`            | `#8C847C`               | secondary text on `bg`                                       |
| `muted-on-surface` | `#A39A90`               | secondary text on `surface`                                  |
| `ink`              | `#1A120D`               | text on cream                                                |
| `muted-on-cream`   | `#6B6159`               | secondary text on cream                                      |
| `amber-on-cream`   | `#8A5200`               | accent text on cream (plain amber fails contrast on cream)   |
| `line`             | `rgba(242,234,223,.12)` | hairlines on dark                                            |
| `line-on-cream`    | `rgba(26,18,13,.16)`    | hairlines on cream                                           |

The gold gradient appears **only inside the logo**.

**Cream accent rules (approved by the client).** Pages stay dark. Cream appears only as accents that contrast with the dark: the announcement bar, the WATER / COFFEE slanted slabs, the product buy box and product cards, the cart subtotal block and the checkout order summary. Never make a whole section or screen cream.

### Type

- **Big Shoulders** (Google Fonts, `opsz` + `wght` axes, weights 600 to 900) for headlines, numbers and prices. Uppercase for headlines. This is the family formerly called Big Shoulders Display. Fallback: `'Arial Narrow', sans-serif`.
- **Instrument Sans** (400 to 700) for everything else. Fallback: `'Helvetica Neue', Arial, sans-serif`.

| Role                | Desktop                                            | Phone (≤760 px)  |
| ------------------- | -------------------------------------------------- | ---------------- |
| Hero h1             | clamp(68px, 11vw, 156px), line-height .86          | 52px, .9         |
| Section heading     | clamp(44px, 6vw, 80px)                             | 38px             |
| Water / Coffee      | clamp(64px, 10vw, 128px)                           | 60px             |
| Scoreboard numerals | 72px, units 26px                                   | 44px, units 16px |
| Product name        | 48 to 64px                                         | 38 to 46px       |
| Body                | 16px, lede 18px                                    | 16px             |
| Labels / eyebrows   | 12 to 13px, uppercase, letter-spacing .14 to .16em | same             |

### Layout and motifs

- Container: max 1240 px, side padding 20 px (16 px on phone). Section padding 72 px top and bottom (48 px on phone). Breakpoint 760 px.
- **Section header** = number in amber Big Shoulders ("02") + uppercase label in muted + a hairline under it.
- **Lane lines** background: `repeating-linear-gradient(102deg, transparent 0 143px, rgba(242,234,223,.07) 143px 144px)` on the hero and the newsletter section.
- **Slant**: about 12 deg, taken from the logo. Used on clip-paths (hero photo edge, 70/30 bean bar, WATER / COFFEE slabs) and `skewX(-12deg)` on "Bottoms Up!!!" and the "Keep refrigerated" band.
- **Z-ero device** (from the bottle label): in "Zero sugar / Zero preservatives / Zero dairy", the Z is amber and skewed.
- **Keep refrigerated band**: a full-width amber strip, dark text, skewed heading. On Home, Shop and order-placed.
- Buttons: primary amber with dark text, 52 to 54 px tall, radius 2 px, uppercase, letter-spacing .06em. Ghost buttons: 1 px cream border at 30% alpha.
- Hit targets at least 44 px. Text contrast 4.5:1 minimum. Visible focus ring: 2 px amber (amber-on-cream on cream surfaces).
- Icons: simple 1.8 px stroke line icons. No emoji anywhere.

### Header and footer

- **Announcement bar** (cream, 12 px text): "Free shipping over ₹XXX · Subscribe and save XX%", admin-editable.
- **Header** (sticky, dark): logo left. Nav: Shop, Recipes, Our Story (**no FAQ in the nav**, client decision). Right: account icon, cart icon with count. On phone the nav collapses into a menu button.
- **Footer**: logo, "Cold brew coffee shots, made in India.", Instagram icon. Columns: Shop (Cold Brew, Cold Brew Lite (soon), Subscriptions) · About (Our Story, Recipes) · Help (FAQ, Contact, phone, email) · Policies (Shipping, Returns and refunds, Terms, Privacy, Grievance officer). Fine print: "© 2026 The ZZZ Shot. Made in India. FSSAI Lic. No. [XXXXXXXXXXXXXX] · GSTIN 27JCMPK7334A1ZH".

---

## 4. Reading the design files

The files in `design/` come from a design canvas. They are **design references, not production code**:

- Inline `style="…"` values are the exact spacing, sizes and colours. Copy them.
- `<x-dc>`, `<helmet>`, `<sc-for>`, `<sc-if>` and `{{holes}}` are the canvas's template syntax. Read them as "loop", "conditional" and "value", and rebuild them as real components.
- The `<script type="text/x-dc">` block at the bottom of each file holds the demo data and interaction logic (pack picker, subscribe toggle, quantity, cart, checkout steps).
- `data-props` tweaks are design-review switches, not features: `theme` on Home (always use `cream`, meaning dark with cream accents), `product` on the product page, `cartState` on the cart, `startStep` on checkout.
- Links point at canvas file names. Map them: `Main.dc.html` → `/`, `Shop.dc.html` → `/shop`, `Product.dc.html` → `/products/cold-brew`, `Cart.dc.html` → open the cart drawer, `Checkout.dc.html` → `/checkout`. `#recipes`, `#our-story`, `#faq` etc. are the pages in section 5.
- They will not render correctly opened directly in a browser (the canvas runtime is not included).

---

## 5. Pages

### Designed and approved

**Home** `/` (`design/home.dc.html`)

1. Hero: eyebrow "Cold brew coffee shot · 60 ml", h1 "Two ingredients. One shot.", lede, Shop now (amber) + "From ₹XXX a bottle", "Bottoms Up!!!" (hidden on phone). Real track photo on the right with a slanted left edge.
2. Scoreboard: 60 ML · 140 MG · 18–20 HRS · 02 ingredients (2×2 on phone).
3. 02 What is in it: WATER and COFFEE on cream slanted slabs; "That is the whole ingredients list…"; Z-ero list.
4. 03 The beans (brown surface): "Grown in Karnataka. Steeped, never boiled."; 70/30 bar (labels hidden inside the bar on phone); three facts.
5. 04 How to drink: "Always cold."; horizontal photo strip (Straight, Iced latte, Iced americano, Coffee tonic) with scroll-snap on phone; "All 7 recipes" link.
6. 05 Shop: cream product card with 1 / 3 / 6 pack picker (photo swaps per pack), price, Add to cart, warning, "Full details and nutrition" and "Questions? Read the FAQ" links. Lite "coming soon" card with dashed border.
7. Keep refrigerated band.
8. 06 Our story: "Made for one athlete first." + kitchen-at-dawn photo + founder photo placeholder.
9. Newsletter: big skewed "Bottoms Up!!!", email signup, Instagram link.
10. Footer.

**Shop** `/shop` (`design/shop.dc.html`): page head with product count; product grid (available product on a cream card, coming-soon product with a dashed border and an email "notify me"); "Which one?" comparison table (caffeine, sweetener, ingredients, bottle, price); "How subscriptions work" in 3 numbered rows; Keep refrigerated band; footer.

**Product** `/products/[slug]` (`design/product.dc.html`): one template for all products.

- Breadcrumb. Gallery with thumbnails (photo placeholder when a product has no photos).
- **Cream buy box** (sticky on desktop): size and caffeine eyebrow, name, one-line description, price (struck-through one-time price + "Save XX%" when subscribing), per-bottle price, `[Tax note]`; pack picker; "How to buy" choice: Subscribe and save XX% (default) or One-time purchase; delivery frequency chips when subscribing; quantity stepper; Add to cart; **warning text directly under the button**; Keep refrigerated and delivery-estimate rows.
- When the product is coming soon: hide purchase type, quantity and Add; show an email "notify me" form.
- Then: Z-ero claims strip; 01 What is in it (cream slabs + blend bar + spec list); 02 Nutrition (the panel above, in a bordered box); 03 How to drink; 04 Questions (accordion, 5 items, "See all questions").
- Phone: a sticky bottom bar with price, selection summary and Add to cart.

**Cart drawer** (`design/cart-drawer.dc.html`): right-side drawer, full width on phone, page dimmed behind. Title with count; free-shipping progress bar ("You are ₹XXX away from free shipping"); line items (thumbnail, name, price, pack, subscription or one-time label, quantity stepper, Remove); one-time items show "Subscribe instead and save XX%" with a Switch button; cream footer with Subtotal, Subscription savings, "[Tax note]", Checkout, Continue shopping. Empty state: "Nothing here yet." + Shop Cold Brew.

**Checkout** `/checkout` (`design/checkout.dc.html`): minimal header (logo, "Checkout", Back to cart). Steps collapse to a one-line summary with "Change" once done.

1. **Mobile number**: +91 prefix, Send OTP, 6 digit boxes, "Resend code in 0:30", Change number, Verify and continue. Optional email for the invoice. This is also the login (no passwords).
2. **Delivery address**: full name, pincode with live serviceability message ("We deliver to 400XXX. Arrives in [X–X] days."), flat/building, area/street, landmark (optional), city, state, Save as Home / Work / Other, "Save this address to my account", optional "Add GST details" (GSTIN + business name).
3. **Payment**: UPI, Credit or debit card, Netbanking, Cash on delivery (+₹XX fee, added as a line in the summary). Button reads "Pay ₹XXX", or "Place order · ₹XXX" for COD.
4. **Order placed**: "Bottoms Up!!!", order number, WhatsApp and SMS note, delivery estimate, payment method, subscription line, amber "Keep refrigerated" note, View my order, Continue shopping.

Cream order summary: line items, discount code, subtotal, subscription savings, shipping, COD fee when chosen, total, `[Tax note]`. On phone it sits above the steps, collapsed behind "Show order summary · ₹XXX".

### Not designed yet (build in the same system, then show the owners for review)

- **Account** `/account`: Orders (status, items, invoice download, reorder); Subscriptions (product, pack, frequency, next delivery date, **Pause, Skip next delivery, Cancel**, change frequency or pack, change address); Addresses (add, edit, delete, default); Profile (phone, email); Log out.
- **Our Story** `/our-story`: the story from section 2, founder photos (placeholders until supplied), why Chikmagalur and Coorg, the brew. Ask the owners before adding any further copy.
- **Recipes** `/recipes`: all 7 on one page, each with photo, name and steps:
  1. **Straight, chilled.** Open and drink it cold, straight from the fridge. (`straight-cold.jpg`)
  2. **Iced latte.** Fill a glass with ice, add 150 ml cold milk, pour in 1 shot, finish with a pinch of cinnamon, and stir. (`iced-latte.jpg`)
  3. **Cold coffee.** Blend 1 shot, 150 ml cold milk and 4–5 ice cubes for about 10 seconds. Sprinkle cinnamon or cocoa on top, and sweeten if you like. (photo placeholder)
  4. **Iced americano.** Ice, 1 shot and 120 ml cold water. Stir. (`iced-americano.jpg`)
  5. **Coffee tonic.** Ice, 120 ml chilled tonic water, and 1 shot poured on top, with an orange peel twist. (`coffee-tonic.jpg`)
  6. **Oat milk vanilla latte (dairy-free).** Ice, 150 ml oat milk, a few drops of vanilla and 1 shot. (photo placeholder)
  7. **Affogato-style.** Put a scoop of vanilla ice cream in a cup and pour 1 shot over it. (`affogato.jpg`)
  8. (Also from the owners, use as a tip, not a recipe:) **On the go.** Keep a bottle in a small cooler with an ice pack, and have it chilled on your way to the gym or class. (photo placeholder)
- **FAQ and Contact** `/faq` (FAQ is reached from the footer, product pages and the shop card, not the nav). Questions from the owners: What is ZZZ Shot? · How is it pronounced? · What is in it? Is there any sugar or preservative? · How much caffeine does one shot have? · What is the difference between this and instant coffee? · Why is cold brew better than an espresso? · Can we mix it with milk/water or make our own drink? · Can I heat it? · Does it need to be refrigerated? · How long does it last? · When should I consume it? · How many can I consume in a day? Answer only from section 2 facts; leave `[Answer pending]` where no fact exists (pronunciation, heating, instant coffee and espresso comparisons, shelf life, when to drink). Contact block: phone, email, WhatsApp `[pending]`, a contact form, grievance officer details.
- **Legal template** `/[policy]`: one plain text template for Shipping, Returns and refunds, Terms, Privacy, Grievance officer. Admin-editable rich text, "Last updated" date. Policy content is pending from the owners.
- **404 page** in the same style.

---

## 6. Recommended stack

The owners want a simple admin panel, a cheap cloud database and launch by the end of December. Recommended:

- **Next.js (App Router) + TypeScript + Tailwind CSS**, with the tokens above in the Tailwind theme. Deploy on Vercel.
- **Postgres** on a free or low tier (Supabase or Neon), with **Prisma or Drizzle**.
- **Admin panel**: protected `/admin` (owners only) to manage products (status available / coming soon, photos, copy, nutrition, claims), variants (pack sizes and prices), subscription frequencies and discounts, shipping threshold and serviceable pincodes, COD on/off and fee, discount codes, announcement bar text, orders, subscriptions, customers, newsletter signups and legal pages.
- **Payments: Razorpay** (UPI, cards, netbanking). Use Razorpay Subscriptions (UPI Autopay and card mandates) for recurring orders, or charge each cycle with a reminder link if mandate fees or limits do not fit. COD is handled in-app as an unpaid order.
- **Phone OTP**: an Indian SMS provider with DLT registration (for example MSG91), or Firebase phone auth. WhatsApp order updates via the WhatsApp Business API once the owners set up the account.
- **Email**: transactional email (order confirmation, GST invoice PDF) from the domain, for example Resend.
- Confirm these choices with the owners before building; they asked for the cheapest option that works.

---

## 7. Compliance checklist (confirm details with the owners' FSSAI consultant)

- **Do not take orders until the FSSAI licence is issued.** The owners cannot sell online before then. Show the licence number in the footer and on product pages once it arrives.
- Indian e-commerce rules: show the seller's legal name and address, customer care contacts, grievance officer name and contact, return and refund policy, price breakup, and country of origin.
- Packaged food sold online: the product page shows the declarations on the label (product name, net quantity 60 ml, MRP inclusive of taxes, ingredients, nutrition, manufacturer or packer details, customer care, country of origin, storage, warning). Manufacturer details are to be left blank for now, as the owners asked.
- FSSAI online sales: products must reach the customer with at least 30% of shelf life or 45 days left. Shelf life is about 7 to 10 days refrigerated, so the owners must confirm how this applies. Delivery will likely be limited to serviceable pincodes, hence the pincode check.

---

## 8. Open items (pending from the owners)

1. FSSAI licence number (blocks selling online).
2. Prices, MRP, GST rate and whether prices include GST (`[Tax note]`).
3. Pack sizes: the design shows 1, 3 and 6; the questionnaire says 3 and 6, not confirmed. Keep them admin-driven.
4. Subscription frequencies and discount; first-order and launch offers.
5. Free-shipping threshold, shipping charges, minimum order value, COD (yes, fee, limit).
6. Delivery coverage (pincodes), dispatch time, courier or 3PL, cold-chain packaging, delivery estimate text.
7. Shelf life (unopened and once opened). The questionnaire says about 7 to 10 days.
8. Registered office and dispatch addresses; grievance officer; WhatsApp Business number.
9. Return, refund and cancellation policies; all legal page text.
10. Lite: ingredients, nutrition, price, photos, launch month.
11. Sodium value (lab retest), then % RDA = (mg per serve ÷ 2000) × 100.
12. Founder photos and a vector logo (SVG). `assets/logo-on-dark.png` is a 350 px cutout from a small PNG and is only fit for small sizes.
13. **Steep time conflict**: the questionnaire says 18 hours; the design brief says 18 to 20 hours. The design uses 18 to 20. Confirm before launch.
14. FAQ answers listed as pending in section 5.
15. Reviews: owners prefer collecting them over WhatsApp after purchase; testimonial videos are coming. Show none until real ones with permission exist.
16. "Also available at" (Amazon, Blinkit, Zepto): not yet; leave a hidden admin-toggled section.

Not a website issue, but flag it to the owners: the print label PDF shows Energy per serve as **93** kcal; the nutrition sheet says **9.3**. The label looks wrong.

---

## 9. Assets

| File                                                                       | What it is                                                                                              | Used on                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `track-real.jpg`                                                           | **Real photo**: the bottle on a rail at an indoor track. The source of truth for how the product looks. | Home hero, product gallery              |
| `bottle-single.jpg`                                                        | Studio shot, one bottle                                                                                 | Product, pack picker (1), cart          |
| `pack-3.jpg`, `pack-6.jpg`                                                 | Studio shots, 3 and 6 bottles                                                                           | Pack picker, shop card, cart            |
| `straight-cold.jpg`                                                        | Close-up with condensation                                                                              | How to drink, product gallery, recipe 1 |
| `iced-latte.jpg`, `iced-americano.jpg`, `coffee-tonic.jpg`, `affogato.jpg` | Recipe pours                                                                                            | How to drink, recipes                   |
| `dawn-shoes.jpg`                                                           | Running shoes, keys and bottle on a kitchen counter at dawn                                             | Our story                               |
| `track-night.jpg`, `track-wide.jpg`, `ice-texture.jpg`                     | Extra mood shots (unused so far)                                                                        | Optional: story, 404, recipes header    |
| `logo-on-dark.png`                                                         | Transparent logo cutout (gold gradient)                                                                 | Header, footer                          |

Apart from `track-real.jpg`, these are AI renders. The Gemini sparkle watermark in the bottom-right corner has been cropped out (bottom 9% removed), and they are resized to at most 2000 px. Serve them as responsive AVIF/WebP (for example `next/image`) with real alt text. The full-resolution originals are with the owners.

---

## 10. Done means

- Every page above works at 390 px and at 1280 px, with no horizontal scroll.
- Lighthouse on mobile: performance 90+, accessibility 95+.
- Real buttons, links and labelled inputs; keyboard navigation works; focus is visible.
- All commercial values come from the database and are editable in `/admin`.
- Checkout handles OTP login, saved addresses, all four payment methods, subscriptions (create, pause, skip, cancel) and webhooks for payment status.
- SEO: titles and meta descriptions per page, Open Graph images, `Product` structured data, sitemap, robots.
