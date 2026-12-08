# Paddle live IDs and go-live status

Created through the `paddle-live` MCP after write access was granted.

## Catalog

| Plan | Product | Monthly | Yearly |
| --- | --- | --- | --- |
| Solo | `pro_01m9b1z1v6q0watgchm3yra8ar` | `pri_01m9b1zh5qdtey6jt2rkrej5j9` | `pri_01m9b1zhbv6x5qsnvjw3tpt1p2` |
| Studio | `pro_01m9b1zjdrwa07fsnaht5ywna3` | `pri_01m9b1zjkc4ztfthz8zj6ygxgj` | `pri_01m9b1zjs31hwj9865dbzw2xya` |
| Agency | `pro_01m9b1zk119eq4a8xb71ytp2ed` | `pri_01m9b1zk6n6ng6qe5swj45f0j2` | `pri_01m9b1zkcjn1apvmw55w4dhtgq` |
| Network | `pro_01m9b1zkmb9ecc014nwnh6mfa3` | `pri_01m9b1zkskcyrhjv2ymy5nrw1s` | `pri_01m9b1zkzemzdbnnv9heehbq1q` |

**Solo one-time prepaid:** `pri_01m9b1zht1fz07s3ce17v61sce` (€24, no renewal)

**Discount:** `TWINOTEST1` - 95.84% off, one-off, restricted to the Solo
one-time price, usage limit 5, active. At checkout this makes the one-time Solo
charge **€1.00** (verified in sandbox).

## Paddle objects

- Live client token: written to `.env.live`.
- Live webhook destination: `https://twino.eiden-group.com/api/paddle/webhook`
  (`ntfset_01m9b200heptp76s28bfxnswqz`), secret written to `.env.live`.
- Live default payment link: **not set** - requires an approved domain.
- Live API key: **still required** in `.env.live` for the customer portal
  (`customer_portal_session.write`; read/write subscription permissions help too).

## Remaining blockers to a real €1 payment

1. **Supabase migration** - run
   `supabase/migrations/20261208010000_paddle_prepaid.sql` so the one-time
   `transaction.completed` webhook can grant Solo for 30 days.
2. **Website approval** - submit `twino.eiden-group.com` under
   **Paddle > My account > Settings > Website approval**. It is not in the
   checkout-domains list yet.
3. **Onboarding verification** - live status is still `pending`; complete KYC/KYB
   in the Paddle dashboard.
4. **Deploy** - the code (legal pages, checkout, webhook) must run on the
   approved domain. Live checkout will not run on localhost or Tailscale.
5. **Live API key** - add it to `.env.live` yourself and to the deployment env.
6. **Set default payment link** - after approval, set it to
   `https://twino.eiden-group.com` (I can do this through `paddle-live`).
7. **€1 test** - then pay once with the real card. The card is charged €1.00 and
   the workspace gets Solo for 30 days, with no subscription and no renewal.