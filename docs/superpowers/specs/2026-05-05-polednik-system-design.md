# Interní fakturační systém — Design

**Datum:** 2026-05-05
**Klient:** ALMATRANS s.r.o. (Ostrava-Hrabová), autodoprava
**Stav:** Schváleno (brainstorming dokončen)

---

## 1. Cíl projektu

Nahradit ruční práci asistentky v kanceláři. Klient dnes:

1. Dostává od velkého odběratele (Gebrüder Weiss) Excel se schválenými cenami za přepravy v daném týdnu, ručně z toho vystavuje 1 souhrnnou týdenní fakturu.
2. Dostává od menších odběratelů PDF objednávky přepravy, ručně vystavuje fakturu na 1 přepravu.

Cílem je tyhle dvě činnosti zautomatizovat tak, aby z nahraného souboru vznikla faktura ve Fakturoidu na 1–2 kliknutí. Asistentka po projektu odchází, aplikaci bude obsluhovat sám klient.

## 2. Rozsah MVP

**V scope:**

- Webová aplikace s loginem, hostovaná na Vercel + Supabase.
- Single-tenant, **1 uživatelský účet** (klient).
- **Scénář A — týdenní souhrn (Excel):** import `Ceny.xlsx` → preview → vystavení do Fakturoidu.
- **Scénář B — jednorázová faktura z PDF objednávky:** OCR přes OpenAI → editovatelný formulář → vystavení do Fakturoidu.
- Dashboard s přehledem vystavených faktur (stav z Fakturoidu).
- Archivace nahraných souborů a kopií PDF faktur v Supabase Storage.
- Šifrované uložení API tokenů (Fakturoid, OpenAI).

**Mimo scope MVP (later):**

- Integrace se Seznam Mailem (uložení do konceptů). V architektuře rezervovaný integrační bod, žádná implementace.
- Modul autoservis / pneuservis (stejný klient, jiný proces — řeší se později samostatným spec dokumentem).
- Multi-tenant. Schéma je single-tenant, ale připravené pro pozdější přechod (přidáním sloupce `company_id`).
- Webhooks z Fakturoidu — MVP používá polling (cron 1× denně).
- Vlastní ARES klient — Fakturoid `subjects` endpoint sám tahá z ARES.
- Hromadný import multi-page PDF jako N objednávek.

## 3. Stěžejní vstupy a výstupy

### Vstupy

- **`Ceny.xlsx`** — Excel od Gebrüder Weiss. 1 soubor = 1 týden. Sloupce: č. týdne, datum závozu, číslo přepravy (`PRA xxxxxxxxxx` nebo `OST xxxxxxxxxx`), řidič, počet km, návrh ceny, **schválená cena**, info dopravce, info od GW. Číslo týdne je samostatná buňka pod hlavičkou.
- **PDF objednávky** — typicky 1–2stránkové scany od menších odběratelů (Spedition Feico, OD Trans, …). Ne strojový text. Klient dostává pouze samotnou objednávku (ne kompletní balíček po vykládce).

### Výstupy

- **Faktura ve Fakturoidu** vystavená přes API. Číslo přiděluje Fakturoid (řada `26####`).
- **Kopie PDF faktury** v Supabase Storage (rychlý náhled bez Fakturoid roundtripu).
- **Záznam o importu i faktuře** v Postgres pro audit.

### Vzorové faktury (referenční výstupy)

- `materialy/VF-2600101.pdf` — malá faktura (Feico, na základě objednávky 401P007415, 16 000 Kč, splatnost 60 dní, DUZP = datum nakládky 10.04).
- `materialy/VF-2600109.pdf` — malá faktura (OD Trans, na základě 361/2026, 11 000 Kč, splatnost 60 dní, DUZP = datum vykládky 15.04).
- `materialy/VF-2600123.pdf` — velká týdenní faktura (Gebrüder Weiss, 5 OST řádků 01.04.–02.04., celkem 42 700 Kč, splatnost 40 dní, DUZP = datum vystavení 03.04).

## 4. Architektura

### Stack

- **Frontend & backend:** Next.js (App Router) + Tailwind CSS, Server Actions / API routes. Deploy na **Vercel**.
- **DB + Auth + Storage:** **Supabase** (Postgres, Supabase Auth, Storage buckets).
- **OCR / extrakce:** OpenAI API, model `gpt-4o`, structured outputs (json_schema, strict mode).
- **Fakturace:** Fakturoid API v3 (klient má účet a profil připravený).
- **Logo:** `materialy/logo_ALMATRANS_pozitiv.jpg` použité v UI hlavičce. Logo na fakturách spravuje Fakturoid (klient má v profilu).

### Vrstvy

```
┌─────────────────────────────────────────┐
│  Browser (klient)                       │
│  Next.js UI (App Router, Tailwind)      │
└──────────────┬──────────────────────────┘
               │ HTTPS
┌──────────────▼──────────────────────────┐
│  Vercel — Next.js Server                │
│  • Server Actions / API routes          │
│  • Excel parser (xlsx)                  │
│  • PDF→image převod                     │
│  • OpenAI vision call                   │
│  • Fakturoid API klient                 │
└──────────────┬──────────────────────────┘
               │
       ┌───────┴───────┐
       ▼               ▼
┌────────────┐  ┌──────────────┐
│ Supabase   │  │ Externí API  │
│ Postgres   │  │ • Fakturoid  │
│ Auth       │  │ • OpenAI     │
│ Storage    │  │              │
└────────────┘  └──────────────┘
```

### Moduly

| Modul | Odpovědnost |
|---|---|
| `auth/` | Supabase Auth login (1 účet, e-mail + heslo) |
| `lib/excel/` | Parse `Ceny.xlsx`, validace, extrakce řádků |
| `lib/pdf/` | PDF → PNG (200 DPI) |
| `lib/openai/` | Vision call s json_schema, strict |
| `lib/fakturoid/` | Subjects + Invoices klient, retries, rate limit |
| `lib/crypto/` | AES-GCM šifrování tokenů v DB |
| `app/(app)/imports/` | UI flow pro upload + preview |
| `app/(app)/invoices/` | Detail vystavené faktury, PDF náhled |
| `app/(app)/customers/` | Cache odběratelů z Fakturoidu, výchozí splatnosti |
| `app/(app)/settings/` | Konfigurace (tokeny, šablony, mapování PRA/OST) |
| `app/(app)/dashboard/` | Přehled, widgety, polling stavu z Fakturoidu |
| `app/api/cron/sync-invoices/` | Denní polling stavu faktur |

Každý modul má vlastní složku, vlastní typy, vlastní testy. Komunikace přes typed exporty, ne přes globální stav.

## 5. Datový model (Postgres)

### `settings` (singleton, 1 řádek)

| Sloupec | Typ | Pozn. |
|---|---|---|
| `id` | uuid pk | |
| `fakturoid_account_slug` | text | |
| `fakturoid_api_token` | text | šifrovaně (AES-GCM) |
| `openai_api_key` | text | šifrovaně |
| `default_invoice_text` | text | šablona pro tělo PDF faktur |
| `pra_email_recipients` | text[] | pro budoucí Seznam draft |
| `ost_email_recipients` | text[] | pro budoucí Seznam draft |
| `updated_at` | timestamptz | |

### `customers` (cache nad Fakturoid subjects)

| Sloupec | Typ | Pozn. |
|---|---|---|
| `id` | uuid pk | |
| `ico` | text unique | |
| `fakturoid_subject_id` | bigint unique | |
| `name` | text | cached z Fakturoidu |
| `default_due_days` | int | typicky 40 (G.W.) nebo 60 (malé) |
| `default_invoice_template` | text | `'big'` nebo `'small'` |
| `notes` | text | |
| `last_synced_at` | timestamptz | |
| `created_at` | timestamptz | |

### `imports` (každé nahrání souboru)

| Sloupec | Typ | Pozn. |
|---|---|---|
| `id` | uuid pk | |
| `kind` | text | `'excel' \| 'pdf_order'` |
| `original_filename` | text | |
| `storage_path` | text | bucket `inputs` |
| `file_hash` | text | sha256, detekce duplicit |
| `status` | text | `'pending' \| 'extracted' \| 'invoiced' \| 'failed'` |
| `extracted_data` | jsonb | výstup parseru/OCR |
| `extraction_error` | text nullable | |
| `created_at` | timestamptz | |
| `created_by` | uuid → auth.users | |

### `invoices` (vystavené faktury)

| Sloupec | Typ | Pozn. |
|---|---|---|
| `id` | uuid pk | |
| `import_id` | uuid → imports.id | |
| `customer_id` | uuid → customers.id | |
| `fakturoid_invoice_id` | bigint unique | |
| `fakturoid_number` | text | např. `'2600124'` |
| `kind` | text | `'weekly_aggregate' \| 'single_order'` |
| `prefix` | text nullable | `'PRA' \| 'OST'` |
| `issue_date` | date | |
| `due_date` | date | |
| `taxable_supply_date` | date | DUZP |
| `total_without_vat` | numeric(12,2) | |
| `total_with_vat` | numeric(12,2) | |
| `payload_sent` | jsonb | snímek dat poslaných do Fakturoidu |
| `pdf_storage_path` | text | bucket `invoices` |
| `status` | text | `'issued' \| 'sent' \| 'paid' \| 'overdue'` |
| `created_at` | timestamptz | |

### Storage buckets

| Bucket | Obsah | Přístup |
|---|---|---|
| `inputs` | Originály Excel + PDF objednávky | privátní, signed URL (5 min) |
| `invoices` | Kopie PDF faktur stažené z Fakturoidu | privátní, signed URL (5 min) |
| `branding` | Logo `alma_trans.jpg` pro UI | veřejný, immutable |

### Co tu vědomě **není**

- Tabulka `invoice_lines` — řádky jsou v `invoices.payload_sent` (JSONB) jako snapshot.
- Tabulka uživatelů — Supabase Auth spravuje sám.
- `email_drafts` — vznikne až s implementací Seznam integrace.

### Migrace

Spravované přes **Supabase migrations** (`supabase/migrations/*.sql`), commitnuté v repu. Žádné ruční změny v UI Supabase.

### RLS

Single-tenant: na všech tabulkách policy `auth.uid() IS NOT NULL`. Při přechodu na multi-tenant se přepne na `company_id = (SELECT company_id FROM members WHERE user_id = auth.uid())`.

## 6. UX flow

### Flow A — Excel (Gebrüder Weiss, týdenní)

1. Drag & drop / file picker → `Ceny.xlsx`.
2. Upload do bucketu `inputs`, vznikne `imports` (kind=`excel`, status=`pending`).
3. Server: parser.
   - Otevře sheet, najde header (řádek se sloupci „datum závozu / číslo přepravy / schválená cena").
   - Vytáhne číslo týdne (samostatná buňka).
   - Iteruje řádky, extrahuje datum, prefix, číslo (bez mezer), schválenou cenu.
   - Validuje: stejný prefix napříč řádky.
4. Server: vyhledá odběratele dle IČO ve Fakturoidu (cache → API).
5. UI: PREVIEW.
   - Hlavička: „Týden N · prefix PRA/OST · X přeprav · Y Kč".
   - Odběratel z Fakturoidu (možnost změnit).
   - Datum vystavení (default dnes), DUZP (default = vystavení), splatnost (default = vystavení + `default_due_days`).
   - Tabulka řádků faktury — formát `DD.MM.<PREFIX><cislo bez mezery>` | částka.
   - Validace problémů u řádků (chybí datum, atypická cena, …).
   - Tlačítka: **Vystavit fakturu** (primary) · Vyřadit chybné řádky · Zrušit.
6. Klik „Vystavit":
   - `POST /invoices` → Fakturoid přidělí číslo `2600xxx`.
   - `GET /invoices/{id}/download.pdf` → uložit do bucketu `invoices`.
   - Vznikne `invoices` řádek (status=`issued`), `imports.status=invoiced`.
7. Redirect na detail faktury.

### Flow B — PDF objednávka (malé firmy, 1–2 strany)

1. Drag & drop → PDF.
2. Upload, vznikne `imports` (kind=`pdf_order`).
3. Server:
   - PDF → PNG (200 DPI, jeden obrázek za stránku).
   - OpenAI vision call s pevným json_schema (viz integrace).
   - Fakturoid `subjects` lookup dle IČO; při neexistenci `POST /subjects` (Fakturoid sám doplní z ARES) a uložit do `customers` cache.
4. UI: FORMULÁŘ vedle náhledu budoucí faktury.
   - Editovatelná pole: odběratel (lookup), IČO, číslo objednávky, datum nakládky, datum vykládky, cena bez DPH, splatnost (dní).
   - Chybějící klíčová pole označena červeně, „Vystavit" disabled.
   - DUZP default = datum vykládky (fallback nakládka).
   - Splatnost default = vystavení + `splatnost_dni` z OCR (jinak `default_due_days` odběratele).
5. Klik „Vystavit" → stejně jako Flow A.

### Detail faktury

- Číslo, odběratel, částka, datumy.
- Tlačítka: **Otevřít ve Fakturoidu** · **Stáhnout PDF**.
- iframe / embed PDF (Supabase signed URL).
- Odkaz na zdrojový soubor (Excel / PDF) ke stažení.
- Disabled tlačítko **+ Vytvořit koncept v Maily** (later).

### Dashboard

- Widgety: po splatnosti (počet, suma) · splatné <7 dní (počet, suma) · vystaveno tento měsíc.
- Tabulka posledních faktur s paginací.
- Globální tlačítka: **Nahrát Excel** · **Nahrát PDF objednávku**.

### Společná pravidla

- **Detekce duplicit** přes `imports.file_hash` před zpracováním. Modal: „Tento soubor už byl zpracován na fakturu N. Zpracovat znovu?".
- **Selhání OCR** → formulář s prázdnými / červeně označenými poli, „Vystavit" disabled.
- **Selhání Fakturoidu** → `imports.status=failed`, error v UI, tlačítko „Zkusit znovu".
- **Nezvratné akce** vždy za explicitním klikem na primary tlačítko po náhledu.

## 7. Pravidla pro datum vystavení / DUZP / splatnost

| Scénář | Datum vystavení | DUZP | Splatnost |
|---|---|---|---|
| Týdenní (Excel) | dnes (přepisovatelné) | = vystavení | vystavení + 40 (default G.W.) |
| Z PDF objednávky | dnes (přepisovatelné) | datum vykládky (fallback nakládka) z OCR | vystavení + `splatnost_dni` z OCR (jinak 60) |

Veškeré hodnoty v UI náhledu editovatelné před kliknutím Vystavit.

## 8. Integrace

### 8.1 Fakturoid API v3

- Base URL: `https://app.fakturoid.cz/api/v3/accounts/{slug}/`.
- Auth: Bearer token z Fakturoid Personal Access Tokens (uloženo šifrovaně v `settings`).
- Rate limit: ~60 req/min. Wrapper s exponential backoff na 429/5xx (3 pokusy: 1s, 3s, 10s).

| Akce | Endpoint |
|---|---|
| Najít subjekt podle IČO | `GET /subjects?registration_no=<ico>` |
| Založit subjekt | `POST /subjects { registration_no }` (Fakturoid doplní z ARES) |
| Vystavit fakturu | `POST /invoices` (payload níže) |
| Stáhnout PDF | `GET /invoices/{id}/download.pdf` |
| Stav faktury | `GET /invoices/{id}` (cron 1× denně) |

**Payload — týdenní faktura (Excel scénář):**

```json
{
  "subject_id": 1234567,
  "issued_on": "2026-05-05",
  "taxable_fulfillment_due": "2026-05-05",
  "due_on": "2026-06-14",
  "lines": [
    { "name": "Vnitrostátní přepravy", "quantity": 1, "unit_price": "0", "vat_rate": 21 },
    { "name": "07.04.PRA8528222972", "quantity": 1, "unit_price": "11500", "vat_rate": 21 },
    { "name": "09.04.PRA8530520157", "quantity": 1, "unit_price": "11250", "vat_rate": 21 }
  ]
}
```

**Payload — z PDF objednávky:**

```json
{
  "subject_id": 7654321,
  "issued_on": "2026-04-13",
  "taxable_fulfillment_due": "2026-04-10",
  "due_on": "2026-06-12",
  "lines": [
    { "name": "Vaše objednávka č. 401P007415", "quantity": 1, "unit_price": "0", "vat_rate": 21 },
    { "name": "Na základě Vaší objednávky ze dne 10.04.2026, Vám fakturujeme za dopravu zboží, přepravné ve výši.", "quantity": 1, "unit_price": "16000", "vat_rate": 21 }
  ]
}
```

Číslo z `response.number` ukládáme do `invoices.fakturoid_number`.

### 8.2 OpenAI API

- Model: `gpt-4o`. Důvod: přesnost na skenovaných CZ dokumentech, strukturované výstupy v 1 volání.
- Endpoint: `POST /v1/chat/completions`.
- Vstup: 1–2 PNG (200 DPI) z PDF objednávky.
- Výstup: pevný `json_schema` (strict mode).

Pole schématu (všechna nullable):

- `odberatel_ico`, `odberatel_name`
- `cislo_objednavky`
- `datum_nakladky`, `datum_vykladky` (ISO)
- `cena_bez_dph` (number), `mena` (`CZK | EUR | null`)
- `splatnost_dni` (int)
- `kontakt_email`
- `poznamka`

Náklady ~0,03 USD / objednávka.

### 8.3 Excel parser

Knihovna `xlsx` (npm), server-side.

1. První sheet.
2. Najdi řádek headeru obsahující všechny tři: „datum závozu", „číslo přepravy", „schválená cena".
3. Číslo týdne = první nenull buňka v levém sloupci pod headerem.
4. Iteruj datové řádky:
   - `datum` → `YYYY-MM-DD` nebo null.
   - `prefix` = první 3 znaky čísla přepravy.
   - `cislo_clean` = číslo přepravy bez mezer.
   - `schvalena_cena` = number.
5. Validace: všechny řádky stejný prefix; jinak warning + možnost rozdělit.

### 8.4 PDF → PNG

Knihovna `pdf-to-png-converter` (npm) nebo `pdfjs-dist` + canvas. 200 DPI. Vstup: Buffer ze Storage. Výstup: pole base64 PNG → přímo do OpenAI.

### 8.5 Ošetření chyb

| Chyba | Reakce |
|---|---|
| Fakturoid 401 | UI: „Token neplatný. Zkontroluj v Nastavení." |
| Fakturoid 422 (validace) | UI: zobraz konkrétní pole, opravit a znova |
| Fakturoid 5xx / network | Retry 3× (1s, 3s, 10s), pak `imports.failed` + tlačítko „Zkusit znovu" |
| OpenAI 429 | Retry s `Retry-After` |
| OpenAI null v IČO/ceně | UI formulář s červeně označenými poli, „Vystavit" disabled |
| Excel: žádný validní řádek | Toast „Tabulka neobsahuje žádné použitelné řádky." |
| Excel: mix PRA/OST | UI: rozdělit ručně nebo nahrát zvlášť |
| Duplicitní upload | Modal před zpracováním |

## 9. Bezpečnost

- **Tokeny v DB šifrované AES-GCM**, klíč v Vercel env var `ENCRYPTION_KEY`.
- **Supabase RLS** na všech tabulkách (single-tenant policy).
- **Storage signed URLs** s 5min expirací; žádný veřejný přístup k `inputs` ani `invoices` bucketům.
- **Rate limiting** na login a API routes (např. `@upstash/ratelimit` přes Vercel KV).
- **CSRF**: Server Actions Next.js mají vestavěnou ochranu.
- **Logy**: Vercel + Supabase logy, žádné ukládání plaintext tokenů ani citlivých polí v aplikačních logech.

## 10. Testy a kvalita

### Vrstvy testů

- **Unit (vitest):** Excel parser nad `Ceny.xlsx`, payload builder, file hash, prefix detection, validátory.
- **Integration (vitest + MSW):** Fakturoid klient, OpenAI klient s zachycenou ukázkovou odpovědí.
- **E2E (Playwright):** 2–3 happy path scénáře (Excel → preview → vystavit; PDF → formulář → vystavit; duplicitní upload modal).

### Fixtures z `materialy/`

- `Ceny.xlsx` → očekávaný parser výstup (snapshot JSON).
- `Feico.pdf`, `OD.pdf` → očekávaný OCR JSON (zaznamenaný z reálného volání, fixovaný).
- `VF-2600101.pdf`, `VF-2600109.pdf`, `VF-2600123.pdf` → vzory pro manuální vizuální regresi.

### CI

GitHub Actions: na push `lint + unit + integration`. Na PR proti `main` navíc Playwright headless Chromium.

### Smoke test před releasem

Checklist v `docs/smoke-test.md`:

1. Login.
2. Upload `Ceny.xlsx` → preview má 6 řádků, prefix PRA, total 53 750 Kč.
3. Vystavit → faktura založena ve Fakturoid sandbox accountu.
4. Upload `Feico.pdf` → IČO 60734426, č. 401P007415, cena 16 000 Kč.
5. Vystavit → výstup odpovídá vzoru `VF-2600101`.

## 11. Plán nasazení

| Fáze | Obsah | Odhad |
|---|---|---|
| 0 Setup | Repo, Next.js, Supabase, Vercel, env, Auth | 1 d |
| 1 Schéma & login | Migrace, login, kostra dashboardu | 1 d |
| 2 Excel flow | Parser, preview, Fakturoid invoice POST, PDF kopie | 2 d |
| 3 PDF flow | PDF→PNG, OpenAI extrakce, formulář, vystavení | 2 d |
| 4 Odběratelé & nastavení | Subjects cache, settings UI, šifrování tokenů | 1 d |
| 5 Dashboard & stavy | Polling Fakturoidu, widgety, tabulka | 1 d |
| 6 Detail & odběratelé view | PDF náhled, historie | 0,5 d |
| 7 Polish & E2E testy | Validace, error handling, Playwright | 1 d |
| 8 UAT & deploy | Smoke test s klientem, oprava | 0,5–1 d |
| **MVP celkem** | | **~10 dní** |

**Later (mimo MVP):**

- Seznam koncepty (IMAP draft writer) — 1 den.
- Modul autoservis / pneuservis — vlastní spec.

## 12. Náklady (orientačně)

| Služba | Tarif | Kč/Měs orientačně |
|---|---|---|
| Vercel | Hobby / Pro | 0 / 20 USD |
| Supabase | Free / Pro | 0 / 25 USD |
| OpenAI | gpt-4o, ~100 PDF/měs | 3–5 USD |
| Fakturoid | klient platí samostatně | — |
| Doména | volitelně | 5–10 USD/rok |

## 13. Repo struktura

```
polednik/
├── app/
│   ├── (auth)/login/
│   ├── (app)/
│   │   ├── dashboard/
│   │   ├── imports/[id]/
│   │   ├── invoices/[id]/
│   │   ├── customers/
│   │   └── settings/
│   └── api/cron/sync-invoices/
├── lib/
│   ├── fakturoid/
│   ├── openai/
│   ├── excel/
│   ├── pdf/
│   ├── crypto/
│   └── supabase/
├── components/
├── supabase/migrations/
├── tests/{fixtures,unit,integration,e2e}/
└── docs/{specs,smoke-test.md}
```

## 14. Otevřené body, které řeší další spec / fáze

- **Seznam Mail koncepty.** Až klient řekne, jak má vypadat tělo e-mailu, naskočí samostatný spec.
- **Autoservis / pneuservis.** Samostatný spec, jiný proces.
- **Multi-tenant.** Aktuálně připraveno schématem, ale aktivuje se až na požadavek (např. nabídnutí jiným dopravcům).

---

**Konec spec dokumentu.**
