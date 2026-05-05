import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseCenyXlsx } from "./parse";

const fixture = readFileSync(resolve(__dirname, "../../tests/fixtures/Ceny.xlsx"));

describe("parseCenyXlsx", () => {
  it("extracts the week number", async () => {
    const result = await parseCenyXlsx(fixture);
    expect(result.weekNumber).toBe(15);
  });

  it("extracts all transport rows with prefix=PRA", async () => {
    const result = await parseCenyXlsx(fixture);
    expect(result.rows.length).toBeGreaterThanOrEqual(5);
    for (const row of result.rows) {
      expect(row.prefix).toBe("PRA");
      expect(row.transportNumber).toMatch(/^\d+$/);
    }
  });

  it("normalizes prices to numbers", async () => {
    const result = await parseCenyXlsx(fixture);
    expect(result.rows.length).toBeGreaterThan(0);
    expect(typeof result.rows[0]!.approvedPrice).toBe("number");
    expect(result.rows[0]!.approvedPrice).toBeGreaterThan(0);
  });

  it("normalizes dates to ISO YYYY-MM-DD or null", async () => {
    const result = await parseCenyXlsx(fixture);
    for (const row of result.rows) {
      if (row.deliveryDate !== null) {
        expect(row.deliveryDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("flags rows with missing date or price", async () => {
    const result = await parseCenyXlsx(fixture);
    const incomplete = result.rows.filter((r) => r.issues.length > 0);
    // Z fixture víme: 1 řádek nemá datum (PRA8528150652).
    expect(incomplete.length).toBeGreaterThanOrEqual(1);
    expect(incomplete.some((r) => r.transportNumber === "8528150652")).toBe(true);
  });

  it("returns mixedPrefix=false when all rows share prefix", async () => {
    const result = await parseCenyXlsx(fixture);
    expect(result.mixedPrefix).toBe(false);
  });

  it("returns headerFound=true for a valid Ceny.xlsx", async () => {
    const result = await parseCenyXlsx(fixture);
    expect(result.headerFound).toBe(true);
  });
});
