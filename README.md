# StockPilot

Inventory and stock for small businesses: products and variants, stock levels per location, stock in and out with a reason, low-stock alerts, suppliers and purchase orders, barcode and SKU search, stocktake corrections, and reports on movement and value.

**Live app:** https://ehabmahmoudramadan-crypto.github.io/stockpilot/
**Pricing:** https://ehabmahmoudramadan-crypto.github.io/stockpilot/pricing/
**Pilot page:** https://ehabmahmoudramadan-crypto.github.io/stockpilot/pilot/

It runs on a real backend: Supabase Postgres with Auth and row-level security. There is no mock data path in the app; every list, form and chart reads and writes real rows.

## Demo accounts

| Purpose | Email | Password |
| --- | --- | --- |
| Owner (demo workspace) | `demo@stockpilot.app` | `StockPilot2026!` |
| Manager | `manager@stockpilot.app` | `StockPilot2026!` |
| Staff (can post movements, cannot edit the catalogue) | `staff@stockpilot.app` | `StockPilot2026!` |
| Viewer (read only) | `viewer@stockpilot.app` | `StockPilot2026!` |
| Second tenant, used to prove isolation | `rival-stock@example.com` | `RivalPass2026!` |

The demo workspace is Northwind Coffee: 28 products, 34 variants, 3 locations (main store, warehouse, van), 5 suppliers, 306 ledger movements over six weeks, 3 purchase orders and one completed stocktake.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router, static export) |
| Language | TypeScript |
| Styling | Tailwind CSS 3.4, design tokens in `:root` |
| Components | shadcn-style Radix primitives in `components/ui` |
| Motion | Framer Motion 11 |
| Charts | Recharts 2.13 |
| Backend | Supabase (Postgres, Auth, RLS), `@supabase/supabase-js` |
| Hosting | GitHub Pages, built by the workflow in `.github/workflows/deploy.yml` |

## Pages

`/login` sign in, create a workspace or open the demo · `/` dashboard · `/products` catalogue with search, filters and CSV export · `/products/detail` variant detail, stock per location, movement history, edit · `/movements` the ledger with filters and CSV export · `/alerts` low stock with reorder suggestions and one-click purchase orders · `/purchase-orders` drafts, sent, receiving · `/suppliers` · `/stocktake` counts that post their own corrections · `/locations` · `/reports` movement, value, reorder and dead stock · `/team` roles and audit log · `/settings` · `/pricing` · `/pilot`

## Database

SQL lives in `sql/`, run in order in the Supabase SQL editor on a fresh project:

- `01_tables.sql` — the thirteen `sp_` tables and their indexes
- `02_functions.sql` — `sp_current_org()`, `sp_current_role()`, the signup trigger, and the only paths that touch stock: `sp_record_movement`, `sp_transfer_stock`, `sp_receive_purchase_order`, `sp_complete_stocktake`
- `03_rls.sql` — row level security on every table, keyed on `org_id`, plus the explicit grants
- `04_seed.sql` — the Northwind Coffee demo workspace and its four accounts
- `05_tenant_b.sql` — a second tenant used to prove isolation

### Why the ledger is the only writer

`sp_stock.quantity` is never edited directly by the app. Every change goes through `sp_record_movement`, which writes the ledger row, updates the balance in the same transaction and refuses to push a balance below zero. That is why a movement always carries the balance it left behind, and why the history can explain any number on screen.

### Roles

`owner`, `admin`, `manager`, `staff`, `viewer`. Policies are in the database, not just the UI: managers write the catalogue and purchase orders, staff may post movements and counts, viewers read, and only owners and admins may change a member's role.

### Tenant isolation

Every business table carries `org_id`. Each policy requires `org_id = sp_current_org()`, which resolves from the signed-in profile, so a hand-crafted API call with another tenant's session returns nothing. Verified by signing in as the second tenant and querying the first tenant's data.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in the two public Supabase values
npm run dev
```

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The **publishable / anon** key. Safe in the browser: RLS is what protects the data. |
| `NEXT_PUBLIC_BASE_PATH` | Sub-path the site is served from. Use `/stockpilot` for GitHub Pages, leave empty for a root domain. |
| `NEXT_PUBLIC_DEMO_EMAIL` / `NEXT_PUBLIC_DEMO_PASSWORD` | Optional, used by the demo badge |

Never put the Supabase service role key in this app or in any file that ships to the browser: it bypasses RLS.

## Build and deploy

```bash
NEXT_PUBLIC_BASE_PATH=/stockpilot npx next build
tar -czf site.tar.gz -C out .
```

Commit `site.tar.gz` next to the source. The Pages workflow unpacks it into `_site` and publishes it. Verify a deploy by the deployed asset, not the green tick: compare a chunk hash in the live HTML with the one in `out/`.
