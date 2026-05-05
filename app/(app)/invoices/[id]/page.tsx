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
