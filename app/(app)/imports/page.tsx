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
