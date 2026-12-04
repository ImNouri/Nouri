cd ~/Documents/nouri
cat > README.md <<'EOF'
# openstatus-lite

An open-source, multi-tenant status page service. Add your services, get a
public page that shows whether they are up.

**Live:** https://nouri-lake.vercel.app

![Dashboard](docs/dashboard.png)
![Public page](docs/public-page.png)

## What it does

- Sign up, create a status page
- Add services (any HTTP URL) to a page
- Check a service manually, or run all checks on a schedule
- Share one public link: `/p?slug=your-page`

## Architecture

    Browser ──► Next.js (App Router, Vercel)
                  │
                  ├── /dashboard   authenticated, per-user
                  ├── /p?slug=…    public, no login
                  ├── /api/check   checks one URL on demand
                  └── /api/cron    checks every service on a schedule
                  │
                  └──► Supabase Postgres (RLS enforced)

- Postgres tables: `pages`, `services`, `checks`
- Row Level Security is enabled on all three
- Vercel Cron calls `/api/cron` daily (Hobby tier limit)

## Security model

Ownership is enforced **by the database**, not only by application code.

- `pages` has an `owner_id` and policies comparing it to `auth.uid()`
- `services` has no owner column; ownership is inherited from its parent page
- `checks` inherits ownership through `services` → `pages`

That means a signed-in user cannot read or write another user's data even if a
bug lets them craft a request manually.

Two Supabase keys are used for different trust levels:

| Key | Where | Purpose |
| --- | --- | --- |
| `anon` | Browser | Row-level-secured client access |
| `service_role` | Server only (`/api/cron`) | Trusted scheduled job that bypasses RLS |

The `service_role` key is **never** shipped to the browser. `/api/cron` also
requires a `Bearer CRON_SECRET` header so the public cannot trigger it.

## Known limitations

Honest scope, deliberately:

- Checks are shallow: an HTTP 2xx means "up". No content validation, no
  browser rendering, no multi-region probes.
- The Hobby deployment runs cron once per day. A production setup would use a
  shorter interval or an external scheduler calling `/api/cron`.
- No incident history, uptime percentages, or subscriber notifications yet.
- Public pages read a bounded window of recent checks (500 rows) rather than a
  rolled-up summary.

## Run locally

```bash
npm install
npm run dev