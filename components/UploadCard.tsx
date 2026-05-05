"use client";

import { useState, useTransition } from "react";
import { DuplicateModal } from "./DuplicateModal";
import type { UploadResult } from "@/app/(app)/imports/actions";

interface Props {
  title: string;
  description: string;
  acceptExtensions: string;
  action: (formData: FormData) => Promise<UploadResult | undefined>;
}

export function UploadCard({ title, description, acceptExtensions, action }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<
    { id: string; number: string | null } | null
  >(null);

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setDuplicate(null);
          const formData = new FormData(e.currentTarget);
          startTransition(async () => {
            const res = await action(formData);
            if (!res) return; // redirect proběhl
            if (res.ok === false) setError(res.error);
            else if (res.ok === "duplicate") {
              setDuplicate({
                id: res.existingImportId,
                number: res.existingInvoiceNumber,
              });
            }
          });
        }}
        className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm space-y-4"
      >
        <header>
          <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
          <p className="text-sm text-neutral-500 mt-1">{description}</p>
        </header>
        <input
          type="file"
          name="file"
          accept={acceptExtensions}
          required
          className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg
                     file:border-0 file:bg-red-600 file:text-white hover:file:bg-red-700
                     file:cursor-pointer"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="bg-neutral-900 text-white rounded-lg px-4 py-2 text-sm
                     hover:bg-neutral-800 disabled:opacity-50"
        >
          {pending ? "Zpracovávám…" : "Nahrát a zpracovat"}
        </button>
      </form>
      {duplicate && (
        <DuplicateModal
          existingImportId={duplicate.id}
          existingInvoiceNumber={duplicate.number}
          onClose={() => setDuplicate(null)}
        />
      )}
    </>
  );
}
