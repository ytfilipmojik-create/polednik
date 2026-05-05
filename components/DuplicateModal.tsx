"use client";

interface Props {
  existingImportId: string;
  existingInvoiceNumber: string | null;
  onClose: () => void;
}

export function DuplicateModal({ existingImportId, existingInvoiceNumber, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 max-w-md space-y-4">
        <h3 className="text-lg font-semibold">Soubor už byl jednou nahrán</h3>
        <p className="text-sm text-neutral-700">
          Tento soubor byl zpracován dříve.
          {existingInvoiceNumber
            ? ` Vznikla z něj faktura ${existingInvoiceNumber}.`
            : " Faktura z něj zatím nebyla vystavena."}
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm bg-neutral-100 hover:bg-neutral-200"
          >
            Zavřít
          </button>
          <a
            href={`/imports/${existingImportId}`}
            className="px-4 py-2 rounded-lg text-sm bg-red-600 text-white hover:bg-red-700"
          >
            Otevřít původní
          </a>
        </div>
      </div>
    </div>
  );
}
