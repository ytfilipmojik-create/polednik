# Polednik MVP — Foundation + Excel flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Postavit fungující kostru fakturační webové aplikace pro Almatrans s.r.o. — od prázdného repa po pracovní flow „nahraj `Ceny.xlsx` → preview řádků → vystav fakturu ve Fakturoidu". Po dokončení je systém prakticky demonstrovatelný a klient s ním může fakturovat Gebrüder Weiss.

**Architecture:** Next.js 15 (App Router) + Tailwind, deploy na Vercel. Supabase Postgres + Auth + Storage. Server Actions pro mutace. Fakturoid API v3 jako zdroj pravdy pro účetní data. Single-tenant, 1 user, RLS na všech tabulkách.

**Tech Stack:** Next.js, TypeScript, Tailwind CSS, Supabase, Vitest, Playwright, `xlsx` (npm), Zod (validace), Fakturoid API v3.

**Reference:** [`docs/superpowers/specs/2026-05-05-polednik-system-design.md`](../specs/2026-05-05-polednik-system-design.md)

---

## Konvence pro tento plán

- Pracovní složka: `/Users/filipmojik/polednik/`. Repo je už inicializované, branch `main`.
- **TDD všude, kde to dává smysl** (parser, payload builder, validace). Pro UI komponenty napíšeme E2E test v Plánu 2; tady stačí integration test pro Server Actions.
- **Commitujeme často** — typicky po každém zeleném testu nebo logické jednotce.
- **Žádné `console.log` v produkčním kódu** — pro debug v testech ano, ale před commitem pryč.
- **TypeScript strict mode**.
- **Žádné placeholder hodnoty** v kódu — pokud něco zatím nemáme (např. Fakturoid token), uložíme to do `.env.local` a v testech mockujeme.

---

## Fáze 0 — Setup projektu

### Task 0.1: Inicializace Next.js projektu

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`
- Create: `app/globals.css`, `postcss.config.mjs`, `tailwind.config.ts`
- Modify: `.gitignore`

- [ ] **Step 1: Inicializovat Next.js projekt**

```bash
cd /Users/filipmojik/polednik
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --app \
  --eslint \
  --src-dir=false \
  --import-alias "@/*" \
  --turbopack \
  --no-experimental \
  --use-npm
```

Pokud se zeptá na overwrite existujících souborů (`docs/`, `.gitignore`, `materialy/`), vyber **No** — necháme je. Pokud se ptá na všechno najednou, použij `--yes`.

- [ ] **Step 2: Doplnit do `.gitignore` Next.js artefakty**

Pokud po `create-next-app` chybí, přidej do `/Users/filipmojik/polednik/.gitignore`:

```
.next/
out/
.vercel
next-env.d.ts
```

- [ ] **Step 3: Spustit dev server a ověřit, že funguje**

```bash
npm run dev
```

Otevři `http://localhost:3000` v prohlížeči, ověř že vidíš výchozí Next stránku. Stop server (`Ctrl+C`).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: initialize Next.js 15 + Tailwind project"
```

---

### Task 0.2: Konfigurace TypeScript strict + Vitest + Playwright

**Files:**
- Modify: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `tests/setup.ts`
- Modify: `package.json`

- [ ] **Step 1: Strict TypeScript**

V `tsconfig.json` v sekci `compilerOptions` zajistit:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": true
  }
}
```

- [ ] **Step 2: Nainstalovat Vitest a Testing Library**

```bash
npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react
```

- [ ] **Step 3: Vytvořit `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}", "lib/**/*.test.{ts,tsx}"],
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

- [ ] **Step 4: Vytvořit `tests/setup.ts`**

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 5: Nainstalovat Playwright**

```bash
npm install -D @playwright/test
npx playwright install --with-deps chromium
```

- [ ] **Step 6: Vytvořit `playwright.config.ts`**

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
```

- [ ] **Step 7: Doplnit npm skripty do `package.json`**

V sekci `scripts`:

```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:ui": "vitest --ui",
    "e2e": "playwright test",
    "typecheck": "tsc --noEmit"
  }
}
```

- [ ] **Step 8: Sanity test — ověř, že vitest běží**

Vytvoř `tests/sanity.test.ts`:

```ts
import { describe, it, expect } from "vitest";

describe("sanity", () => {
  it("works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

Spusť:

```bash
npm test
```

Expected: 1 test passes.

- [ ] **Step 9: Smaž sanity test a commit**

```bash
rm tests/sanity.test.ts
git add -A
git commit -m "chore: configure strict TS, Vitest and Playwright"
```

---

### Task 0.3: Doplnění knihoven (Supabase, Zod, xlsx)

**Files:**
- Modify: `package.json` (přes `npm install`)

- [ ] **Step 1: Nainstalovat runtime závislosti**

```bash
npm install @supabase/supabase-js @supabase/ssr zod xlsx
```

- [ ] **Step 2: Nainstalovat Supabase CLI lokálně**

```bash
npm install -D supabase
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: add supabase, zod, xlsx dependencies"
```

---

### Task 0.4: Supabase projekt + lokální development

Tahle úloha vyžaduje **manuální krok v UI Supabase** + vyplnění `.env.local`. Inženýr provede ručně, sub-agent požádá o pomoc.

**Files:**
- Create: `.env.local` (NE commitovat)
- Create: `.env.local.example`
- Create: `supabase/config.toml`

- [ ] **Step 1: Vytvořit Supabase projekt v UI**

Otevři [https://supabase.com/dashboard](https://supabase.com/dashboard), vytvoř nový projekt jménem `polednik`. Region: `eu-central-1` (Frankfurt). Ulož si:
- `Project URL` (pravý horní roh, Settings → API)
- `anon public` API key
- `service_role` API key (drž v tajnosti)

- [ ] **Step 2: Vytvořit `.env.local`**

V kořeni repa:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon_public_key>
SUPABASE_SERVICE_ROLE_KEY=<service_role_key>

# Šifrovací klíč pro tokeny v DB. Musí být přesně 64 hex znaků (32 bytes).
# Vygeneruj: node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=<64_hex_chars>
```

- [ ] **Step 3: Vytvořit `.env.local.example`** (commit)

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ENCRYPTION_KEY=
```

- [ ] **Step 4: Inicializovat Supabase CLI v repu**

```bash
npx supabase init
```

Vytvoří `supabase/config.toml` a `supabase/migrations/`. Volby: `Generate VS Code workspace settings? n`, `Generate IntelliJ Settings? n`.

- [ ] **Step 5: Propojit lokální projekt s Supabase**

```bash
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
```

- [ ] **Step 6: Commit**

```bash
git add .env.local.example supabase/
git commit -m "chore: bootstrap Supabase project (config + env example)"
```

---

## Fáze 1 — Datové schéma, Auth, kostra UI

### Task 1.1: Migrace — tabulky `settings`, `customers`, `imports`, `invoices`

**Files:**
- Create: `supabase/migrations/20260505000001_initial_schema.sql`

- [ ] **Step 1: Vytvořit migraci**

```sql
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
```

- [ ] **Step 2: Spustit migraci proti remote DB**

```bash
npx supabase db push
```

Expected: `Applying migration 20260505000001_initial_schema.sql...` a `Finished supabase db push.`.

- [ ] **Step 3: Ověřit v Supabase Studio**

Otevři Supabase Dashboard → Table Editor. Měly by být vidět tabulky `settings`, `customers`, `imports`, `invoices`.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/
git commit -m "feat(db): add initial schema (settings, customers, imports, invoices)"
```

---

### Task 1.2: Migrace — RLS policies + Storage buckets

**Files:**
- Create: `supabase/migrations/20260505000002_rls_and_storage.sql`

- [ ] **Step 1: Vytvořit migraci**

```sql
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
```

- [ ] **Step 2: Spustit a ověřit**

```bash
npx supabase db push
```

V Supabase Studio → Storage uvidíš 3 buckety. V Authentication → Policies uvidíš policy na všech tabulkách.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/
git commit -m "feat(db): add RLS policies and storage buckets"
```

---

### Task 1.3: Supabase TypeScript klienty (browser, server, service role)

**Files:**
- Create: `lib/supabase/types.ts` (vygenerované)
- Create: `lib/supabase/browser.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/service.ts`

- [ ] **Step 1: Vygenerovat TS typy z Supabase schématu**

```bash
npx supabase gen types typescript --linked --schema public > lib/supabase/types.ts
```

- [ ] **Step 2: Browser klient — `lib/supabase/browser.ts`**

```ts
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

export function createBrowserSupabase() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

- [ ] **Step 3: Server klient (s cookie auth) — `lib/supabase/server.ts`**

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./types";

export async function createServerSupabase() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(items) {
          try {
            for (const { name, value, options } of items) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components nemohou nastavovat cookies — ignoruj
          }
        },
      },
    },
  );
}
```

- [ ] **Step 4: Service role klient (jen pro Server Actions / cron) — `lib/supabase/service.ts`**

```ts
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export function createServiceSupabase() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add lib/supabase/
git commit -m "feat(supabase): add browser/server/service clients and generated types"
```

---

### Task 1.4: Crypto helper (AES-GCM šifrování tokenů)

**Files:**
- Create: `lib/crypto/aes.ts`
- Create: `lib/crypto/aes.test.ts`

- [ ] **Step 1: Napsat failing test**

```ts
// lib/crypto/aes.test.ts
import { describe, it, expect } from "vitest";
import { encryptToken, decryptToken } from "./aes";

const KEY = "0".repeat(64); // 32 bytes hex

describe("aes-gcm token encryption", () => {
  it("round-trips a token", () => {
    const cipher = encryptToken("my-secret-token", KEY);
    expect(cipher).not.toBe("my-secret-token");
    expect(decryptToken(cipher, KEY)).toBe("my-secret-token");
  });

  it("produces different ciphertext for the same plaintext (random IV)", () => {
    const a = encryptToken("same", KEY);
    const b = encryptToken("same", KEY);
    expect(a).not.toBe(b);
    expect(decryptToken(a, KEY)).toBe("same");
    expect(decryptToken(b, KEY)).toBe("same");
  });

  it("rejects tampered ciphertext", () => {
    const cipher = encryptToken("token", KEY);
    const tampered = cipher.slice(0, -2) + "ff";
    expect(() => decryptToken(tampered, KEY)).toThrow();
  });

  it("throws when key length is wrong", () => {
    expect(() => encryptToken("x", "ab")).toThrow();
  });
});
```

- [ ] **Step 2: Spustit test, očekávej fail**

```bash
npm test -- aes.test
```

Expected: failures because `./aes` doesn't exist.

- [ ] **Step 3: Implementace**

```ts
// lib/crypto/aes.ts
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

const ALG = "aes-256-gcm";
const IV_LEN = 12;

function keyFromHex(hex: string): Buffer {
  if (hex.length !== 64) {
    throw new Error("ENCRYPTION_KEY must be exactly 64 hex chars (32 bytes).");
  }
  return Buffer.from(hex, "hex");
}

export function encryptToken(plaintext: string, keyHex: string): string {
  const key = keyFromHex(keyHex);
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALG, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  // formát: iv(12) || tag(16) || ciphertext, hex-encoded
  return Buffer.concat([iv, tag, encrypted]).toString("hex");
}

export function decryptToken(ciphertextHex: string, keyHex: string): string {
  const key = keyFromHex(keyHex);
  const buf = Buffer.from(ciphertextHex, "hex");
  if (buf.length < IV_LEN + 16 + 1) throw new Error("ciphertext too short");
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + 16);
  const encrypted = buf.subarray(IV_LEN + 16);
  const decipher = createDecipheriv(ALG, key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return plain.toString("utf8");
}
```

- [ ] **Step 4: Spustit test**

```bash
npm test -- aes.test
```

Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/crypto/
git commit -m "feat(crypto): add AES-GCM token encryption helpers"
```

---

### Task 1.5: Login stránka + middleware

**Files:**
- Create: `app/(auth)/login/page.tsx`
- Create: `app/(auth)/login/actions.ts`
- Create: `app/(auth)/layout.tsx`
- Create: `middleware.ts`

- [ ] **Step 1: Auth middleware — `middleware.ts`**

```ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(items) {
          for (const { name, value, options } of items) {
            res.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const { data } = await supabase.auth.getUser();

  const isAuthRoute = req.nextUrl.pathname.startsWith("/login");

  if (!data.user && !isAuthRoute) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (data.user && isAuthRoute) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
```

- [ ] **Step 2: Auth layout — `app/(auth)/layout.tsx`**

```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm p-8">
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Login akce — `app/(auth)/login/actions.ts`**

```ts
"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }
  redirect("/");
}
```

- [ ] **Step 4: Login stránka — `app/(auth)/login/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import { loginAction } from "./actions";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      action={async (formData) => {
        const res = await loginAction(formData);
        if (res?.error) setError(res.error);
      }}
      className="space-y-4"
    >
      <h1 className="text-xl font-semibold text-neutral-900">Almatrans · přihlášení</h1>
      <input
        type="email"
        name="email"
        required
        placeholder="E-mail"
        className="w-full border border-neutral-300 rounded-lg px-3 py-2"
      />
      <input
        type="password"
        name="password"
        required
        placeholder="Heslo"
        className="w-full border border-neutral-300 rounded-lg px-3 py-2"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        className="w-full bg-red-600 text-white rounded-lg py-2 hover:bg-red-700"
      >
        Přihlásit
      </button>
    </form>
  );
}
```

- [ ] **Step 5: Vytvořit testovacího uživatele v Supabase**

V Supabase Dashboard → Authentication → Users → Add User. E-mail + heslo (cokoliv pro dev). Tohle bude jediný účet, později klient. **Vyplň `email_confirm = true`** (jinak by Supabase poslal verification email).

- [ ] **Step 6: Manuálně otestovat**

```bash
npm run dev
```

1. Otevři `http://localhost:3000`. Měl by tě middleware přesměrovat na `/login`.
2. Zadej testovací credentials. Měl by se redirectnout zpět na `/`.
3. `Ctrl+C` zastaví server.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(auth): add login page, server action and middleware"
```

---

### Task 1.6: Kostra hlavního layoutu (po loginu) — nav + logo

**Files:**
- Create: `app/(app)/layout.tsx`
- Create: `app/(app)/page.tsx` (provisorní — bude dashboard v Plánu 2)
- Create: `components/Sidebar.tsx`
- Create: `components/SignOutButton.tsx`
- Create: `app/(app)/sign-out/actions.ts`

- [ ] **Step 1: Sign-out akce — `app/(app)/sign-out/actions.ts`**

```ts
"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export async function signOutAction() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}
```

- [ ] **Step 2: Sign-out tlačítko — `components/SignOutButton.tsx`**

```tsx
import { signOutAction } from "@/app/(app)/sign-out/actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="text-sm text-neutral-500 hover:text-neutral-900"
      >
        Odhlásit se
      </button>
    </form>
  );
}
```

- [ ] **Step 3: Sidebar — `components/Sidebar.tsx`**

```tsx
import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

const navItems = [
  { href: "/", label: "Přehled" },
  { href: "/imports", label: "Nahrát soubor" },
  { href: "/invoices", label: "Faktury" },
  { href: "/customers", label: "Odběratelé" },
  { href: "/settings", label: "Nastavení" },
];

export function Sidebar() {
  return (
    <aside className="w-56 shrink-0 bg-white border-r border-neutral-200 flex flex-col">
      <div className="px-5 py-6 border-b border-neutral-200">
        <span className="text-2xl font-extrabold text-red-600 tracking-tight">
          alma trans
        </span>
        <p className="text-xs text-neutral-500 mt-1">interní fakturace</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block px-3 py-2 rounded-lg text-sm text-neutral-700 hover:bg-neutral-100"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-neutral-200">
        <SignOutButton />
      </div>
    </aside>
  );
}
```

- [ ] **Step 4: App layout — `app/(app)/layout.tsx`**

```tsx
import { Sidebar } from "@/components/Sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-neutral-50">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
```

- [ ] **Step 5: Provisorní home page — `app/(app)/page.tsx`**

```tsx
export default function HomePage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold text-neutral-900">Přehled</h1>
      <p className="mt-2 text-sm text-neutral-500">
        Dashboard přijde v Plánu 2. Pro teď nahraj Excel přes „Nahrát soubor".
      </p>
    </div>
  );
}
```

- [ ] **Step 6: Smazat výchozí Next.js home page (root)**

```bash
rm -f app/page.tsx
```

(Pokud existuje, byla v root scope. Naše nová home je v `app/(app)/page.tsx` a route group `(app)` v URL nefiguruje.)

- [ ] **Step 7: Manuální test**

```bash
npm run dev
```

1. Otevři `http://localhost:3000`. Po přihlášení vidíš Sidebar s logem „alma trans" a navigací.
2. Klikni na „Odhlásit se" — vrátí tě na login.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(ui): add main layout with red Almatrans sidebar and sign-out"
```

---

## Fáze 2 — Excel flow (Gebrüder Weiss týdenní)

### Task 2.1: Excel parser + jednotkové testy

**Files:**
- Create: `lib/excel/parse.ts`
- Create: `lib/excel/parse.test.ts`
- Create: `tests/fixtures/Ceny.xlsx` (zkopírováno z `materialy/`)

- [ ] **Step 1: Připravit fixturu**

```bash
mkdir -p tests/fixtures
cp materialy/Ceny.xlsx tests/fixtures/Ceny.xlsx
```

(Tato fixtura **je** committable — neobsahuje skutečnou identifikaci odběratele kromě `AD – "Almatrans"` v headeru.)

- [ ] **Step 2: Failing test**

```ts
// lib/excel/parse.test.ts
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseCenyXlsx } from "./parse";

const fixture = readFileSync(resolve(__dirname, "../../tests/fixtures/Ceny.xlsx"));

describe("parseCenyXlsx", () => {
  it("extracts the week number", () => {
    const result = parseCenyXlsx(fixture);
    expect(result.weekNumber).toBe(15);
  });

  it("extracts all transport rows with prefix=PRA", () => {
    const result = parseCenyXlsx(fixture);
    expect(result.rows.length).toBeGreaterThanOrEqual(5);
    for (const row of result.rows) {
      expect(row.prefix).toBe("PRA");
      expect(row.transportNumber).toMatch(/^\d+$/);
    }
  });

  it("normalizes prices to numbers", () => {
    const result = parseCenyXlsx(fixture);
    expect(typeof result.rows[0].approvedPrice).toBe("number");
    expect(result.rows[0].approvedPrice).toBeGreaterThan(0);
  });

  it("normalizes dates to ISO YYYY-MM-DD or null", () => {
    const result = parseCenyXlsx(fixture);
    for (const row of result.rows) {
      if (row.deliveryDate !== null) {
        expect(row.deliveryDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("flags rows with missing date or price", () => {
    const result = parseCenyXlsx(fixture);
    const incomplete = result.rows.filter((r) => r.issues.length > 0);
    // Z fixture víme: 1 řádek nemá datum (PRA8528150652).
    expect(incomplete.length).toBeGreaterThanOrEqual(1);
  });

  it("returns mixedPrefix=false when all rows share prefix", () => {
    const result = parseCenyXlsx(fixture);
    expect(result.mixedPrefix).toBe(false);
  });
});
```

- [ ] **Step 3: Spusť test, ověř fail**

```bash
npm test -- excel/parse
```

- [ ] **Step 4: Implementace parseru**

```ts
// lib/excel/parse.ts
import * as XLSX from "xlsx";

export type Prefix = "PRA" | "OST";

export interface ExcelRow {
  /** ISO YYYY-MM-DD nebo null pokud chybí. */
  deliveryDate: string | null;
  prefix: Prefix;
  /** Číslo přepravy bez prefixu a bez mezer. */
  transportNumber: string;
  driverName: string | null;
  km: number | null;
  approvedPrice: number;
  note: string | null;
  /** Pro UI: "missing-date", "missing-price", … */
  issues: string[];
}

export interface ParsedExcel {
  weekNumber: number | null;
  rows: ExcelRow[];
  /** True pokud řádky mají různý prefix (chyba). */
  mixedPrefix: boolean;
  /** True pokud nebyl nalezen header (sheet nepoznáván jako Ceny). */
  headerFound: boolean;
}

const HEADER_TOKENS = ["datum závozu", "číslo přepravy", "schválená cena"];

function normalize(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function excelDateToIso(value: unknown): string | null {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof value === "number") {
    const d = XLSX.SSF.parse_date_code(value);
    if (!d) return null;
    return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  return null;
}

function parsePrice(value: unknown): number | null {
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/\s|kč/gi, "").replace(",", ".");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseTransport(value: unknown): { prefix: Prefix | null; number: string } {
  const raw = String(value ?? "").trim();
  const match = raw.match(/^(PRA|OST)\s*(\d+)/i);
  if (!match) return { prefix: null, number: "" };
  return { prefix: match[1].toUpperCase() as Prefix, number: match[2] };
}

export function parseCenyXlsx(buffer: ArrayBuffer | Buffer): ParsedExcel {
  const wb = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const matrix: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: null,
  });

  // Najdi header
  let headerRowIdx = -1;
  let columnMap: Record<string, number> = {};
  for (let i = 0; i < matrix.length; i++) {
    const row = matrix[i];
    const cells = row.map(normalize);
    if (HEADER_TOKENS.every((tok) => cells.some((c) => c.includes(tok)))) {
      headerRowIdx = i;
      cells.forEach((cell, idx) => {
        if (cell.includes("datum závozu")) columnMap.date = idx;
        if (cell.includes("číslo přepravy")) columnMap.transport = idx;
        if (cell.includes("řidič")) columnMap.driver = idx;
        if (cell.includes("počet km")) columnMap.km = idx;
        if (cell.includes("schválená cena")) columnMap.price = idx;
        if (cell.includes("info k přep") || cell.includes("info od")) {
          columnMap.note = columnMap.note ?? idx;
        }
        if (cell.includes("č.týdne")) columnMap.weekNumber = idx;
      });
      break;
    }
  }

  if (headerRowIdx === -1) {
    return { weekNumber: null, rows: [], mixedPrefix: false, headerFound: false };
  }

  // Číslo týdne — první nenull buňka pod headerem ve sloupci weekNumber
  let weekNumber: number | null = null;
  if (typeof columnMap.weekNumber === "number") {
    for (let i = headerRowIdx + 1; i < matrix.length; i++) {
      const v = matrix[i][columnMap.weekNumber];
      if (typeof v === "number") {
        weekNumber = v;
        break;
      }
    }
  }

  // Datové řádky
  const rows: ExcelRow[] = [];
  let lastSeenPrefix: Prefix | null = null;
  let mixed = false;

  for (let i = headerRowIdx + 1; i < matrix.length; i++) {
    const row = matrix[i];
    const transportRaw = row[columnMap.transport];
    const { prefix, number } = parseTransport(transportRaw);
    if (!prefix || !number) continue;

    if (lastSeenPrefix && lastSeenPrefix !== prefix) mixed = true;
    lastSeenPrefix = prefix;

    const date = excelDateToIso(row[columnMap.date]);
    const price = parsePrice(row[columnMap.price]);

    const issues: string[] = [];
    if (!date) issues.push("missing-date");
    if (price === null) issues.push("missing-price");

    rows.push({
      deliveryDate: date,
      prefix,
      transportNumber: number,
      driverName: row[columnMap.driver] ? String(row[columnMap.driver]) : null,
      km: typeof row[columnMap.km] === "number" ? (row[columnMap.km] as number) : null,
      approvedPrice: price ?? 0,
      note: row[columnMap.note] ? String(row[columnMap.note]) : null,
      issues,
    });
  }

  return { weekNumber, rows, mixedPrefix: mixed, headerFound: true };
}
```

- [ ] **Step 5: Spusť testy**

```bash
npm test -- excel/parse
```

Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add lib/excel/ tests/fixtures/
git commit -m "feat(excel): add Ceny.xlsx parser with week/prefix detection"
```

---

### Task 2.2: File hash helper

**Files:**
- Create: `lib/import/hash.ts`
- Create: `lib/import/hash.test.ts`

- [ ] **Step 1: Failing test**

```ts
// lib/import/hash.test.ts
import { describe, it, expect } from "vitest";
import { sha256Hex } from "./hash";

describe("sha256Hex", () => {
  it("produces deterministic hash for the same buffer", () => {
    const buf = Buffer.from("hello world");
    expect(sha256Hex(buf)).toBe(sha256Hex(buf));
  });

  it("differs for different content", () => {
    expect(sha256Hex(Buffer.from("a"))).not.toBe(sha256Hex(Buffer.from("b")));
  });

  it("returns 64-char hex string", () => {
    expect(sha256Hex(Buffer.from("x"))).toMatch(/^[0-9a-f]{64}$/);
  });
});
```

- [ ] **Step 2: Spusť, ověř fail**

```bash
npm test -- import/hash
```

- [ ] **Step 3: Implementace**

```ts
// lib/import/hash.ts
import { createHash } from "node:crypto";

export function sha256Hex(buffer: Buffer | Uint8Array): string {
  return createHash("sha256").update(buffer).digest("hex");
}
```

- [ ] **Step 4: Spusť test**

```bash
npm test -- import/hash
```

Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/import/
git commit -m "feat(import): add SHA-256 helper for file hashing"
```

---

### Task 2.3: Fakturoid API klient — typy + low-level fetch

**Files:**
- Create: `lib/fakturoid/types.ts`
- Create: `lib/fakturoid/client.ts`
- Create: `lib/fakturoid/client.test.ts`

- [ ] **Step 1: Typy — `lib/fakturoid/types.ts`**

```ts
export interface FakturoidSubject {
  id: number;
  custom_id: string | null;
  name: string;
  registration_no: string; // IČO
  vat_no: string | null;   // DIČ
  street: string | null;
  city: string | null;
  zip: string | null;
  country: string | null;
}

export interface FakturoidInvoiceLine {
  name: string;
  quantity: number;
  unit_price: string; // Fakturoid akceptuje string i number; držíme string pro přesnost
  vat_rate: number;   // 0 / 12 / 21
}

export interface FakturoidCreateInvoicePayload {
  subject_id: number;
  issued_on: string;                  // YYYY-MM-DD
  taxable_fulfillment_due: string;   // YYYY-MM-DD
  due_on: string;                     // YYYY-MM-DD
  lines: FakturoidInvoiceLine[];
}

export interface FakturoidInvoice {
  id: number;
  number: string;
  status: "open" | "sent" | "overdue" | "paid" | "cancelled";
  total: string;
  subtotal: string;
  due_on: string;
  issued_on: string;
  taxable_fulfillment_due: string;
  pdf_url: string;
}

export interface FakturoidConfig {
  accountSlug: string;
  apiToken: string;
  /** Volitelný UA pro Fakturoid logy. */
  userAgent?: string;
}

export class FakturoidError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
    this.name = "FakturoidError";
  }
}
```

- [ ] **Step 2: Failing test**

```ts
// lib/fakturoid/client.test.ts
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { FakturoidClient } from "./client";
import { FakturoidError } from "./types";

const cfg = { accountSlug: "almatrans", apiToken: "tok_123" };

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FakturoidClient", () => {
  it("uses correct base URL and Bearer auth", async () => {
    (fetch as any).mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200 }),
    );
    const client = new FakturoidClient(cfg);
    await client.findSubjectByIco("12345678");
    const [url, init] = (fetch as any).mock.calls[0];
    expect(url).toBe(
      "https://app.fakturoid.cz/api/v3/accounts/almatrans/subjects.json?registration_no=12345678",
    );
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok_123");
  });

  it("retries on 429 with backoff", async () => {
    (fetch as any)
      .mockResolvedValueOnce(new Response("rate", { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }));
    const client = new FakturoidClient(cfg);
    const result = await client.findSubjectByIco("12345678");
    expect(result).toEqual([]);
    expect((fetch as any)).toHaveBeenCalledTimes(2);
  });

  it("throws FakturoidError on 422", async () => {
    (fetch as any).mockResolvedValueOnce(
      new Response(JSON.stringify({ errors: { lines: ["invalid"] } }), { status: 422 }),
    );
    const client = new FakturoidClient(cfg);
    await expect(
      client.createInvoice({
        subject_id: 1,
        issued_on: "2026-05-05",
        taxable_fulfillment_due: "2026-05-05",
        due_on: "2026-06-14",
        lines: [],
      }),
    ).rejects.toBeInstanceOf(FakturoidError);
  });
});
```

- [ ] **Step 3: Spusť, ověř fail**

```bash
npm test -- fakturoid/client
```

- [ ] **Step 4: Klient**

```ts
// lib/fakturoid/client.ts
import {
  FakturoidConfig,
  FakturoidCreateInvoicePayload,
  FakturoidError,
  FakturoidInvoice,
  FakturoidSubject,
} from "./types";

const DEFAULT_RETRY_DELAYS_MS = [1000, 3000, 10000];

export class FakturoidClient {
  private base: string;
  private headers: Headers;

  constructor(private cfg: FakturoidConfig, private retries = DEFAULT_RETRY_DELAYS_MS) {
    this.base = `https://app.fakturoid.cz/api/v3/accounts/${cfg.accountSlug}`;
    this.headers = new Headers({
      Authorization: `Bearer ${cfg.apiToken}`,
      "Content-Type": "application/json",
      "User-Agent": cfg.userAgent ?? "Almatrans-Polednik/1.0 (filipmojik@gmail.com)",
    });
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let lastErr: unknown = null;
    for (let attempt = 0; attempt <= this.retries.length; attempt++) {
      const res = await fetch(`${this.base}${path}`, {
        method,
        headers: this.headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.ok) {
        if (res.status === 204) return undefined as unknown as T;
        const text = await res.text();
        return text ? (JSON.parse(text) as T) : (undefined as T);
      }
      // 429 a 5xx → retry; ostatní → throw
      if ((res.status === 429 || res.status >= 500) && attempt < this.retries.length) {
        await new Promise((r) => setTimeout(r, this.retries[attempt]));
        continue;
      }
      const errBody = await res.text();
      let parsed: unknown = errBody;
      try {
        parsed = JSON.parse(errBody);
      } catch {}
      throw new FakturoidError(res.status, `Fakturoid ${method} ${path} → ${res.status}`, parsed);
    }
    throw lastErr;
  }

  findSubjectByIco(ico: string): Promise<FakturoidSubject[]> {
    return this.request<FakturoidSubject[]>(
      "GET",
      `/subjects.json?registration_no=${encodeURIComponent(ico)}`,
    );
  }

  createSubject(payload: { registration_no: string; name?: string }): Promise<FakturoidSubject> {
    return this.request<FakturoidSubject>("POST", "/subjects.json", payload);
  }

  createInvoice(payload: FakturoidCreateInvoicePayload): Promise<FakturoidInvoice> {
    return this.request<FakturoidInvoice>("POST", "/invoices.json", payload);
  }

  getInvoicePdf(invoiceId: number): Promise<ArrayBuffer> {
    return fetch(`${this.base}/invoices/${invoiceId}/download.pdf`, {
      headers: this.headers,
    }).then(async (res) => {
      if (!res.ok) {
        throw new FakturoidError(res.status, "PDF download failed");
      }
      return res.arrayBuffer();
    });
  }
}
```

- [ ] **Step 5: Spusť testy**

```bash
npm test -- fakturoid/client
```

Expected: PASS (3 tests). Pozn.: retry test čeká 1 sekundu kvůli backoffu — to je akceptovatelné.

- [ ] **Step 6: Commit**

```bash
git add lib/fakturoid/
git commit -m "feat(fakturoid): add typed API client (subjects, invoices, retries)"
```

---

### Task 2.4: Builder pro payload týdenní (Excel) faktury

**Files:**
- Create: `lib/invoices/build-weekly-payload.ts`
- Create: `lib/invoices/build-weekly-payload.test.ts`

- [ ] **Step 1: Failing test**

```ts
// lib/invoices/build-weekly-payload.test.ts
import { describe, it, expect } from "vitest";
import { buildWeeklyInvoicePayload } from "./build-weekly-payload";
import type { ExcelRow } from "@/lib/excel/parse";

const rows: ExcelRow[] = [
  {
    deliveryDate: "2026-04-01",
    prefix: "OST",
    transportNumber: "8524285247",
    driverName: "Bednář",
    km: 460,
    approvedPrice: 9000,
    note: null,
    issues: [],
  },
  {
    deliveryDate: "2026-04-02",
    prefix: "OST",
    transportNumber: "8526092393",
    driverName: "Bednář",
    km: 450,
    approvedPrice: 11500,
    note: null,
    issues: [],
  },
];

describe("buildWeeklyInvoicePayload", () => {
  const opts = {
    subjectId: 1234567,
    issueDate: "2026-04-03",
    duzp: "2026-04-03",
    dueOn: "2026-05-13",
    rows,
  };

  it("starts with the 'Vnitrostátní přepravy' line at 0 Kč", () => {
    const payload = buildWeeklyInvoicePayload(opts);
    expect(payload.lines[0]).toEqual({
      name: "Vnitrostátní přepravy",
      quantity: 1,
      unit_price: "0",
      vat_rate: 21,
    });
  });

  it("formats data lines as 'DD.MM.<PREFIX><number>' with prices as strings", () => {
    const payload = buildWeeklyInvoicePayload(opts);
    expect(payload.lines[1]).toEqual({
      name: "01.04.OST8524285247",
      quantity: 1,
      unit_price: "9000",
      vat_rate: 21,
    });
    expect(payload.lines[2]).toEqual({
      name: "02.04.OST8526092393",
      quantity: 1,
      unit_price: "11500",
      vat_rate: 21,
    });
  });

  it("passes through subject_id, dates", () => {
    const payload = buildWeeklyInvoicePayload(opts);
    expect(payload.subject_id).toBe(1234567);
    expect(payload.issued_on).toBe("2026-04-03");
    expect(payload.taxable_fulfillment_due).toBe("2026-04-03");
    expect(payload.due_on).toBe("2026-05-13");
  });

  it("skips rows with missing date", () => {
    const payload = buildWeeklyInvoicePayload({
      ...opts,
      rows: [...rows, { ...rows[0], deliveryDate: null, issues: ["missing-date"] }],
    });
    // 1 header line + 2 valid rows = 3
    expect(payload.lines).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Spusť, ověř fail**

```bash
npm test -- build-weekly-payload
```

- [ ] **Step 3: Implementace**

```ts
// lib/invoices/build-weekly-payload.ts
import type { ExcelRow } from "@/lib/excel/parse";
import type {
  FakturoidCreateInvoicePayload,
  FakturoidInvoiceLine,
} from "@/lib/fakturoid/types";

interface BuildOpts {
  subjectId: number;
  issueDate: string; // YYYY-MM-DD
  duzp: string;
  dueOn: string;
  rows: ExcelRow[];
  /** Volitelná hlavička. Default: "Vnitrostátní přepravy". */
  headerLineName?: string;
}

function formatDateDDMM(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}.${m}.`;
}

export function buildWeeklyInvoicePayload(opts: BuildOpts): FakturoidCreateInvoicePayload {
  const lines: FakturoidInvoiceLine[] = [
    {
      name: opts.headerLineName ?? "Vnitrostátní přepravy",
      quantity: 1,
      unit_price: "0",
      vat_rate: 21,
    },
  ];

  for (const row of opts.rows) {
    if (!row.deliveryDate) continue;
    lines.push({
      name: `${formatDateDDMM(row.deliveryDate)}${row.prefix}${row.transportNumber}`,
      quantity: 1,
      unit_price: String(row.approvedPrice),
      vat_rate: 21,
    });
  }

  return {
    subject_id: opts.subjectId,
    issued_on: opts.issueDate,
    taxable_fulfillment_due: opts.duzp,
    due_on: opts.dueOn,
    lines,
  };
}
```

- [ ] **Step 4: Spusť testy**

```bash
npm test -- build-weekly-payload
```

Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/invoices/
git commit -m "feat(invoices): add weekly payload builder for Fakturoid"
```

---

### Task 2.5: Settings helper — načtení Fakturoid configu z DB

**Files:**
- Create: `lib/settings/get-settings.ts`

- [ ] **Step 1: Implementace**

```ts
// lib/settings/get-settings.ts
import { createServerSupabase } from "@/lib/supabase/server";
import { decryptToken } from "@/lib/crypto/aes";
import type { FakturoidConfig } from "@/lib/fakturoid/types";

export class SettingsMissingError extends Error {
  constructor(field: string) {
    super(`Settings field is missing: ${field}. Vyplň v sekci Nastavení.`);
    this.name = "SettingsMissingError";
  }
}

export async function getFakturoidConfig(): Promise<FakturoidConfig> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("settings")
    .select("fakturoid_account_slug, fakturoid_api_token")
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data?.fakturoid_account_slug) throw new SettingsMissingError("fakturoid_account_slug");
  if (!data?.fakturoid_api_token) throw new SettingsMissingError("fakturoid_api_token");

  const apiToken = decryptToken(data.fakturoid_api_token, process.env.ENCRYPTION_KEY!);

  return {
    accountSlug: data.fakturoid_account_slug,
    apiToken,
  };
}
```

- [ ] **Step 2: Commit (test bude přes integration v dalších tascích)**

```bash
git add lib/settings/
git commit -m "feat(settings): add helper to load and decrypt Fakturoid config"
```

---

### Task 2.6: Server Action — upload Excelu a parsování

**Files:**
- Create: `app/(app)/imports/actions.ts`
- Create: `app/(app)/imports/page.tsx`
- Create: `components/UploadCard.tsx`

- [ ] **Step 1: Server Action — `app/(app)/imports/actions.ts`**

```ts
"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { sha256Hex } from "@/lib/import/hash";
import { parseCenyXlsx } from "@/lib/excel/parse";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const uploadSchema = z.object({
  file: z.instanceof(File).refine((f) => f.size > 0, "Soubor je prázdný."),
});

export type UploadResult =
  | { ok: true; importId: string }
  | { ok: false; error: string }
  | { ok: "duplicate"; existingImportId: string; existingInvoiceNumber: string | null };

export async function uploadExcelAction(formData: FormData): Promise<UploadResult> {
  const parsed = uploadSchema.safeParse({ file: formData.get("file") });
  if (!parsed.success) return { ok: false, error: "Vyber prosím soubor." };

  const file = parsed.data.file;
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "Soubor je větší než 5 MB." };
  }
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    return { ok: false, error: "Očekávám soubor .xlsx nebo .xls." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const hash = sha256Hex(buffer);

  const supabase = await createServerSupabase();

  // Detekce duplicit
  const { data: existing } = await supabase
    .from("imports")
    .select("id, status, invoices(fakturoid_number)")
    .eq("file_hash", hash)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    const invoiceNumber =
      Array.isArray(existing.invoices) && existing.invoices.length > 0
        ? existing.invoices[0]?.fakturoid_number ?? null
        : null;
    return { ok: "duplicate", existingImportId: existing.id, existingInvoiceNumber: invoiceNumber };
  }

  // Parsování
  let extracted;
  try {
    extracted = parseCenyXlsx(buffer);
  } catch (err) {
    return { ok: false, error: `Nepodařilo se rozparsovat soubor: ${(err as Error).message}` };
  }
  if (!extracted.headerFound) {
    return { ok: false, error: "V souboru nebyla nalezena tabulka cen (chybí hlavička)." };
  }
  if (extracted.rows.length === 0) {
    return { ok: false, error: "Tabulka neobsahuje žádné řádky přeprav." };
  }
  if (extracted.mixedPrefix) {
    return {
      ok: false,
      error: "V souboru jsou současně PRA i OST řádky. Nahraj prosím jen jeden typ.",
    };
  }

  // Storage upload
  const storagePath = `${new Date().toISOString().slice(0, 10)}/${hash}-${file.name}`;
  const { error: storageErr } = await supabase.storage
    .from("inputs")
    .upload(storagePath, buffer, { contentType: file.type, upsert: false });
  if (storageErr) {
    return { ok: false, error: `Storage upload selhal: ${storageErr.message}` };
  }

  const { data: importRow, error: insertErr } = await supabase
    .from("imports")
    .insert({
      kind: "excel",
      original_filename: file.name,
      storage_path: storagePath,
      file_hash: hash,
      status: "extracted",
      extracted_data: extracted,
    })
    .select("id")
    .single();
  if (insertErr || !importRow) {
    return { ok: false, error: insertErr?.message ?? "DB insert failed." };
  }

  redirect(`/imports/${importRow.id}`);
}
```

- [ ] **Step 2: Upload UI komponenta — `components/UploadCard.tsx`**

```tsx
"use client";

import { useState, useTransition } from "react";

interface Props {
  title: string;
  description: string;
  acceptExtensions: string;
  action: (formData: FormData) => Promise<unknown>;
}

export function UploadCard({ title, description, acceptExtensions, action }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          const res = (await action(formData)) as { ok: false; error: string } | undefined;
          if (res && (res as any).ok === false) setError((res as any).error);
        });
      }}
      className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm space-y-4"
    >
      <header>
        <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
        <p className="text-sm text-neutral-500 mt-1">{description}</p>
      </header>
      <input
        type="file"
        name="file"
        accept={acceptExtensions}
        required
        className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg
                   file:border-0 file:bg-red-600 file:text-white hover:file:bg-red-700
                   file:cursor-pointer"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="bg-neutral-900 text-white rounded-lg px-4 py-2 text-sm
                   hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Zpracovávám…" : "Nahrát a zpracovat"}
      </button>
    </form>
  );
}
```

- [ ] **Step 3: Imports stránka — `app/(app)/imports/page.tsx`**

```tsx
import { UploadCard } from "@/components/UploadCard";
import { uploadExcelAction } from "./actions";

export default function ImportsPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Nahrát soubor</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <UploadCard
          title="Týdenní Excel (Gebrüder Weiss)"
          description="Tabulka přeprav za týden — vystaví souhrnnou fakturu."
          acceptExtensions=".xlsx,.xls"
          action={uploadExcelAction}
        />
        <div className="bg-neutral-100 rounded-2xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500">
          PDF objednávky přijdou v Plánu 2.
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Manuálně otestovat**

```bash
npm run dev
```

Otevři `/imports`, nahraj `materialy/Ceny.xlsx`. Měl by tě redirectnout na `/imports/<uuid>` (která zatím vrátí 404 — uděláme v dalším tasku).

V Supabase Studio → Table Editor → `imports` ověř, že vznikl řádek se status `extracted` a `extracted_data` má JSON s rows.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(imports): add Excel upload action with parsing and dedup detection"
```

---

### Task 2.7: Stránka náhledu importu — preview řádků + odběratel

**Files:**
- Create: `app/(app)/imports/[id]/page.tsx`
- Create: `app/(app)/imports/[id]/IssueButton.tsx`

- [ ] **Step 1: Server stránka — `app/(app)/imports/[id]/page.tsx`**

```tsx
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { IssueButton } from "./IssueButton";
import type { ParsedExcel, ExcelRow } from "@/lib/excel/parse";

const GW_ICO = "44795092"; // Gebrüder Weiss s.r.o.

export default async function ImportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();

  const { data: imp } = await supabase
    .from("imports")
    .select("id, kind, original_filename, status, extracted_data, created_at")
    .eq("id", id)
    .maybeSingle();

  if (!imp) notFound();
  if (imp.kind !== "excel") {
    return <p className="text-sm text-red-600">Tento typ importu zatím nepodporujeme.</p>;
  }

  const parsed = imp.extracted_data as ParsedExcel;
  const validRows = parsed.rows.filter((r) => r.issues.length === 0);
  const totalWithoutVat = validRows.reduce((s, r) => s + r.approvedPrice, 0);
  const totalWithVat = totalWithoutVat * 1.21;
  const prefix = parsed.rows[0]?.prefix ?? "?";

  // Datumy — defaulty (uživatel může změnit přes formulář)
  const today = new Date().toISOString().slice(0, 10);
  const dueOn = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);

  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Týden {parsed.weekNumber ?? "?"} · prefix {prefix} · {validRows.length} přeprav
        </h1>
        <p className="text-sm text-neutral-500 mt-1">
          Soubor: {imp.original_filename}
        </p>
      </header>

      <section className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <div>
          <p className="text-sm text-neutral-500">Odběratel</p>
          <p className="text-base font-medium">GEBRÜDER WEISS spol. s r.o. (IČ {GW_ICO})</p>
        </div>

        <table className="w-full text-sm">
          <thead className="text-neutral-500 text-left">
            <tr>
              <th className="py-2">Řádek faktury</th>
              <th className="py-2 text-right">Částka (bez DPH)</th>
            </tr>
          </thead>
          <tbody>
            {parsed.rows.map((r, idx) => {
              const ddmm = r.deliveryDate
                ? `${r.deliveryDate.slice(8, 10)}.${r.deliveryDate.slice(5, 7)}.`
                : "??";
              const label = `${ddmm}${r.prefix}${r.transportNumber}`;
              return (
                <tr key={idx} className={r.issues.length ? "text-red-600" : ""}>
                  <td className="py-2">{label}</td>
                  <td className="py-2 text-right">
                    {r.approvedPrice.toLocaleString("cs-CZ")} Kč
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-neutral-200 font-medium">
            <tr>
              <td className="py-2">Celkem bez DPH</td>
              <td className="py-2 text-right">{totalWithoutVat.toLocaleString("cs-CZ")} Kč</td>
            </tr>
            <tr>
              <td className="py-2">Celkem s DPH</td>
              <td className="py-2 text-right">
                {totalWithVat.toLocaleString("cs-CZ", { maximumFractionDigits: 2 })} Kč
              </td>
            </tr>
          </tfoot>
        </table>

        {parsed.rows.some((r) => r.issues.length) && (
          <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3">
            Chybné řádky (chybí datum nebo cena) jsou označené červeně a budou při vystavení
            vynechány.
          </p>
        )}

        <IssueButton importId={imp.id} issueDate={today} dueOn={dueOn} ico={GW_ICO} />
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Issue tlačítko (client component) — `app/(app)/imports/[id]/IssueButton.tsx`**

```tsx
"use client";

import { useState, useTransition } from "react";
import { issueWeeklyInvoiceAction } from "../actions-issue";

interface Props {
  importId: string;
  issueDate: string;
  dueOn: string;
  ico: string;
}

export function IssueButton({ importId, issueDate, dueOn, ico }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [issueOn, setIssueOn] = useState(issueDate);
  const [duzp, setDuzp] = useState(issueDate);
  const [dueOnState, setDueOn] = useState(dueOn);

  return (
    <div className="space-y-4 border-t border-neutral-200 pt-4">
      <div className="grid grid-cols-3 gap-3 text-sm">
        <label className="space-y-1">
          <span className="text-neutral-500">Datum vystavení</span>
          <input
            type="date"
            value={issueOn}
            onChange={(e) => setIssueOn(e.target.value)}
            className="block w-full border border-neutral-300 rounded-lg px-2 py-1"
          />
        </label>
        <label className="space-y-1">
          <span className="text-neutral-500">DUZP</span>
          <input
            type="date"
            value={duzp}
            onChange={(e) => setDuzp(e.target.value)}
            className="block w-full border border-neutral-300 rounded-lg px-2 py-1"
          />
        </label>
        <label className="space-y-1">
          <span className="text-neutral-500">Splatnost</span>
          <input
            type="date"
            value={dueOnState}
            onChange={(e) => setDueOn(e.target.value)}
            className="block w-full border border-neutral-300 rounded-lg px-2 py-1"
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const fd = new FormData();
            fd.set("importId", importId);
            fd.set("ico", ico);
            fd.set("issueDate", issueOn);
            fd.set("duzp", duzp);
            fd.set("dueOn", dueOnState);
            const res = await issueWeeklyInvoiceAction(fd);
            if (res && !res.ok) setError(res.error);
          })
        }
        className="bg-red-600 text-white rounded-lg px-4 py-2 text-sm
                   hover:bg-red-700 disabled:opacity-50"
      >
        {pending ? "Vystavuji…" : "Vystavit fakturu"}
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Manuálně otestovat**

```bash
npm run dev
```

Z Excel uploadu se redirectneš na `/imports/<id>` — vidíš tabulku řádků, datumy, tlačítko „Vystavit". Tlačítko zatím selže (akce neexistuje) — to vyřešíme v dalším tasku.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(imports): add Excel preview page with rows, totals and date inputs"
```

---

### Task 2.8: Server Action — vystavení týdenní faktury do Fakturoidu

**Files:**
- Create: `app/(app)/imports/actions-issue.ts`
- Create: `lib/fakturoid/ensure-subject.ts`

- [ ] **Step 1: Helper na zajištění subjektu — `lib/fakturoid/ensure-subject.ts`**

```ts
import { FakturoidClient } from "./client";
import { createServerSupabase } from "@/lib/supabase/server";

interface Result {
  fakturoidSubjectId: number;
  customerId: string; // uuid v naší DB
  name: string;
}

export async function ensureSubjectByIco(
  client: FakturoidClient,
  ico: string,
  fallbackName?: string,
): Promise<Result> {
  const supabase = await createServerSupabase();

  // 1) lokální cache?
  const cached = await supabase
    .from("customers")
    .select("id, name, fakturoid_subject_id")
    .eq("ico", ico)
    .maybeSingle();

  if (cached.data?.fakturoid_subject_id) {
    return {
      fakturoidSubjectId: cached.data.fakturoid_subject_id,
      customerId: cached.data.id,
      name: cached.data.name,
    };
  }

  // 2) Fakturoid lookup
  const subjects = await client.findSubjectByIco(ico);
  let subject = subjects[0] ?? null;

  // 3) neexistuje → vytvoř
  if (!subject) {
    subject = await client.createSubject({
      registration_no: ico,
      name: fallbackName,
    });
  }

  // 4) upsert do customers
  const upsert = await supabase
    .from("customers")
    .upsert(
      {
        ico,
        fakturoid_subject_id: subject.id,
        name: subject.name,
        last_synced_at: new Date().toISOString(),
      },
      { onConflict: "ico" },
    )
    .select("id")
    .single();
  if (upsert.error || !upsert.data) {
    throw new Error(`Customer cache upsert failed: ${upsert.error?.message}`);
  }

  return {
    fakturoidSubjectId: subject.id,
    customerId: upsert.data.id,
    name: subject.name,
  };
}
```

- [ ] **Step 2: Issue Server Action — `app/(app)/imports/actions-issue.ts`**

```ts
"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { getFakturoidConfig } from "@/lib/settings/get-settings";
import { FakturoidClient } from "@/lib/fakturoid/client";
import { ensureSubjectByIco } from "@/lib/fakturoid/ensure-subject";
import { buildWeeklyInvoicePayload } from "@/lib/invoices/build-weekly-payload";
import type { ParsedExcel } from "@/lib/excel/parse";

interface Failure {
  ok: false;
  error: string;
}

export async function issueWeeklyInvoiceAction(formData: FormData): Promise<Failure | undefined> {
  const importId = String(formData.get("importId") ?? "");
  const ico = String(formData.get("ico") ?? "");
  const issueDate = String(formData.get("issueDate") ?? "");
  const duzp = String(formData.get("duzp") ?? "");
  const dueOn = String(formData.get("dueOn") ?? "");

  if (!importId || !ico || !issueDate || !duzp || !dueOn) {
    return { ok: false, error: "Chybí povinné pole." };
  }

  const supabase = await createServerSupabase();

  const { data: imp, error: impErr } = await supabase
    .from("imports")
    .select("id, kind, extracted_data, status")
    .eq("id", importId)
    .maybeSingle();
  if (impErr || !imp) return { ok: false, error: "Import nebyl nalezen." };
  if (imp.kind !== "excel") return { ok: false, error: "Tento import není Excel." };
  if (imp.status === "invoiced") return { ok: false, error: "Z tohoto importu už faktura existuje." };

  const parsed = imp.extracted_data as ParsedExcel;
  const validRows = parsed.rows.filter((r) => r.issues.length === 0);
  if (validRows.length === 0) {
    return { ok: false, error: "Žádné validní řádky k vyfakturování." };
  }

  // Fakturoid + subject
  let subject;
  let client: FakturoidClient;
  try {
    const cfg = await getFakturoidConfig();
    client = new FakturoidClient(cfg);
    subject = await ensureSubjectByIco(client, ico, "GEBRÜDER WEISS spol. s r.o.");
  } catch (err) {
    return { ok: false, error: `Fakturoid: ${(err as Error).message}` };
  }

  const payload = buildWeeklyInvoicePayload({
    subjectId: subject.fakturoidSubjectId,
    issueDate,
    duzp,
    dueOn,
    rows: validRows,
  });

  let invoice;
  try {
    invoice = await client.createInvoice(payload);
  } catch (err) {
    await supabase.from("imports").update({ status: "failed" }).eq("id", importId);
    return { ok: false, error: `Fakturoid invoice create: ${(err as Error).message}` };
  }

  // Stáhnout PDF a uložit do Storage
  let pdfPath: string | null = null;
  try {
    const pdfBuffer = Buffer.from(await client.getInvoicePdf(invoice.id));
    const path = `${invoice.number}.pdf`;
    const upload = await supabase.storage
      .from("invoices")
      .upload(path, pdfBuffer, { contentType: "application/pdf", upsert: true });
    if (!upload.error) pdfPath = path;
  } catch {
    // PDF není kritické — fakturu necháme uloženou bez kopie, log v UI
  }

  const totalWithoutVat = validRows.reduce((s, r) => s + r.approvedPrice, 0);
  const totalWithVat = totalWithoutVat * 1.21;

  const { data: invRow, error: invErr } = await supabase
    .from("invoices")
    .insert({
      import_id: importId,
      customer_id: subject.customerId,
      fakturoid_invoice_id: invoice.id,
      fakturoid_number: invoice.number,
      kind: "weekly_aggregate",
      prefix: parsed.rows[0]?.prefix ?? null,
      issue_date: issueDate,
      due_date: dueOn,
      taxable_supply_date: duzp,
      total_without_vat: totalWithoutVat,
      total_with_vat: totalWithVat,
      payload_sent: payload,
      pdf_storage_path: pdfPath,
      status: "issued",
    })
    .select("id")
    .single();

  if (invErr || !invRow) {
    return { ok: false, error: invErr?.message ?? "Insert do invoices selhal." };
  }

  await supabase.from("imports").update({ status: "invoiced" }).eq("id", importId);

  redirect(`/invoices/${invRow.id}`);
}
```

- [ ] **Step 3: Provisorní detail faktury — `app/(app)/invoices/[id]/page.tsx`**

```tsx
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();

  const { data: inv } = await supabase
    .from("invoices")
    .select(
      "id, fakturoid_number, total_without_vat, total_with_vat, issue_date, due_date, taxable_supply_date, status, pdf_storage_path, customer_id, customers(name)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!inv) notFound();

  let pdfUrl: string | null = null;
  if (inv.pdf_storage_path) {
    const { data: signed } = await supabase.storage
      .from("invoices")
      .createSignedUrl(inv.pdf_storage_path, 60 * 5);
    pdfUrl = signed?.signedUrl ?? null;
  }

  const customerName = (inv.customers as { name: string } | null)?.name ?? "—";

  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-semibold text-neutral-900">
        Faktura {inv.fakturoid_number}
      </h1>
      <dl className="bg-white rounded-2xl border border-neutral-200 p-6 grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-neutral-500">Odběratel</dt>
          <dd className="font-medium">{customerName}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Stav</dt>
          <dd className="font-medium">{inv.status}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Vystaveno</dt>
          <dd>{inv.issue_date}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Splatnost</dt>
          <dd>{inv.due_date}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Bez DPH</dt>
          <dd>{Number(inv.total_without_vat).toLocaleString("cs-CZ")} Kč</dd>
        </div>
        <div>
          <dt className="text-neutral-500">S DPH</dt>
          <dd>
            {Number(inv.total_with_vat).toLocaleString("cs-CZ", {
              maximumFractionDigits: 2,
            })}{" "}
            Kč
          </dd>
        </div>
      </dl>

      {pdfUrl ? (
        <iframe src={pdfUrl} className="w-full h-[800px] border rounded-2xl" />
      ) : (
        <p className="text-sm text-neutral-500">PDF kopie zatím není k dispozici.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Test integrace přes manuální smoke**

Pozn.: tahle akce má reálný side-effect (vytvoří fakturu ve Fakturoidu). Pro test:

1. Vytvoř ve Fakturoidu **sandbox / testovací účet** (nebo ujisti se, že klient má).
2. V `settings` tabulce ručně vlož řádek (jen jednou, pro dev) — viz Task 4.x v Plánu 2 pro UI; teď přes SQL:

```sql
insert into public.settings (
  fakturoid_account_slug,
  fakturoid_api_token,
  openai_api_key
) values (
  '<test-slug>',
  '<encrypted_token>',
  '<encrypted_openai_key>'
);
```

Pro encrypted hodnoty si v Node REPL spusť:

```bash
node -e "
const k='<ENCRYPTION_KEY z .env.local>';
const {encryptToken} = require('./lib/crypto/aes.ts');
console.log(encryptToken('<plain Fakturoid token>', k));
"
```

(Poznámka: TS nemůžeš spustit přímo — buď zkompiluj, nebo pro tento smoke použij dočasně hardcoded plaintext token v `getFakturoidConfig` a vrať se před commitem. UI pro Settings přijde v Plánu 2.)

3. Spusť `npm run dev`, nahraj `materialy/Ceny.xlsx`, klikni „Vystavit fakturu".
4. Ověř ve Fakturoidu, že vznikla faktura s 6 řádky (1 hlavička + 5 platných).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(invoices): issue weekly invoice from Excel preview to Fakturoid"
```

---

### Task 2.9: Modal pro detekci duplicit

**Files:**
- Modify: `components/UploadCard.tsx`
- Create: `components/DuplicateModal.tsx`

- [ ] **Step 1: Modal komponenta — `components/DuplicateModal.tsx`**

```tsx
"use client";

interface Props {
  existingImportId: string;
  existingInvoiceNumber: string | null;
  onClose: () => void;
}

export function DuplicateModal({ existingImportId, existingInvoiceNumber, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 max-w-md space-y-4">
        <h3 className="text-lg font-semibold">Soubor už byl jednou nahrán</h3>
        <p className="text-sm text-neutral-700">
          Tento soubor byl zpracován dříve.
          {existingInvoiceNumber
            ? ` Vznikla z něj faktura ${existingInvoiceNumber}.`
            : " Faktura z něj zatím nebyla vystavena."}
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm bg-neutral-100 hover:bg-neutral-200"
          >
            Zavřít
          </button>
          <a
            href={`/imports/${existingImportId}`}
            className="px-4 py-2 rounded-lg text-sm bg-red-600 text-white hover:bg-red-700"
          >
            Otevřít původní
          </a>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update `components/UploadCard.tsx`**

Nahradit obsah:

```tsx
"use client";

import { useState, useTransition } from "react";
import { DuplicateModal } from "./DuplicateModal";

type ActionResult =
  | { ok: true; importId: string }
  | { ok: false; error: string }
  | { ok: "duplicate"; existingImportId: string; existingInvoiceNumber: string | null };

interface Props {
  title: string;
  description: string;
  acceptExtensions: string;
  action: (formData: FormData) => Promise<ActionResult | undefined>;
}

export function UploadCard({ title, description, acceptExtensions, action }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<
    { id: string; number: string | null } | null
  >(null);

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setDuplicate(null);
          const formData = new FormData(e.currentTarget);
          startTransition(async () => {
            const res = await action(formData);
            if (!res) return; // redirect proběhl
            if (res.ok === false) setError(res.error);
            else if (res.ok === "duplicate") {
              setDuplicate({
                id: res.existingImportId,
                number: res.existingInvoiceNumber,
              });
            }
          });
        }}
        className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm space-y-4"
      >
        <header>
          <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
          <p className="text-sm text-neutral-500 mt-1">{description}</p>
        </header>
        <input
          type="file"
          name="file"
          accept={acceptExtensions}
          required
          className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg
                     file:border-0 file:bg-red-600 file:text-white hover:file:bg-red-700
                     file:cursor-pointer"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="bg-neutral-900 text-white rounded-lg px-4 py-2 text-sm
                     hover:bg-neutral-800 disabled:opacity-50"
        >
          {pending ? "Zpracovávám…" : "Nahrát a zpracovat"}
        </button>
      </form>
      {duplicate && (
        <DuplicateModal
          existingImportId={duplicate.id}
          existingInvoiceNumber={duplicate.number}
          onClose={() => setDuplicate(null)}
        />
      )}
    </>
  );
}
```

- [ ] **Step 3: Manuální test**

Nahraj stejný `Ceny.xlsx` podruhé — měl by se zobrazit modal s odkazem na původní import.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(imports): add duplicate file modal with link to existing import"
```

---

### Task 2.10: Vercel deploy + smoke test v produkci

**Files:** žádné nové, jen konfigurace prostředí.

- [ ] **Step 1: Vytvořit Vercel projekt a propojit**

```bash
npm install -g vercel
vercel link
```

(Volby: scope = osobní, project name = `polednik`.)

- [ ] **Step 2: Nastavit env proměnné na Vercelu**

V Vercel dashboardu → Project Settings → Environment Variables, pro `Production`, `Preview`, `Development` přidej:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ENCRYPTION_KEY`

Tytéž hodnoty jako v `.env.local`.

- [ ] **Step 3: Deploy**

```bash
vercel --prod
```

Vercel buildne a vrátí URL (např. `polednik.vercel.app`).

- [ ] **Step 4: Smoke test v produkci**

1. Otevři produkční URL → redirect na `/login`.
2. Přihlas se test účtem (existuje v Supabase).
3. Sidebar OK.
4. `/imports` → upload `Ceny.xlsx` → preview → tlačítko „Vystavit" funguje (vyžaduje Settings naplnění — viz Plán 2; pro tenhle smoke vlož Settings ručně přes SQL).

- [ ] **Step 5: Commit (jen pokud něco v kódu ladíš během deploye)**

```bash
git add -A
git commit -m "chore: deploy to Vercel and verify production smoke"
```

---

## Self-Review

Než inženýr odevzdá tento plán k ručnímu / agentnímu spuštění, je vhodné zkontrolovat:

- **Spec coverage:** Plán pokrývá fáze 0–2 ze specu. Body specu **NE** pokryté tímto plánem (a tedy zbývající pro Plán 2): PDF flow (sekce 6 Flow B), Settings UI, Customers UI, Dashboard, Detail faktury („Otevřít ve Fakturoidu" tlačítko detailu), polling stavů, E2E testy, finální UAT.
- **Placeholdery:** žádné „TBD"/„TODO"/„fill in details" v krocích plánu. Smoke test v Tasku 2.8 step 4 popisuje workaround pro chybějící Settings UI — je to vědomá výjimka, dokud nepřijde Plán 2.
- **Type konzistence:**
  - `ExcelRow` (parser) → používán v `buildWeeklyInvoicePayload` ✓
  - `FakturoidCreateInvoicePayload` (types) → vrací `buildWeeklyInvoicePayload`, přijímá `client.createInvoice` ✓
  - `ParsedExcel` (parser) → v `extracted_data` JSONB sloupce, čtený v `imports/[id]/page.tsx` a `actions-issue.ts` ✓
  - `UploadResult` v `actions.ts` → konzumovaný `UploadCard` jako `ActionResult` (odlišná jména, totožný shape — sjednoceno přes ošetření v UI; ne ideální, ale funkční) — **fix:** přejmenovat lokální `ActionResult` v `UploadCard` na import z `actions.ts`.

**Inline fix pro type konzistenci:**

V `components/UploadCard.tsx` (Task 2.9) nahraď definici `ActionResult` importem ze Server Action souboru. Příklad — místo lokálního `type ActionResult = …`:

```tsx
import type { UploadResult } from "@/app/(app)/imports/actions";
```

a na všechna místa, kde figuruje `ActionResult`, použij `UploadResult`. Dodatečně exportuj `UploadResult` z `actions.ts` (`export type UploadResult = …`). Tím odpadne riziko, že někdo změní shape v jednom místě a v druhém ne.

---

## Plán 2

Po dokončení tohoto plánu (Foundation + Excel flow je production-ready a fakturuje Gebrüder Weiss) následuje **Plán 2 — PDF flow + Dashboard + Polish + UAT**, který napíšu samostatně. Pokrývá:

- Settings UI (Fakturoid token, OpenAI klíč) s šifrovaným uložením přes UI
- Customers UI (seznam, přidat ručně)
- PDF upload → PDF→PNG → OpenAI extrakce
- Editovatelný formulář pro PDF flow + builder pro single-order payload
- Dashboard widgety + tabulka faktur
- Cron job na sync stavů z Fakturoidu
- E2E Playwright testy (Excel happy path, PDF happy path, duplicate detection)
- Finální smoke checklist + UAT s klientem

---

**Konec Plánu 1.**
