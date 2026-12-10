"use client";

import { useState } from "react";
import { cn, formatRelativeHebrew } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import { ACTION, AdminEmpty, AdminTable, TD, TH, TR } from "../_ui";

interface Row {
  id: string;
  name: string;
  phone: string;
  referralCode: string;
  isActive: boolean;
  createdAt: string;
  referredCustomers: number;
  referredSuppliers: number;
  pending: number;
  confirmed: number;
  paid: number;
}

const ils = (n: number) => `₪${n.toLocaleString("he-IL")}`;

export default function AgentsTable({ initialRows }: { initialRows: Row[] }) {
  const [rows, setRows] = useState(initialRows);
  const [busyId, setBusyId] = useState<string | null>(null);

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/agents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) return;
      setRows((rs) =>
        rs.map((r) => {
          if (r.id !== id) return r;
          if ("isActive" in body) return { ...r, isActive: body.isActive as boolean };
          if (body.markPaid) return { ...r, paid: r.paid + r.confirmed, confirmed: 0 };
          return r;
        })
      );
    } finally {
      setBusyId(null);
    }
  };

  if (rows.length === 0) {
    return <AdminEmpty>אין סוכנים עדיין</AdminEmpty>;
  }

  return (
    <AdminTable minWidth="min-w-[900px]">
      <thead>
        <tr>
          <th className={TH}>סוכן</th>
          <th className={TH}>קוד</th>
          <th className={TH}>הפניות</th>
          <th className={TH}>ממתין</th>
          <th className={TH}>לתשלום</th>
          <th className={TH}>שולם</th>
          <th className={TH}>סטטוס</th>
          <th className={TH}><span className="sr-only">פעולות</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className={cn(TR, !r.isActive && "text-text-muted")}>
            <td className={TD}>
              <p className={cn("font-semibold", r.isActive ? "text-text-main" : "text-text-muted")}>{r.name}</p>
              <p className="text-xs text-text-muted"><span dir="ltr">{r.phone}</span></p>
              <p className="text-xs text-text-muted">נרשם {formatRelativeHebrew(new Date(r.createdAt))}</p>
            </td>
            <td className={`${TD} text-xs font-semibold text-text-main`}><span dir="ltr">{r.referralCode}</span></td>
            <td className={`${TD} whitespace-nowrap text-text-main`}>
              {r.referredCustomers} לקוחות · {r.referredSuppliers} ספקים
            </td>
            <td className={`${TD} text-warning`}><span dir="ltr">{ils(r.pending)}</span></td>
            <td className={`${TD} font-semibold text-success`}><span dir="ltr">{ils(r.confirmed)}</span></td>
            <td className={`${TD} text-text-muted`}><span dir="ltr">{ils(r.paid)}</span></td>
            <td className={TD}>
              <Badge size="sm" variant={r.isActive ? "success" : "default"}>
                {r.isActive ? "פעיל" : "מושבת"}
              </Badge>
            </td>
            <td className={TD}>
              <div className="flex justify-end gap-2">
                {r.confirmed > 0 && (
                  <button disabled={busyId === r.id} onClick={() => patch(r.id, { markPaid: true })} className={ACTION.primary}>
                    סמן כשולם
                  </button>
                )}
                <button
                  disabled={busyId === r.id}
                  onClick={() => patch(r.id, { isActive: !r.isActive })}
                  className={r.isActive ? ACTION.danger : ACTION.neutral}
                >
                  {r.isActive ? "השבתה" : "הפעלה"}
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </AdminTable>
  );
}
