# The ZZZ Shot

D2C store for The ZZZ Shot, an Indian ready-to-drink cold brew coffee shot.
Product facts, design system and page specs: [`docs/brief.md`](docs/brief.md).

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · Payload CMS 3 (admin at `/admin`) · Postgres.
Python (`uv`) is used only for offline tooling in [`tools/`](tools).

## Requirements

- **Node ≥ 24.22.3** (Payload 3.94 refuses older). `.nvmrc` says `24`.
  On macOS with Homebrew: `brew install node@24` and put `/opt/homebrew/opt/node@24/bin` first on your `PATH`.
- **pnpm 11**, **Docker** (local Postgres), **uv** (Python tooling).

## First run

```bash
pnpm install
cp .env.example .env          # then set PAYLOAD_SECRET (openssl rand -hex 32)
pnpm db:up                    # Postgres 17 on localhost:5433
pnpm db:migrate               # apply committed migrations
pnpm dev                      # http://localhost:3000  ·  admin: /admin
```

The first visit to `/admin` creates the first owner account.

## Everyday commands

| Command                                    | What it does                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `pnpm dev` / `build` / `start`             | Next.js                                                                                         |
| `pnpm lint` · `typecheck` · `format:check` | Static checks (also run in CI and by git hooks)                                                 |
| `pnpm test`                                | Unit tests (Vitest)                                                                             |
| `pnpm e2e`                                 | Playwright at 390 px (mobile) and 1280 px (desktop)                                             |
| `pnpm db:up` / `db:down` / `db:reset`      | Local Postgres (`db:reset` wipes data)                                                          |
| `pnpm db:migrate:create <name>`            | **Required after any collection/field change.** Commit the generated files in `src/migrations/` |
| `pnpm db:migrate` / `db:migrate:status`    | Apply / inspect migrations                                                                      |
| `pnpm generate:types`                      | Regenerate `src/payload-types.ts`                                                               |

## The cart

The browser remembers only which packs, how each is bought and how many (`localStorage`, key `zzz.cart.v1`). Every name,
price, discount and availability check comes from the server (`src/actions/cart.ts` -> `src/lib/cart-pricing.ts`), on load
and after each change, so editing the browser cannot change a price. Removed or capped items are explained in the cart.
Browser-only storage cannot send abandoned-cart reminders: see [`docs/launch-checklist.md`](docs/launch-checklist.md).

## Admin and data

After `pnpm db:seed`, open `/admin`. Admin users are the owners and the developer (one role, full access);
shoppers are a separate `customers` collection and can never sign in to `/admin`.

| Group     | What lives there                                                                                                                                     |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue | **Products** (copy, nutrition, claims, FAQ, status available / coming soon / hidden) and **Variants** (pack sizes, price, stock count, pause switch) |
| Sales     | Orders (snapshots, never deletable), Customers, Addresses, Subscriptions, Discount codes                                                             |
| Content   | Media, Legal pages (shipping, returns, terms, privacy, grievance officer)                                                                            |
| Marketing | Subscribers (newsletter and "notify me")                                                                                                             |
| Settings  | **Site settings** (orders on/off, announcement bar, shipping, COD, subscription intervals, tax note, FSSAI), Pincodes, Users                         |

Rules that matter:

- **Orders are closed by default.** `Site settings > Orders > Orders open` stays off until the FSSAI licence is issued.
- **Prices are rupees in admin** (499 or 499.50); the app converts to integer paise. Empty means "not decided": the site shows `₹XXX` and the pack cannot be bought.
- The public API only exposes what the storefront needs: products (not hidden), variants without stock, settings, legal pages, media. Orders, customers, codes, pincodes and sign-ups are admin-only.
- Every collection or field change needs `pnpm db:migrate:create <name>` and the generated files committed.

## Database: local to production

Schema changes are always migrations (`push` is off), so production is built exactly like local.
To go live, point `DATABASE_URL` at the managed Postgres (Neon, Supabase, ...) and run `pnpm db:migrate`.
Nothing else changes. Uploaded media is stored on local disk in dev; production needs S3-compatible
storage (Cloudflare R2 or Vercel Blob), added with the media step.

## UI preview

With `UI_PREVIEW=1` (set in `.env.example`, Playwright and CI) `/dev/ui` shows every primitive and the cart
drawer with fixture data. Without the flag it is a 404, so never set it in production.

## Environment

All variables are validated at startup in [`src/lib/env-schema.ts`](src/lib/env-schema.ts).
Add new ones there and to `.env.example`. Never commit `.env`.

## Layout

```
src/app/(frontend)/   storefront (public site); (site)/ is the shell with header, footer, cart drawer
src/app/global-not-found.tsx   branded 404 for URLs that match no route
src/components/       ui/ primitives, layout/ shell, cart/ drawer + state, home/ shop/ product/ page sections
src/lib/              pure logic: cart reducer, money, site facts, env schema
src/app/(payload)/    Payload admin + REST API (generated; do not edit by hand)
src/app/api/health    liveness + database check
src/collections/      Payload collections
src/migrations/       committed database migrations
public/images/        web-ready masters (generated by tools/)
design/               approved design references (canvas HTML, not production code)
reference/            owners' documents; reference/extracted/ has them as Markdown
docs/brief.md         the build brief
tools/                uv project: image pipeline + reference extraction
_originals/           full-size masters and PDFs (git-ignored, never commit)
```

## Python tooling (`tools/`)

```bash
cd tools
uv sync
uv run zzz-images     # _originals/media -> public/images (crops AI watermark, resizes, manifest)
uv run zzz-refs       # reference/*.docx|pdf -> reference/extracted/*.md
uv run ruff check . && uv run pytest
```
