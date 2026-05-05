import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { IssueButton } from "./IssueButton";
import type { ParsedExcel } from "@/lib/excel/parse";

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

  const parsed = imp.extracted_data as unknown as ParsedExcel;
  const validRows = parsed.rows.filter((r) => r.issues.length === 0);
  const totalWithoutVat = validRows.reduce((s, r) => s + r.approvedPrice, 0);
  const totalWithVat = totalWithoutVat * 1.21;
  const prefix = parsed.rows[0]?.prefix ?? "?";

  // Datumy — defaulty (uživatel může změnit přes formulář)
  const today = new Date().toISOString().slice(0, 10);
  const dueOn = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);

  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Týden {parsed.weekNumber ?? "?"} · prefix {prefix} · {validRows.length} přeprav
        </h1>
        <p className="text-sm text-neutral-500 mt-1">Soubor: {imp.original_filename}</p>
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

        {parsed.rows.some((r) => r.issues.length > 0) && (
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
