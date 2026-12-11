# Twino on the VPS (1 vCPU / 4 GB)

Production deployment for `twino.digital` on the existing EIDEN VPS.
Supabase stays managed and external; the VPS runs only the Twino web container
and reuses the existing Nginx/Postgres stack where needed.

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|HTTPS 443| N[eiden-nginx container]
  N -->|127.0.0.1:3100| T[twino-app container]
  T -->|HTTPS| S[(Supabase: Auth, Postgres, Storage)]
  T -->|HTTPS| P[Paddle Billing]
  T -->|HTTPS| C[Composio]
  H[Host Nginx :80] -->|ACME + redirect| U
  GH[GitHub Actions] -->|image| R[(GHCR)]
  R -->|pull| T
```

- **Host Nginx (:80)** handles ACME challenges and redirects to HTTPS.
- **eiden-nginx container (:443)** terminates TLS and proxies
  `twino.digital` to `127.0.0.1:3100`. It is host-networked and already
  serves the other eiden-group sites; the Twino config is an additive file.
- **twino-app** is one Node 22 container, non-root, **read-only root filesystem**,
  init-process reaping, capped at 768 MB / 0.75 CPU.
- **No local Postgres/Redis for Twino** - Supabase provides database, auth and
  storage. Adding local copies would waste RAM and duplicate the source of truth.
- **Publishing cron** hits `http://127.0.0.1:3100/api/cron/publish` with
  `CRON_SECRET`, replacing the former Vercel cron.

## Resource plan (measured)

| Component                     | Limit / usage                                           |
| ----------------------------- | ------------------------------------------------------- |
| Twino container               | 768 MB limit, 256 MB reservation, 0.75 CPU; ~80 MB idle |
| Nginx (existing)              | shared, already running                                 |
| Postgres/Redis (existing BMS) | untouched                                               |
| Swap                          | 2 GB existing                                           |
| Build cache                   | prune after deploys; keep < 3 GB                        |
| Disk headroom                 | 26 GB free before build, monitor > 20% free             |

One app container + existing Nginx is the whole Twino footprint. No Prometheus,
Grafana, Loki or ELK on this VPS.

## Measured results (2026-12-09, VPS)

- Idle container: **~49 MB RAM**, **0% CPU**.
- `/api/health`: **2.3-2.7 ms** locally.
- `/pricing` SSR through the container: **115-178 ms** with a warm Node process.
- Disk after image build: **23 GB used / 48 GB**, ~25 GB free.
- Old image/build-cache cleanup is automatic: every deploy prunes old Twino
  images (keeping current + rollback target) and cache older than 7 days; a
  weekly cron at Sunday 04:30 runs the same cleanup.
- Host RAM after deploy: ~1.1 GB used, ~2.8 GB available (plus 2 GB swap).
- Publishing cron: `{"reaped":0,"processed":0,"results":[]}`; health cron OK.

These are single-request measurements, not a load test. Add real load testing
(k6/autocannon) before promising a concurrency number.

## Current state (2026-12-11)

- CI/CD is green: `.github/workflows/deploy-vps.yml` builds, tests, exports the
  image, copies it to the VPS and deploys it with health check + rollback.
- Container `twino-app` is healthy on `127.0.0.1:3100`; `/api/health`,
  `/`, `/pricing` and `/terms` return 200 through it.
- The app, canonical URLs, sitemap/robots/llms, legal pages and email templates
  now use **`twino.digital`**.
- VPS runtime `APP_BASE_URL` is `https://twino.digital`.
- Live Paddle IDs/client token are baked into the image; Paddle secrets and
  Supabase server keys are in `/home/deploy/twino/.env.production`.
- Host Nginx port-80 ACME/redirect block is installed for `twino.digital`.
- **DNS currently resolves `twino.digital` to `2.57.91.91`, not the VPS.**
  Change the A record to `76.13.58.6` before issuing the certificate.
- 443 site is intentionally not installed until the certificate exists.
- The GHCR package is private, so the workflow deploys the exported image
  artifact rather than pulling from GHCR. `GHCR_TOKEN` is not required.

## Cutover (external steps)

1. At Hostinger DNS, change `twino.digital` to:
   `A 76.13.58.6` (TTL low, e.g. 300).
2. Confirm: `dig +short twino.digital A` returns `76.13.58.6`.
3. In Paddle live, submit `twino.digital` under **My account > Settings >
   Website approval**. Paddle currently has only `twino.eiden-group.com`
   approved. Do not change the default payment link until `twino.digital` is
   approved.
4. In Supabase **Authentication > URL Configuration**, add
   `https://twino.digital` and `https://twino.digital/**` as redirect URLs,
   and make it the Site URL. Otherwise auth emails still return to the old
   domain.
5. On the VPS as root:
   ```sh
   /home/deploy/twino/scripts/cutover.sh
   ```
   It verifies DNS, installs the port-80 block, issues the Let's Encrypt cert,
   installs the 443 site into `eiden-nginx`, reloads it and checks
   `https://twino.digital/api/health`.
6. After Paddle approves the domain, update the live default payment link to
   `https://twino.digital` and switch the Paddle webhook destination to
   `https://twino.digital/api/paddle/webhook`.
7. Keep the old deployment until HTTPS and a test checkout are verified.

## Deploy / rollback

CI: `.github/workflows/deploy-vps.yml` runs typecheck, lint, tests, builds an
amd64 image, pushes `ghcr.io/eiden-group/social-suite-pro:<sha>`, then runs
`/home/deploy/twino/deploy.sh <image>` over SSH.

Manual deploy:

```sh
cd /home/deploy/twino
./deploy.sh ghcr.io/eiden-group/social-suite-pro:<sha>
```

`deploy.sh` records the previous image in `.previous-image`, waits for Docker
health, and automatically rolls back if the new container is unhealthy.

Rollback by hand:

```sh
cd /home/deploy/twino
TWINO_IMAGE=<previous-image> docker compose -f docker-compose.production.yml up -d
```

Required GitHub repository settings:

- Secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`,
  `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_PADDLE_CLIENT_TOKEN`, optional
  `GHCR_TOKEN` (only if the GHCR package is private).
- Variables: `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL`, all
  `VITE_PADDLE_PRICE_*`, `VITE_PADDLE_ONETIME_SOLO`, `VITE_PADDLE_SOLO_DISCOUNT`.

The current image can also be rebuilt on the VPS:

```sh
cd /home/deploy/twino
TWINO_LOCAL_IMAGE=twino:local docker compose -f docker-compose.build.yml --env-file build.env build
TWINO_IMAGE=twino:local docker compose -f docker-compose.production.yml up -d
```

## Backups

Twino's database is Supabase, so there is no local Postgres volume to back up.
`scripts/backup-supabase.sh` uses `pg_dump` through a throwaway container when
`SUPABASE_DB_URL` is set in `.env.production`; it keeps 14 daily files and
refuses to silently accept an empty dump. `scripts/restore-supabase.sh` is
interactive and destructive.

Cron entries (`scripts/install-cron.sh`):

- 02:15 daily database dump
- every 5 minutes `/api/health`
- 03:00 daily publishing runner

Copy backups off the VPS (Cloudflare R2/S3 or another host). A same-VPS backup
does not survive disk loss.

## Security checklist

Implemented:

- UFW active; 22/80/443 allowed (3389 and 8081 already existed).
- fail2ban active.
- Docker containers run as non-root with `no-new-privileges`, dropped
  capabilities, memory/CPU/PID limits, JSON log rotation.
- Postgres/Redis not exposed by Twino (Supabase external).
- Secrets only in `/home/deploy/twino/.env.production` (mode 600), never Git.
- SSH key for GitHub Actions added; password login is still enabled for the
  existing deploy user (see gaps).
- Nginx security headers + report-only CSP; HSTS.
- Rate limits on `/api/` and `/api/auth/`; cron path is localhost-only.
- CI runs `bun audit --prod` (report only) and a gitleaks secret scan on every
  push.
- Docker image/build-cache cleanup on every deploy plus a weekly cron, so
  repeated deploys cannot fill the disk.

Gaps / risks to review:

- **SSH password login is still enabled** (`PasswordAuthentication yes`), while
  public-key auth is enabled and 4 keys are installed. Once the owner's key is
  confirmed working, set `PasswordAuthentication no`.
- `unattended-upgrades` is enabled and active (good).
- fail2ban is active but only has the `sshd` jail.
- UFW exposes **3389/Anywhere**; the BMS containers publish **3001** and **3002**
  on `0.0.0.0`; `8081` is public for eiden-reach. Twino uses none of these.
  Review before removing, as BMS/Windows access may need them.
- These were deliberately not changed to avoid locking out the owner or breaking
  BMS/eiden-reach.
- `PADDLE_API_KEY` is missing in the local `.env.live` used to build the VPS
  runtime env. Checkout/webhooks work without it; the customer portal does not.
  Add the live key to `.env.production` on the VPS.
- `SUPABASE_DB_URL` is missing, so DB backups currently skip.
- CSP is report-only until the browser console is checked on production.
- eiden-nginx is owned by the BMS stack. Twino's 443 site is additive, but if
  the BMS stack is removed/recreated, eiden-nginx (and Twino TLS) must be kept.
- The existing BMS stack still owns Postgres/Redis; do not delete its volumes.
- No Cloudflare zone exists for `eiden-group.com` (nameservers are Hostinger),
  so Cloudflare MCP cannot manage this domain yet. Cloudflare WAF/proxy would
  require moving nameservers or adding a proxied zone.

## Future scaling

- Move Twino to its own Nginx (or keep host Nginx on 443) when BMS is retired.
- Increase container memory/CPU first; a 2 vCPU / 8 GB VPS is the next step.
- Move Supabase to a paid tier or a dedicated Postgres before adding workers.
- Add a dedicated worker container for publishing if cron duration grows.
- Add Cloudflare in front for WAF/rate limiting once DNS is on Cloudflare.
- Only then consider multiple app instances/load balancer; currently one
  container is correct for the workload.
