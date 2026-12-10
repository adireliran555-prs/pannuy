"use client";

import { useState } from "react";
import { formatRelativeHebrew } from "@/lib/utils";
import { CATEGORY_LABELS_SINGULAR } from "@/lib/categories";
import Badge from "@/components/ui/Badge";
import { ACTION, AdminEmpty, AdminTable, TD, TH, TR } from "../_ui";

type Status = "REPORTED" | "VERIFIED" | "DISPUTED";

interface Row {
  id: string;
  supplierName: string;
  supplierPhone: string;
  category: string;
  customerName: string | null;
  customerPhone: string | null;
  matched: boolean;
  referralId: string | null;
  eventDate: string | null;
  amountIls: number;
  commissionIls: number;
  status: Status;
  note: string | null;
  createdAt: string;
}

const STATUS: Record<Status, { label: string; variant: "warning" | "success" | "error" }> = {
  REPORTED: { label: "דווח", variant: "warning" },
  VERIFIED: { label: "אומת", variant: "success" },
  DISPUTED: { label: "במחלוקת", variant: "error" },
};

const ils = (n: number) => `₪${n.toLocaleString("he-IL")}`;

export default function DealsTable({ initialRows }: { initialRows: Row[] }) {
  const [rows, setRows] = useState(initialRows);
  const [busyId, setBusyId] = useState<string | null>(null);

  const setStatus = async (id: string, status: Status) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/deals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) return;
      setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
    } finally {
      setBusyId(null);
    }
  };

  if (rows.length === 0) {
    return <AdminEmpty>אין עסקאות שדווחו עדיין</AdminEmpty>;
  }

  return (
    <AdminTable minWidth="min-w-[900px]">
      <thead>
        <tr>
          <th className={TH}>ספק</th>
          <th className={TH}>לקוח</th>
          <th className={TH}>אירוע</th>
          <th className={TH}>עסקה</th>
          <th className={TH}>עמלה</th>
          <th className={TH}>סטטוס</th>
          <th className={TH}><span className="sr-only">פעולות</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className={TR}>
            <td className={TD}>
              <p className="font-semibold text-text-main">{r.supplierName}</p>
              <p className="text-xs text-text-muted">{CATEGORY_LABELS_SINGULAR[r.category] ?? r.category}</p>
              <p className="text-xs text-text-muted"><span dir="ltr">{r.supplierPhone}</span></p>
            </td>
            <td className={TD}>
              <p className="text-text-main">{r.customerName ?? "—"}</p>
              {r.customerPhone && (
                <p className="text-xs text-text-muted"><span dir="ltr">{r.customerPhone}</span></p>
              )}
              <p className="text-xs text-text-muted">
                {r.matched ? (r.referralId ? "לקוח רשום · הפניה מהאתר" : "לקוח רשום · ללא הפניה") : "לא נמצא במערכת"}
              </p>
            </td>
            <td className={`${TD} whitespace-nowrap text-text-main`}>
              <p><span dir="ltr">{r.eventDate ?? "—"}</span></p>
              <p className="text-xs text-text-muted">דווח {formatRelativeHebrew(new Date(r.createdAt))}</p>
            </td>
            <td className={`${TD} font-semibold text-text-main`}><span dir="ltr">{ils(r.amountIls)}</span></td>
            <td className={`${TD} font-semibold text-success`}><span dir="ltr">{ils(r.commissionIls)}</span></td>
            <td className={TD}>
              <Badge size="sm" variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge>
              {r.note && (
                <p className="mt-1 max-w-[200px] truncate text-xs text-text-muted" title={r.note}>{r.note}</p>
              )}
            </td>
            <td className={TD}>
              <div className="flex justify-end gap-2">
                {r.status !== "VERIFIED" && (
                  <button disabled={busyId === r.id} onClick={() => setStatus(r.id, "VERIFIED")} className={ACTION.success}>
                    אמת
                  </button>
                )}
                {r.status !== "DISPUTED" && (
                  <button disabled={busyId === r.id} onClick={() => setStatus(r.id, "DISPUTED")} className={ACTION.danger}>
                    במחלוקת
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </AdminTable>
  );
}
