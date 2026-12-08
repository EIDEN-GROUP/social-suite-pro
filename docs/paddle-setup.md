# Paddle Billing setup - Twino

Everything in this document is local-only. Nothing is committed or pushed, and
the existing Vercel deployment is untouched.

## 1. What was found

- The live app at `http://twino.eiden-group.com/` is a TanStack Start app
  (Vite + Nitro, React 19, Supabase Auth/Postgres), with manual MAD invoicing:
  `plans`, `invoices`, `payments`, `plan_requests` and EIDEN's platform admin
  record payments by hand. There was no payment provider and no billing webhook.
- **Paddle does not support MAD.** Its 33 payment currencies exclude MAD.
  Morocco (`MAR`) is an allowed sales country, but its `transaction_currency`
  is **USD**. The app already stores EUR prices (`price_eur`: 24 / 79 / 169 /
  299), so those are now the Paddle catalog prices; MAD is shown as an estimate.
- The deployed site had **no `/terms`, `/privacy`, `/refund`, `/robots.txt` or
  `/sitemap.xml`** (all 404). They now exist locally (EN + FR, using EIDEN
  GROUP's public legal details) but still need to be deployed before Paddle
  live website approval can pass.
- The 13 Paddle skills are installed in `.agents/skills/` and pinned in
  `skills-lock.json`. They are Next.js-oriented; all server code here uses
  TanStack Start's `createServerFn` / file routes and the project's `.server.ts`
  convention.

## 2. What is implemented in this repo

| Piece                              | File                                                              |
| ---------------------------------- | ----------------------------------------------------------------- |
| Server-only Paddle SDK client      | `src/lib/paddle/paddle.server.ts`                                 |
| Plan → price ID map (public)       | `src/lib/paddle/catalog.ts`                                       |
| Overlay checkout helper            | `src/lib/paddle/checkout.ts`                                      |
| Signed-in customer portal action   | `src/lib/paddle/billing.functions.ts`                             |
| Verified webhook route             | `src/routes/api/paddle/webhook.ts`                                |
| Event dedupe + subscription mirror | `src/lib/paddle/process-webhook.server.ts`                        |
| DB schema + guarded upsert RPC     | `supabase/migrations/20261208000000_paddle_billing.sql`           |
| Catalog/token/webhook setup script | `scripts/setup-paddle.ts` (`npm run paddle:setup`)                |
| In-app checkout + portal buttons   | `src/routes/_authenticated/admin.billing.tsx`                     |
| EUR-first pricing display          | `src/components/twino/pricing.tsx`, `pricing-page.tsx`, `faq.tsx` |
| Public legal pages (EN + FR)       | `src/components/twino/legal.tsx`, legal route files               |
| robots.txt + sitemap.xml           | `public/robots.txt`, `public/sitemap.xml`                         |
| Prepaid one-time grant             | `20261208010000_paddle_prepaid.sql`, `process-webhook.server.ts`  |
| Env template                       | `.env.example`, local `.env` / `.env.live` (gitignored)           |

Paddle fast paths (payment methods, plan changes, cancel) are available through
the hosted **customer portal** button - no custom cancel/update actions were
added yet. Manual MAD invoicing is still available as "Ask for an invoice".

## 3. Prepare the local environment

### 3.1 Dependencies and env

Dependencies are installed with npm (Bun isn't installed here):

```sh
npm install --legacy-peer-deps   # already done
```

Fill the ignored `.env` with your own Supabase values and, from the
**[sandbox dashboard](https://sandbox-vendors.paddle.com/)**:

- `PADDLE_API_KEY` - API key with at minimum `product.write`, `price.write`,
  `client_token.write`, `notification_setting.write`, `customer_portal_session.write`,
  `subscription.read/write`. **Sandbox keys start with `pdl_sdbx_`.**
- `VITE_PADDLE_CLIENT_TOKEN` - can be left blank; the setup script creates one.
- `PADDLE_WEBHOOK_SECRET` - can be left blank; the setup script creates the
  destination and prints it.

Never paste keys into chat or commit `.env`.

### 3.2 Apply the Supabase migration

Copy the contents of `supabase/migrations/20261208000000_paddle_billing.sql`
into the Supabase SQL editor and run it. (The existing
`scripts/apply-migration.ts` needs Bun, which isn't installed.) It adds four
Paddle columns to `organizations`, two mirror tables, and the
`paddle_upsert_subscription` RPC. It is idempotent.

### 3.3 Tailscale Funnel

The funnel currently proxies a different Next.js app on port 3000. You chose to
repoint it to Twino. With the local dev server running on 5173:

```sh
/Applications/Tailscale.app/Contents/MacOS/tailscale funnel --bg --yes 5173
/Applications/Tailscale.app/Contents/MacOS/tailscale funnel status
```

Expected destination: `https://macbook-pro-m5-max.tail17d4b9.ts.net` →
`127.0.0.1:5173`. The second hostname
`https://marouanes-macbook-pro.tail17d4b9.ts.net` still points to the old
port-3000 app. `vite.config.ts` now allowlists both funnel hostnames (Vite 7
otherwise returns 403 "host not allowed"). Sandbox checkout works on any
domain; live needs an approved domain, so do **not** point the live catalog at
the Tailscale URL.

### 3.4 Paddle MCP servers and skills

The project config `.opencode/opencode.json` registers both Paddle MCP servers.
Sandbox runs through `scripts/paddle-mcp-sandbox.sh`, which reads the key from
the gitignored `.env`, so there is no key in config or chat. Live uses OAuth:
in OpenCode run `/mcps`, select `paddle-live`, and sign in. Then run `/reload`
so the project's Paddle skills and the MCP servers become available in this
session. Verify with `opencode mcp list`.

## 4. Create the sandbox catalog

1. Create a sandbox account at <https://sandbox-login.paddle.com/signup> if you
   haven't. Sandbox and live are completely separate: keys, tokens, price IDs,
   domains and webhook secrets.
2. In **Paddle > Checkout > Checkout configuration**, set a default payment
   link (sandbox accepts any HTTPS URL; use the Tailscale URL or localhost).
3. Run:

   ```sh
   npm run paddle:setup
   ```

   It creates the four products (Solo, Studio, Agency, Network), monthly and
   yearly EUR prices, a client token, and a webhook destination at
   `https://macbook-pro-m5-max.tail17d4b9.ts.net/api/paddle/webhook`.
   The script is re-runnable: it matches products by name and prices by cycle,
   reuses an existing client token/destination, and writes new values directly
   to the gitignored `.env` (it never prints secrets). Restart the dev server
   so `VITE_*` values are re-inlined.

4. Check the result in the sandbox dashboard, or with MCP:

   ```
   Using paddle-sandbox, list products with their prices and confirm the four Twino catalogs.
   ```

## 5. Test the full loop (sandbox only)

1. Sign in to the local app, open **Admin > Plan and billing**, choose a plan
   and click **Pay by card**. Use test card `4242 4242 4242 4242`, any future
   expiry, CVC `100`, email you own, country Morocco (or any supported one).
2. Confirm the browser lands on `/admin/billing?checkout=success`.
3. Check Paddle sandbox Events: `subscription.created` / `subscription.activated`
   should be delivered to the Tailscale webhook with a 200 response. Use
   **Paddle > Events > Simulations** for a `subscription_creation` run if
   needed. Signatures are verified in
   `src/lib/paddle/verify-webhook.server.ts`; the default timestamp tolerance is
   300s (override with `PADDLE_WEBHOOK_TOLERANCE_SECONDS`) because simulator
   deliveries can be delayed. Replays are blocked by the `event_id` ledger.
4. Check the database:

   ```sql
   select event_id, event_type, processed_at from paddle_webhook_events order by processed_at desc limit 10;
   select subscription_id, organization_id, plan_code, status, current_period_end from paddle_subscriptions;
   select id, plan_code, status, paddle_customer_id from organizations where paddle_subscription_id is not null;
   ```

   The workspace should move to the paid plan, and billing should show
   **Manage subscription (Paddle)**.

5. Negative checks: tamper with the webhook secret and replay an event - the
   route must return non-2xx so Paddle retries; with no signature it must
   return 400. Check rejection cards (`4000 0000 0000 0002`).
6. Open **Manage subscription** to change payment method or cancel; the
   resulting `subscription.updated` / `subscription.canceled` events must flip
   the mirrored status.

## 5a. Current live account state (audited through `paddle-live`)

- Onboarding verification: **pending**.
- Approved checkout domains: **none** (submit `twino.eiden-group.com` under
  **Paddle > My account > Settings > Website approval**; this is dashboard-only).
- Live catalog: **empty**.
- Live client token: **none**.
- Live webhook destination: **none**.
- Live checkout default URL: **null**.
- `paddle-live` MCP is connected **read-only**; creating products/prices/discounts
  needs write permission at <https://vendors.paddle.com/mcps> (or a live API key
  in `.env.live`).

## 5b. Prepaid one-time Solo (single-use card test)

The app supports an env-gated prepaid path for exactly this case:

- `PADDLE_CREATE_PREPAID_TEST=1` makes `npm run paddle:setup` create a one-time
  **Solo - One month prepaid** price and a Solo-only discount code
  (`TWINOTEST1`, 95.84% off, one-off, usage limit 5).
- `VITE_PADDLE_ONETIME_SOLO=1` makes the Solo card button use the one-time
  price; the modal says “One month, prepaid”, no auto-renew.
- The Paddle checkout shows **€1.00 due today** (verified in sandbox).
- On `transaction.completed`, `paddle_grant_prepaid` grants Solo for 30 days
  with no subscription. It is idempotent on the Paddle transaction ID.
- Turn `VITE_PADDLE_ONETIME_SOLO=0` after the test to return Solo to normal
  monthly/yearly subscriptions.

Run `supabase/migrations/20261208010000_paddle_prepaid.sql` in the Supabase SQL
editor before this path can grant access.

## 6. Go live (only after sandbox passes)

**Sandbox has passed**: a real Paddle sandbox checkout with card
`4242 4242 4242 4242` charged €24, the webhook switched a test workspace to
Solo, the portal opened, and the test subscription was cancelled and deleted.

Live cannot run from the Tailscale URL. Live checkout only opens on an approved
domain, and real money requires a live card entry by you. The code is ready;
these are the external steps:

1. **Connect live access.** In OpenCode run `/mcps` → `paddle-live` → sign in
   with Paddle OAuth, or create a live API key and put it in `.env.live`
   yourself (gitignored). Live and sandbox catalogs are separate.
2. **Add the legal pages.** Public `/terms`, `/privacy` and `/refund` pages with
   your real legal details; prices on the site must match the Paddle catalog.
3. **Approve the domain.** Submit `twino.eiden-group.com` under **Paddle > My
   account > Settings > Website approval** and wait for `approved`.
4. **Complete verification.** `GET /verifications?verification_type=onboarding`
   must be `completed`, and payouts must be configured.
5. **Create the live catalog** (writes to `.env.live`, never touches sandbox):

   ```sh
   npm run paddle:setup:live
   ```

6. **Deploy this code to the approved domain** (the local Tailscale hostname is
   not a live checkout domain). Point the live default payment link at the
   approved domain.
7. **€1 Solo test.** Do not republish Solo at €1 - a price mismatch fails
   website review. Instead create a live discount code for Solo monthly, e.g.
   `TWINO1EUR` at 95.84% off for one billing period, then pay with a real card
   from an approved domain. Cancel the subscription and archive the discount
   afterwards. I can create that discount through `paddle-live` once OAuth is
   connected.
8. Allowlist Paddle's current live IPs from `https://api.paddle.com/ips` - but
   keep signature verification; IP allowlisting is not a substitute.
9. Re-run `paddle-onboarding` against `paddle-live` and the go-live checklist.

## 7. Reference links

- [Go-live checklist](https://developer.paddle.com/build/go-live-checklist)
- [Overlay checkout](https://developer.paddle.com/build/checkout/build-overlay-checkout)
- [Verify webhook signatures](https://developer.paddle.com/webhooks/about/signature-verification)
- [Provision access from webhooks](https://developer.paddle.com/build/subscriptions/provision-access-webhooks)
- [Customer portal](https://developer.paddle.com/concepts/sell/customer-portal)
- [Supported currencies](https://developer.paddle.com/concepts/sell/supported-currencies) - no MAD
- [Sandbox and test cards](https://developer.paddle.com/sdks/sandbox)
- [Paddle MCP install guide](https://developer.paddle.com/sdks/ai/paddle-mcp)
