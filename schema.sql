-- Duka POS Pro · Supabase/PostgreSQL setup
-- Run once in the Supabase SQL editor. The app uses only the public anon key in browsers.
-- Authenticated users in this single-store setup can read/write the store rows. Anonymous users have no policies.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null default 'Nyingine',
  unit text not null default 'kipande',
  price numeric(14,2) not null default 0 check (price >= 0),
  cost_price numeric(14,2) not null default 0 check (cost_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 0 check (min_stock >= 0),
  expiry_date date,
  barcode text unique,
  icon text not null default '📦',
  tone text not null default 'mint',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id text primary key,
  name text not null,
  phone text not null default '',
  balance numeric(14,2) not null default 0 check (balance >= 0),
  total_spent numeric(14,2) not null default 0 check (total_spent >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  code text not null unique,
  sold_at timestamptz not null default now(),
  customer_id text references public.customers(id) on delete set null,
  customer_name text not null default 'Mteja wa dukani',
  total numeric(14,2) not null check (total >= 0),
  paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0),
  payment_type text not null check (payment_type in ('cash', 'credit')),
  status text not null check (status in ('paid', 'partial', 'credit')),
  created_at timestamptz not null default now()
);

create table if not exists public.transaction_items (
  id text primary key,
  transaction_id text not null references public.transactions(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  list_price numeric(14,2) not null check (list_price >= 0),
  cost_at_sale numeric(14,2) not null default 0 check (cost_at_sale >= 0),
  negotiated boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id text primary key,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  movement_type text not null check (movement_type in ('sale', 'restock', 'adjustment')),
  quantity_change integer not null,
  occurred_at timestamptz not null default now(),
  note text not null default ''
);

create table if not exists public.debt_payments (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  paid_at timestamptz not null default now(),
  method text not null check (method in ('cash', 'mobile money')),
  note text
);

create table if not exists public.cashier_permissions (
  id text primary key default 'store',
  "stockEditing" boolean not null default true,
  "viewWholesaleCost" boolean not null default true,
  "viewProfit" boolean not null default true,
  "deleteTransactions" boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists transactions_sold_at_idx on public.transactions (sold_at desc);
create index if not exists transactions_customer_idx on public.transactions (customer_id);
create index if not exists transaction_items_transaction_idx on public.transaction_items (transaction_id);
create index if not exists transaction_items_product_idx on public.transaction_items (product_id);
create index if not exists stock_movements_occurred_at_idx on public.stock_movements (occurred_at desc);
create index if not exists stock_movements_product_idx on public.stock_movements (product_id);
create index if not exists debt_payments_customer_idx on public.debt_payments (customer_id, paid_at desc);

alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.debt_payments enable row level security;
alter table public.cashier_permissions enable row level security;

-- USING (true) means all rows in this shop are visible to an authenticated, authorized shop user.
-- These policies do not apply to anon; add tenant/user scoping before using one Supabase project for multiple shops.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['products','customers','transactions','transaction_items','stock_movements','debt_payments','cashier_permissions'] loop
    execute format('drop policy if exists %I on public.%I', table_name || '_authenticated_all', table_name);
    execute format('create policy %I on public.%I for all to authenticated using (true) with check (true)', table_name || '_authenticated_all', table_name);
  end loop;
end $$;

grant select, insert, update, delete on public.products, public.customers, public.transactions,
  public.transaction_items, public.stock_movements, public.debt_payments, public.cashier_permissions to authenticated;

-- No RLS policy or grant is created for anon. Configure Supabase Auth before syncing shared data.
