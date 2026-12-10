"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard, X } from "lucide-react";
import { ACTION } from "../_ui";

type Status = "PENDING" | "APPROVED" | "PAID" | "REJECTED";

export default function PayoutActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const update = async (next: Status) => {
    setBusy(true);
    const res = await fetch(`/api/admin/payouts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
  };

  // Terminal states: nothing more to do
  if (status === "PAID" || status === "REJECTED") {
    return <span className="text-xs text-text-muted">—</span>;
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {status === "PENDING" && (
        <button
          onClick={() => update("APPROVED")}
          disabled={busy}
          className={ACTION.neutral}
        >
          <Check className="h-3.5 w-3.5" />
          אישור
        </button>
      )}
      <button
        onClick={() => update("PAID")}
        disabled={busy}
        className={ACTION.success}
      >
        <CreditCard className="h-3.5 w-3.5" />
        סימון כשולם
      </button>
      <button
        onClick={() => update("REJECTED")}
        disabled={busy}
        className={ACTION.danger}
      >
        <X className="h-3.5 w-3.5" />
        דחייה
      </button>
    </div>
  );
}
