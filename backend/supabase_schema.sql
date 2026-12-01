-- =========================================================================
-- PÉPINIÈRE OASIS ZAGORA (OMAR - 0635676716)
-- Supabase Schema for Leads & Pipeline Management
-- =========================================================================

create table if not exists public.wahat_leads (
  id text primary key,
  created_at timestamptz not null default now(),
  name text not null,
  phone text,
  city text,
  service text,
  size text,
  lang text default 'ar',
  status text default 'Nouveau',
  estimate_mad numeric default 0,
  notes text default ''
);

alter table public.wahat_leads enable row level security;

-- Allow public landing page form submissions & dashboard reads/updates
-- (For stricter production auth, replace with authenticated admin policy)
create policy "Allow public insert wahat_leads"
  on public.wahat_leads for insert
  to anon with check (true);

create policy "Allow public read wahat_leads"
  on public.wahat_leads for select
  to anon using (true);

create policy "Allow public update wahat_leads"
  on public.wahat_leads for update
  to anon using (true) with check (true);
