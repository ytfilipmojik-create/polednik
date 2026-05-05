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

export async function issueWeeklyInvoiceAction(
  formData: FormData,
): Promise<Failure | undefined> {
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
  if (imp.status === "invoiced") {
    return { ok: false, error: "Z tohoto importu už faktura existuje." };
  }

  const parsed = imp.extracted_data as unknown as ParsedExcel;
  const validRows = parsed.rows.filter((r) => r.issues.length === 0);
  if (validRows.length === 0) {
    return { ok: false, error: "Žádné validní řádky k vyfakturování." };
  }

  let subject: { fakturoidSubjectId: number; customerId: string; name: string };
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

  // Stáhnout PDF a uložit do Storage (best-effort)
  let pdfPath: string | null = null;
  try {
    const pdfBuffer = Buffer.from(await client.getInvoicePdf(invoice.id));
    const path = `${invoice.number}.pdf`;
    const upload = await supabase.storage
      .from("invoices")
      .upload(path, pdfBuffer, { contentType: "application/pdf", upsert: true });
    if (!upload.error) pdfPath = path;
  } catch {
    // PDF není kritické — fakturu necháme uloženou bez kopie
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
      payload_sent: JSON.parse(JSON.stringify(payload)),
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
