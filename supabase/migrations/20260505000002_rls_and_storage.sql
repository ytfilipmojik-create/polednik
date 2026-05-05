-- supabase/migrations/20260505000002_rls_and_storage.sql

-- ============================================================
-- Row Level Security — single-tenant: jen přihlášení mají přístup.
-- (Při přechodu na multi-tenant: úplně přepíšeme tyto policies.)
-- ============================================================
alter table public.settings  enable row level security;
alter table public.customers enable row level security;
alter table public.imports   enable row level security;
alter table public.invoices  enable row level security;

create policy "auth users full access settings"
  on public.settings for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "auth users full access customers"
  on public.customers for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "auth users full access imports"
  on public.imports for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "auth users full access invoices"
  on public.invoices for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- ============================================================
-- Storage buckets
-- ============================================================
insert into storage.buckets (id, name, public)
values
  ('inputs',   'inputs',   false),
  ('invoices', 'invoices', false),
  ('branding', 'branding', true)
on conflict (id) do nothing;

-- Storage policies — privátní buckety dostupné jen přihlášeným
create policy "auth users read inputs"
  on storage.objects for select
  using (bucket_id = 'inputs' and auth.uid() is not null);

create policy "auth users write inputs"
  on storage.objects for insert
  with check (bucket_id = 'inputs' and auth.uid() is not null);

create policy "auth users read invoices"
  on storage.objects for select
  using (bucket_id = 'invoices' and auth.uid() is not null);

create policy "auth users write invoices"
  on storage.objects for insert
  with check (bucket_id = 'invoices' and auth.uid() is not null);

create policy "anyone read branding"
  on storage.objects for select
  using (bucket_id = 'branding');

create policy "auth users write branding"
  on storage.objects for insert
  with check (bucket_id = 'branding' and auth.uid() is not null);
