-- supabase/migrations/20260505000001_initial_schema.sql

create extension if not exists "pgcrypto";

-- ============================================================
-- settings (singleton)
-- ============================================================
create table public.settings (
  id                       uuid primary key default gen_random_uuid(),
  fakturoid_account_slug   text,
  fakturoid_api_token      text,
  openai_api_key           text,
  default_invoice_text     text default 'Na základě Vaší objednávky ze dne {datum}, Vám fakturujeme za dopravu zboží, přepravné ve výši.',
  pra_email_recipients     text[] default '{}',
  ost_email_recipients     text[] default '{}',
  updated_at               timestamptz default now()
);

-- Pojistka: max 1 řádek (singleton)
create unique index settings_singleton on public.settings ((true));

-- ============================================================
-- customers (cache nad Fakturoid subjects)
-- ============================================================
create table public.customers (
  id                       uuid primary key default gen_random_uuid(),
  ico                      text not null unique,
  fakturoid_subject_id     bigint unique,
  name                     text not null,
  default_due_days         int not null default 60,
  default_invoice_template text not null default 'small'
                            check (default_invoice_template in ('big', 'small')),
  notes                    text,
  last_synced_at           timestamptz default now(),
  created_at               timestamptz default now()
);

-- ============================================================
-- imports (každé nahrání souboru)
-- ============================================================
create table public.imports (
  id                  uuid primary key default gen_random_uuid(),
  kind                text not null check (kind in ('excel', 'pdf_order')),
  original_filename   text not null,
  storage_path        text not null,
  file_hash           text not null,
  status              text not null default 'pending'
                       check (status in ('pending', 'extracted', 'invoiced', 'failed')),
  extracted_data      jsonb,
  extraction_error    text,
  created_at          timestamptz default now(),
  created_by          uuid references auth.users(id) on delete set null
);

create index imports_file_hash_idx on public.imports (file_hash);
create index imports_status_idx    on public.imports (status);

-- ============================================================
-- invoices (vystavené faktury)
-- ============================================================
create table public.invoices (
  id                       uuid primary key default gen_random_uuid(),
  import_id                uuid references public.imports(id) on delete set null,
  customer_id              uuid references public.customers(id) on delete set null,
  fakturoid_invoice_id     bigint not null unique,
  fakturoid_number         text not null,
  kind                     text not null check (kind in ('weekly_aggregate', 'single_order')),
  prefix                   text check (prefix in ('PRA', 'OST') or prefix is null),
  issue_date               date not null,
  due_date                 date not null,
  taxable_supply_date      date not null,
  total_without_vat        numeric(12, 2) not null,
  total_with_vat           numeric(12, 2) not null,
  payload_sent             jsonb not null,
  pdf_storage_path         text,
  status                   text not null default 'issued'
                            check (status in ('issued', 'sent', 'paid', 'overdue')),
  created_at               timestamptz default now()
);

create index invoices_status_idx     on public.invoices (status);
create index invoices_issue_date_idx on public.invoices (issue_date desc);
