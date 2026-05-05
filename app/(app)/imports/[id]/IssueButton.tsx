"use client";

import { useState, useTransition } from "react";
import { issueWeeklyInvoiceAction } from "../actions-issue";

interface Props {
  importId: string;
  issueDate: string;
  dueOn: string;
  ico: string;
}

export function IssueButton({ importId, issueDate, dueOn, ico }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [issueOn, setIssueOn] = useState(issueDate);
  const [duzp, setDuzp] = useState(issueDate);
  const [dueOnState, setDueOn] = useState(dueOn);

  return (
    <div className="space-y-4 border-t border-neutral-200 pt-4">
      <div className="grid grid-cols-3 gap-3 text-sm">
        <label className="space-y-1">
          <span className="text-neutral-500">Datum vystavení</span>
          <input
            type="date"
            value={issueOn}
            onChange={(e) => setIssueOn(e.target.value)}
            className="block w-full border border-neutral-300 rounded-lg px-2 py-1"
          />
        </label>
        <label className="space-y-1">
          <span className="text-neutral-500">DUZP</span>
          <input
            type="date"
            value={duzp}
            onChange={(e) => setDuzp(e.target.value)}
            className="block w-full border border-neutral-300 rounded-lg px-2 py-1"
          />
        </label>
        <label className="space-y-1">
          <span className="text-neutral-500">Splatnost</span>
          <input
            type="date"
            value={dueOnState}
            onChange={(e) => setDueOn(e.target.value)}
            className="block w-full border border-neutral-300 rounded-lg px-2 py-1"
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const fd = new FormData();
            fd.set("importId", importId);
            fd.set("ico", ico);
            fd.set("issueDate", issueOn);
            fd.set("duzp", duzp);
            fd.set("dueOn", dueOnState);
            const res = await issueWeeklyInvoiceAction(fd);
            if (res && !res.ok) setError(res.error);
          })
        }
        className="bg-red-600 text-white rounded-lg px-4 py-2 text-sm
                   hover:bg-red-700 disabled:opacity-50"
      >
        {pending ? "Vystavuji…" : "Vystavit fakturu"}
      </button>
    </div>
  );
}
