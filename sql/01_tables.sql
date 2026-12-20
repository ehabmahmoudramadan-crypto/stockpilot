-- StockPilot 01: tables. Run first in the Supabase SQL editor.
-- Every business table carries org_id and row level security keys on it.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.sp_organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text default 'Retail',
  currency text not null default 'EGP',
  timezone text not null default 'Africa/Cairo',
  plan text not null default 'Growth',
  low_stock_buffer int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.sp_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'staff' check (role in ('owner','admin','manager','staff','viewer')),
  colour text default '#2563EB',
  status text not null default 'active' check (status in ('active','invited','suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.sp_locations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  name text not null,
  code text,
  address text,
  kind text not null default 'store' check (kind in ('store','warehouse','van','other')),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.sp_suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  phone text,
  lead_time_days int not null default 7,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.sp_categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sp_products (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  name text not null,
  sku text not null,
  barcode text,
  category_id uuid references public.sp_categories(id) on delete set null,
  supplier_id uuid references public.sp_suppliers(id) on delete set null,
  unit text not null default 'pcs',
  cost numeric(12,2) not null default 0,
  price numeric(12,2) not null default 0,
  reorder_point int not null default 0,
  reorder_qty int not null default 0,
  description text,
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  unique (org_id, sku)
);

create table if not exists public.sp_variants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  product_id uuid not null references public.sp_products(id) on delete cascade,
  name text not null default 'Default',
  sku text not null,
  barcode text,
  cost numeric(12,2),
  price numeric(12,2),
  reorder_point int,
  attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (org_id, sku)
);

create table if not exists public.sp_stock (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  variant_id uuid not null references public.sp_variants(id) on delete cascade,
  location_id uuid not null references public.sp_locations(id) on delete cascade,
  quantity int not null default 0,
  updated_at timestamptz not null default now(),
  unique (variant_id, location_id)
);

create table if not exists public.sp_movements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  variant_id uuid not null references public.sp_variants(id) on delete cascade,
  location_id uuid not null references public.sp_locations(id) on delete cascade,
  kind text not null check (kind in ('in','out','adjust','transfer')),
  quantity int not null,
  reason text not null default 'other',
  reference text,
  note text,
  unit_cost numeric(12,2),
  balance_after int,
  actor_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.sp_purchase_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  supplier_id uuid references public.sp_suppliers(id) on delete set null,
  number text not null,
  status text not null default 'draft' check (status in ('draft','sent','partial','received','cancelled')),
  expected_at date,
  notes text,
  total numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  received_at timestamptz
);

create table if not exists public.sp_po_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  po_id uuid not null references public.sp_purchase_orders(id) on delete cascade,
  variant_id uuid not null references public.sp_variants(id) on delete cascade,
  quantity int not null default 0,
  received_qty int not null default 0,
  unit_cost numeric(12,2) not null default 0
);

create table if not exists public.sp_stocktakes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  location_id uuid not null references public.sp_locations(id) on delete cascade,
  status text not null default 'open' check (status in ('open','completed','cancelled')),
  note text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.sp_stocktake_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  stocktake_id uuid not null references public.sp_stocktakes(id) on delete cascade,
  variant_id uuid not null references public.sp_variants(id) on delete cascade,
  expected int not null default 0,
  counted int,
  unique (stocktake_id, variant_id)
);

create table if not exists public.sp_audit (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.sp_organisations(id) on delete cascade,
  actor_id uuid,
  action text not null,
  target text,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists sp_products_org_idx on public.sp_products(org_id);
create index if not exists sp_variants_org_idx on public.sp_variants(org_id);
create index if not exists sp_movements_org_time_idx on public.sp_movements(org_id, created_at desc);
create index if not exists sp_stock_org_idx on public.sp_stock(org_id);
create index if not exists sp_products_sku_idx on public.sp_products(org_id, sku);
