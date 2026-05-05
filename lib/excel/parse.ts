import ExcelJS from "exceljs";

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

const COL_WEEK = 2;
const COL_DATE = 3;
const COL_TRANSPORT = 4;
const COL_DRIVER = 5;
const COL_KM = 6;
const COL_APPROVED_PRICE = 8;
const COL_NOTE_DOPRAVCE = 9;
const COL_NOTE_GW = 10;

function normalize(value: unknown): string {
  return cellText(value).toLowerCase().replace(/\s+/g, " ").trim();
}

function cellText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("text" in obj && typeof obj.text === "string") return obj.text;
    if ("result" in obj) return cellText(obj.result);
    if ("richText" in obj && Array.isArray(obj.richText)) {
      return obj.richText.map((p: { text: string }) => p.text).join("");
    }
  }
  return String(value);
}

function dateToIso(value: unknown): string | null {
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return null;
}

function parsePrice(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/\s|kč/gi, "").replace(",", ".");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  if (value && typeof value === "object" && "result" in value) {
    return parsePrice((value as { result: unknown }).result);
  }
  return null;
}

function parseTransportCell(raw: string): { prefix: Prefix; transportNumber: string } | null {
  // Formát ze sheetu: "PRA 8528222972", občas bez mezery, příp. "OST 12345"
  const cleaned = raw.replace(/\s+/g, "").toUpperCase();
  const m = cleaned.match(/^(PRA|OST)(\d+)$/);
  if (!m) return null;
  return { prefix: m[1] as Prefix, transportNumber: m[2]! };
}

export async function parseCenyXlsx(input: Buffer | Uint8Array): Promise<ParsedExcel> {
  const workbook = new ExcelJS.Workbook();
  // exceljs declares `load(buffer: Buffer)` (their typings, @types/node@14)
  // which collides with @types/node@20's resizable Buffer<ArrayBufferLike>.
  // Runtime accepts any Uint8Array so we silence the structural mismatch.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(input as any);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { weekNumber: null, rows: [], mixedPrefix: false, headerFound: false };
  }

  let headerRowNumber: number | null = null;
  let weekNumber: number | null = null;
  const rows: ExcelRow[] = [];
  const seenPrefixes = new Set<Prefix>();

  // 1) Najdi header řádek (v reálných souborech kolísá, takže matchujeme na tokeny)
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (headerRowNumber !== null) return;
    const concat = row.values
      ? (row.values as unknown[]).map(normalize).join(" ")
      : "";
    if (HEADER_TOKENS.every((tok) => concat.includes(tok))) {
      headerRowNumber = rowNumber;
    }
  });

  if (headerRowNumber === null) {
    return { weekNumber: null, rows: [], mixedPrefix: false, headerFound: false };
  }

  // 2) První řádek pod headerem typicky obsahuje číslo týdne v COL_WEEK
  const weekRow = sheet.getRow(headerRowNumber + 1);
  const weekValue = weekRow.getCell(COL_WEEK).value;
  if (typeof weekValue === "number") {
    weekNumber = weekValue;
  } else if (typeof weekValue === "string") {
    const n = Number(weekValue.trim());
    if (Number.isFinite(n)) weekNumber = n;
  }

  // 3) Každý další neprázdný řádek se snažíme pochopit jako data
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber <= headerRowNumber!) return;

    const transportRaw = cellText(row.getCell(COL_TRANSPORT).value);
    if (!transportRaw.trim()) return;

    const parsed = parseTransportCell(transportRaw);
    if (!parsed) return;

    seenPrefixes.add(parsed.prefix);

    const issues: string[] = [];
    const date = dateToIso(row.getCell(COL_DATE).value);
    if (date === null) issues.push("missing-date");

    const km = (() => {
      const v = row.getCell(COL_KM).value;
      return typeof v === "number" && Number.isFinite(v) ? v : null;
    })();

    const priceParsed = parsePrice(row.getCell(COL_APPROVED_PRICE).value);
    if (priceParsed === null) issues.push("missing-price");
    const approvedPrice = priceParsed ?? 0;

    const driverRaw = cellText(row.getCell(COL_DRIVER).value).trim();
    const driverName = driverRaw === "" ? null : driverRaw;

    const noteParts = [
      cellText(row.getCell(COL_NOTE_DOPRAVCE).value).trim(),
      cellText(row.getCell(COL_NOTE_GW).value).trim(),
    ].filter((p) => p !== "");
    const note = noteParts.length === 0 ? null : noteParts.join(" · ");

    rows.push({
      deliveryDate: date,
      prefix: parsed.prefix,
      transportNumber: parsed.transportNumber,
      driverName,
      km,
      approvedPrice,
      note,
      issues,
    });
  });

  return {
    weekNumber,
    rows,
    mixedPrefix: seenPrefixes.size > 1,
    headerFound: true,
  };
}
