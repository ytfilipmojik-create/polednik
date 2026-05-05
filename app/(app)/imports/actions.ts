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

export type UploadFailure = { ok: false; error: string };
export type UploadDuplicate = {
  ok: "duplicate";
  existingImportId: string;
  existingInvoiceNumber: string | null;
};
export type UploadResult = UploadFailure | UploadDuplicate;

export async function uploadExcelAction(formData: FormData): Promise<UploadResult | undefined> {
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
    const invoices = existing.invoices;
    const invoiceNumber =
      Array.isArray(invoices) && invoices.length > 0
        ? invoices[0]?.fakturoid_number ?? null
        : null;
    return {
      ok: "duplicate",
      existingImportId: existing.id,
      existingInvoiceNumber: invoiceNumber,
    };
  }

  // Parsování
  let extracted;
  try {
    extracted = await parseCenyXlsx(buffer);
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
      // ParsedExcel je strukturálně Json, ale Supabase Json union ho neunifikuje
      extracted_data: JSON.parse(JSON.stringify(extracted)),
    })
    .select("id")
    .single();
  if (insertErr || !importRow) {
    return { ok: false, error: insertErr?.message ?? "DB insert failed." };
  }

  redirect(`/imports/${importRow.id}`);
}
