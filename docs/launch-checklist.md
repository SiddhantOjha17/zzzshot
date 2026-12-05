# Launch checklist

Things that are fine for development but must be decided or done before real customers use the site.
Tick items off as they are done. Add anything new you learn while building.

## Decisions made on purpose, to revisit before launch

- [ ] **Cart is stored in the browser only** (decided in Step 5). Prices are always re-checked by the server,
      so it is safe, but it cannot:
  - send abandoned-cart reminders (WhatsApp or email), or
  - follow a shopper from phone to laptop.

  If the owners want either, move the cart to the server: a `carts` collection keyed by a cookie, linked to the
  customer's phone number after they sign in at checkout. The drawer, pricing function and tests keep their
  shape; only `src/components/cart/cart-provider.tsx` and `src/actions/cart.ts` change.
- [ ] **Orders are closed by default.** `Site settings > Orders > Orders open` stays OFF until the FSSAI licence
      is issued (brief section 7). Checkout is disabled while it is off; the cart still works.
- [ ] **Stock is not reserved when something is added to the cart.** It is checked when the cart is priced and again
      at checkout, and reduced when an order is paid. Someone can lose the last pack between adding and paying.
- [ ] **Per-line limit of 10** packs; no overall cap per order. Revisit if bulk orders become a problem.
- [ ] **Subscribe and save %** shows the design's `XX%` placeholder (disabled) until set per product in admin.

## Sign-in and checkout (Step 6)

- [ ] **Connect an SMS provider for OTP** (MSG91, Firebase or another). Indian SMS needs DLT registration and an approved
      template, which usually takes 1 to 3 weeks: **start this now**. Until then nobody can sign in or check out.
      `OTP_PROVIDER=console` must never be set in production (the app refuses it on an https address).
- [ ] The order-placed page says "We will send updates on WhatsApp and SMS". Make that true (Step 11) or reword it.
- [ ] **Rate limiting.** Codes are limited per phone and per address, but guessing discount codes through the checkout
      has no limit yet (Step 12).
- [ ] Old rows in `otp-challenges` pile up. Harmless; clear them periodically.
- [ ] Stock is claimed in one transaction, then the order is written. If the server dies in between, a few packs stay
      claimed with no order. Rare; reconcile stock counts in admin if the numbers look off.
- [ ] An unset shipping fee or COD fee counts as free. Set both before orders open.
- [ ] Online payments (Step 7) must also release claimed stock when a payment is abandoned.

## Before the first deploy

- [ ] Production Postgres created (Neon or Supabase). Set `DATABASE_URL`; run `pnpm db:migrate`. Migrations are the
      only way the schema changes. Never use "push".
- [ ] `PAYLOAD_SECRET` is a new random value (`openssl rand -hex 32`), different from local, kept only in the host's
      environment settings.
- [ ] `NEXT_PUBLIC_SITE_URL` is the real `https://` address.
- [ ] `UI_PREVIEW` is **not set** (it exposes `/dev/ui`). Verify `/dev/ui` is a 404 on the live site.
- [ ] **The build reads the database** (pages are rendered from it), so the build environment needs `DATABASE_URL`
      pointing at a migrated database.
- [ ] Run `pnpm db:seed` (not `db:seed:demo`) once to create the placeholder catalogue and legal pages.
- [ ] **Media storage:** uploads go to local disk now, which does not persist on Vercel. Pick Vercel Blob or
      Cloudflare R2 and wire Payload's storage adapter (deferred decision).
- [ ] Create each owner's admin login at `/admin`. One role, full access.
- [ ] Email adapter configured (Payload logs "No email adapter" until then): needed for password resets.

## Owners fill in through `/admin`

- [ ] Prices (MRP including GST), GST rate, HSN code, stock count for every pack.
- [ ] Subscribe and save %, and the delivery intervals (`Site settings > Subscriptions`).
- [ ] Free-shipping threshold, shipping fee, minimum order, COD fee and limit.
- [ ] FSSAI licence number, registered and dispatch addresses, grievance officer, WhatsApp number.
- [ ] `[Tax note]`, `[Delivery estimate]` text, Lite launch month.
- [ ] Legal page text (shipping, returns, terms, privacy, grievance officer).
- [ ] Delivery pincodes (`pnpm db:import-pincodes file.csv` or add them in admin).
- [ ] Sodium value (after the lab retest) and the shelf-life FAQ answer.
- [ ] Confirm steep time (18 vs 18 to 20 hours) and which photo is the real track photo.

## Still to build (see the plan)

- [ ] Checkout, OTP login, Razorpay and webhooks, subscriptions, account area (Steps 6 to 9).
- [ ] Recipes, Our Story, FAQ and Contact, legal page template (Step 10).
- [ ] Email, GST invoices, WhatsApp updates (Step 11).
- [ ] **Rate limiting** on sign-up forms and OTP sending, a Content-Security-Policy, error monitoring, structured
      data and sitemap, Lighthouse and accessibility pass (Step 12).

## Compliance (brief section 7)

- [ ] No orders before the FSSAI licence is issued. Licence number shown in the footer and on product pages.
- [ ] Seller details, grievance officer, return and refund policy, price breakup and country of origin visible.
- [ ] Shelf life vs the "30% or 45 days" delivery rule confirmed with the owners' FSSAI consultant.
- [ ] The printed label shows **93** kcal per serve; the nutrition sheet says **9.3**. Flag to the owners.
