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

const opts = {
  subjectId: 1234567,
  issueDate: "2026-04-03",
  duzp: "2026-04-03",
  dueOn: "2026-05-13",
  rows,
};

describe("buildWeeklyInvoicePayload", () => {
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

  it("passes through subject_id and dates", () => {
    const payload = buildWeeklyInvoicePayload(opts);
    expect(payload.subject_id).toBe(1234567);
    expect(payload.issued_on).toBe("2026-04-03");
    expect(payload.taxable_fulfillment_due).toBe("2026-04-03");
    expect(payload.due_on).toBe("2026-05-13");
  });

  it("skips rows with missing date", () => {
    const incomplete: ExcelRow = {
      ...rows[0]!,
      deliveryDate: null,
      issues: ["missing-date"],
    };
    const payload = buildWeeklyInvoicePayload({ ...opts, rows: [...rows, incomplete] });
    // 1 header line + 2 valid rows = 3
    expect(payload.lines).toHaveLength(3);
  });
});
