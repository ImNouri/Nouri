# openstatus-lite

An open-source, multi-tenant status page service. Name a page, add the services
you want to watch, and share a public link that stays current.

**Live:** https://nouri-lake.vercel.app

## Screenshots

![Home](docs/home.png)
![Dashboard](docs/dashboard.png)
![Page detail](docs/page-detail.png)

## How it works

1. Sign up and name a page — that name becomes the public title
2. Add services to it, each one a URL to check
3. Run a check on demand, or let the scheduled job sweep them
4. Share `/p?slug=your-page` — no login required to view it

## Why

Most status page services are paid and closed. This one is self-hostable,
AGPL-licensed, and small enough to read in an afternoon.

## Architecture

Tables: `pages`, `services`, `checks`. Full definition in
[`docs/schema.sql`](docs/schema.sql).