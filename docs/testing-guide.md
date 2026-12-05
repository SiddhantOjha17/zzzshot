# Trying the site yourself

Everything below runs on your own machine. Nothing here can charge anyone or send a real message.

## One-time setup

You need Docker Desktop running and Node 24.

```bash
cd ~/codes/zzzshot
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"   # needed in every new terminal (Payload refuses older Node)
pnpm install
```

`.env` already exists. It should contain `OTP_PROVIDER=console` and `UI_PREVIEW=1` (both are in `.env.example`).

## Start it

```bash
pnpm db:up              # starts Postgres in Docker (port 5433)
pnpm db:migrate         # creates the tables
pnpm db:seed:demo       # products, packs, FAKE prices and stock, pincodes, a discount code
pnpm dev                # http://localhost:3000
```

If `pnpm dev` was already running when you seeded, **stop it and start it again**, or the shop keeps showing the old
prices (it caches product data).

`db:seed:demo` is safe to repeat. It only fills empty values, so it never overwrites something you set in admin.

## 1. Create your admin login

Open <http://localhost:3000/admin>. The first visit shows "create your first user". Use any email and a password.
That account is an admin. (This only exists in your local database.)

## 2. Walk through it as a shopper

Open <http://localhost:3000> in a **private window** so you are not signed in as admin.

1. **Home** `/`: scroll it all. Pick a pack on the cream card (1, 3 or 6) and press Add. The cart opens.
2. **Shop** `/shop`: two products, a comparison table, how subscriptions work.
3. **Product** `/products/cold-brew`:
   - Subscribe is selected by default and shows the saving. Switch to One-time and watch the price change.
   - Change the pack and the quantity. Pick an interval ("Deliver every").
   - The warning text sits right under the Add button.
   - Open and close the questions at the bottom.
4. **Coming soon** `/products/cold-brew-lite`: no Add button, a notify-me email box instead.
5. **Cart:** change quantities, remove an item, press "Switch" on a one-time line to make it a subscription.
   Reload the page: the cart is still there.
6. **Checkout:** press Checkout in the cart.

### Checkout, step by step

- **Mobile number:** enter any valid-looking Indian mobile number, for example `9876543210` (starts 6, 7, 8 or 9).
  Press Send OTP.
- **Where is the code?** In the terminal where `pnpm dev` is running. Look for a line like

  ```
  [dev otp] +919876543210 code 482913
  ```

  Type those six digits. (You can only ask for a code once every 30 seconds, and five times an hour per number.)
- **Address:** try these pincodes:

  | Pincode | What happens |
  | --- | --- |
  | `400001` | Delivered, 1 to 3 days, cash on delivery allowed |
  | `400050` | Delivered, but **no** cash on delivery, so you cannot place the order |
  | `560001` | **Not delivered**: blocked, with a box to leave your email |
  | anything else | Not on the list, so blocked |

  Name, address lines, city and state are required (try leaving them empty first).
- **Payment:** only cash on delivery works for now. The others are greyed out ("Online payment opens soon").
- **Discount code:** type `WELCOME10` in the box on the right (10% off). Try a wrong code too.
- **Place order.** You land on the "Bottoms Up!!!" page with an order number. The cart is now empty.
- **Come back:** add something again and go to checkout. You are still signed in, so it goes straight to the address and
  offers the one you saved.

Totals to expect with the demo prices (Pack of 3 is ₹549): ₹549 + ₹60 shipping + ₹40 cash on delivery fee = **₹649**.
An order of ₹999 or more gets free shipping.

## 3. Things worth trying to break

- **Sold out:** in admin, open Catalogue > Variants > a pack, set **Stock** to 0 (or tick **Paused**), save. The product page
  greys that pack out and offers a notify-me box. Anything already in a cart is removed with an explanation.
- **Tamper with the cart:** open your browser's developer tools > Application > Local Storage > `zzz.cart.v1`. Change a
  quantity to 400 or a pack id to 99999 and reload. The cart corrects itself and says why. Prices are never stored there.
- **Two tabs:** add to the cart in one tab and watch the count change in the other.
- **Last pack:** set a pack's stock to 1, put it in the cart in two private windows, and check out in both. Only one wins.
- **Orders closed:** in admin, Settings > Site settings > Orders, untick "Orders open". Checkout is blocked everywhere and
  the cart's Checkout button turns into a message. Tick it again afterwards.
- **No subscribe percentage:** Catalogue > Products > Cold Brew > Pricing and tax, clear "Subscribe and save (%)". The
  subscribe option shows "XX%" and is disabled.
- **Discount rules:** Sales > Discount codes. Add a code with an expiry date in the past, a minimum order, or "first order
  only", and see how checkout answers.
- **Announcement bar, FSSAI number, prices:** change them in admin and reload the site.

## 4. Look at what you created

In admin: **Sales > Orders** shows your order (a snapshot of names and prices as they were). **Sales > Customers**,
**Addresses**, **Marketing > Subscribers** (newsletter and notify-me sign-ups) are there too. Stock for the pack you bought
went down by one.

## 5. Component preview

<http://localhost:3000/dev/ui> shows every button, field and state side by side, including ones that are hard to reach
(sold-out pack, closed shop). It only exists because `UI_PREVIEW=1` is in your `.env`. Never set that in production.

## 6. Automated checks

```bash
pnpm lint && pnpm typecheck     # code checks
pnpm test                       # 200+ unit and database tests (uses its own zzz_test database)
pnpm e2e                        # ~150 browser tests at phone and desktop size (own zzz_e2e database, port 3100)
cd tools && uv run pytest       # image and document tools
```

None of these touch your local shop data.

## If something is off

| Problem | Fix |
| --- | --- |
| "Node version" error from Payload | `export PATH="/opt/homebrew/opt/node@24/bin:$PATH"` in that terminal |
| Can't connect to the database | Start Docker Desktop, then `pnpm db:up` |
| Shop shows `₹XXX` or old prices | Run `pnpm db:seed:demo`, then stop and restart `pnpm dev` |
| No OTP line in the terminal | Check `.env` has `OTP_PROVIDER=console`, restart `pnpm dev`, and look in the terminal running it |
| "Please wait 30 seconds" | That is the resend limit. Wait, or use a different number |
| Port 3000 busy | Stop the other dev server |
| Want a clean slate | `pnpm db:reset && pnpm db:migrate && pnpm db:seed:demo` (wipes your local data, including your admin user) |
