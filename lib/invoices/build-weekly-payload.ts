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
  const parts = iso.split("-");
  const m = parts[1] ?? "";
  const d = parts[2] ?? "";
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
