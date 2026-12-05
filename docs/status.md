# Project status

Last updated 5 December 2026. Work is paused after Step 6. This file is the single place to see what is done, what is
pending, and what is waiting on a decision. Production to-dos live in [`launch-checklist.md`](launch-checklist.md);
how to try the site yourself is in [`testing-guide.md`](testing-guide.md).

## Done

| Step | What | State |
| --- | --- | --- |
| 1 | Foundation: Next.js 16, TypeScript, Tailwind, Payload CMS, Postgres in Docker, CI, uv tooling for images and docs | Done |
| 2 | Site shell: announcement bar, header, footer, buttons and form fields, cart drawer, 404 | Done |
| 3 | Data model and admin: products, packs, stock, orders, customers, discounts, pincodes, settings, legal pages, seed data | Done |
| 4 | Storefront from the database: Home, Shop, Product (one template, any number of products) | Done |
| 5 | Cart saved in the browser, priced by the server every time | Done |
| 6 | OTP sign-in and checkout with cash on delivery (address, pincode check, discount codes, atomic stock) | Done |

## Pending steps

| Step | What | Waiting on |
| --- | --- | --- |
| 7 | **Online payment (Razorpay):** UPI, card, netbanking. Verify signatures, handle confirmation callbacks safely, release held stock when a payment is abandoned. | Razorpay account and test keys, and the stock-hold decision below |
| 8 | **Subscriptions:** create at checkout, pause, skip, cancel, change interval or pack. | Decision: Razorpay Subscriptions (UPI Autopay, card mandates) or charge each cycle with a reminder link |
| 9 | **Account area:** orders (status, invoice download, reorder), subscriptions, addresses, profile, log out. Also makes "View my order" work. | Nothing |
| 10 | **Content pages:** Recipes (7 recipes plus the "on the go" tip), Our Story, FAQ and Contact, legal page template, so the header and footer links stop going to the 404 | Owners: founder photos, FAQ answers, legal text, recipe photos for two recipes |
| 11 | **Email, invoices, WhatsApp:** order confirmation email, GST invoice PDF, WhatsApp and SMS order updates (the order-placed page already promises these) | Email provider (for example Resend), WhatsApp Business account, owners' registered address and GST details |
| 12 | **Hardening and launch:** rate limits (discount-code guessing, sign-up forms), Content-Security-Policy, error monitoring, SEO (structured data, sitemap, robots, share images), Lighthouse 90+ and accessibility 95+, deploy to Vercel with the production database | Hosting accounts, domain |

Order of work is flexible. Steps 9 and 10 do not depend on payments and could go first if payment keys are slow to arrive.

## Open decisions

| Decision | Status | My recommendation |
| --- | --- | --- |
| Razorpay account and test keys | **Not answered.** Asked at the end of Step 6; work was paused instead. | Build behind an adapter with a built-in fake provider so everything is testable now, then verify against real test keys when they arrive. Live payments need business KYC first. |
| How long packs are held during an online payment | **Not decided.** You asked for this to be noted. | 15 minutes. Long enough to approve a UPI request, short enough that abandoned checkouts do not lock up a small batch. |
| Subscriptions: Razorpay Subscriptions or per-cycle payment link | Not asked yet (Step 8) | Razorpay Subscriptions if mandate fees and limits suit the price point; otherwise a reminder link each cycle. |
| SMS provider for OTP (MSG91, Firebase or other) | Built behind an interface; no provider connected | MSG91 for India. **DLT registration takes 1 to 3 weeks, so start it now.** |
| Media storage in production (Vercel Blob or Cloudflare R2) | Deferred by you | Vercel Blob if hosting on Vercel; R2 if cost at scale or independence matters. |
| Cart stored in the browser or on the server | Browser for now (your decision) | Revisit only if the owners want abandoned-cart reminders or carts that follow people across devices. |

## Waiting on the owners

From the brief, section 8, plus things found while building:

- FSSAI licence number (blocks selling online).
- Prices, MRP, GST rate and whether prices include GST; pack sizes (1, 3, 6 or 3 and 6); subscription intervals and discount.
- Free-shipping threshold, shipping fee, minimum order, COD (yes or no, fee, limit).
- Delivery coverage (pincodes), dispatch time, courier, cold-chain packaging, delivery estimate text.
- Shelf life, registered office and dispatch addresses, grievance officer, WhatsApp Business number.
- Return, refund and cancellation policies; all legal page text.
- Cold Brew Lite: ingredients, nutrition, price, photos, launch month.
- Sodium value (lab retest), then % RDA = mg per serve / 2000 x 100.
- Founder photos and a vector logo (SVG). The current logo is a small PNG.
- Confirm the steep time (18 hours in the questionnaire, 18 to 20 in the design) and confirm which photo is the real track photo.
- FAQ answers marked pending.
- **The printed label shows 93 kcal per serve; the nutrition sheet says 9.3. The label looks wrong.**

## Known gaps and shortcuts

- **Only cash on delivery completes an order.** UPI, card and netbanking show as disabled.
- **Subscriptions cannot be paid for yet** (they need online payment), so a cart containing one cannot check out.
- **No SMS is sent** in production until a provider is connected. In development the code is printed in the server log.
- **Links to unbuilt pages** (Recipes, Our Story, FAQ, policies, Account) go to the 404 for now.
- Order-placed page says "We will send updates on WhatsApp and SMS", which nothing sends yet.
- Image names for `track-night` and `ice-texture` are guesses at what the owners meant.
- Stock is claimed in a transaction and the order written afterwards. If the server dies between the two, a few packs stay claimed with no order. Rare; see the checklist.
- Old OTP rows are never cleared (harmless).
- The admin uses Payload's own look, not the storefront's.
- `src/migrations/*` are generated; never edit by hand.
