"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, ExternalLink, FileSearch } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminEmpty, AdminTable, FIELD, TD, TH, TR } from "../_ui";

interface Row {
  id: string;
  status: string;
  channel: string;
  followUpCount: number;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  supplierName: string;
  supplierSlug: string;
  hasMeeting: boolean;
  adminNotes: string;
  customerId: string;
  supplierId: string;
}

const STATUS_OPTIONS = [
  "NEW",
  "AWAITING_REPLY",
  "CONNECTED",
  "NO_ANSWER",
  "CONVERTED",
  "LOST",
] as const;

const STATUS_LABEL: Record<string, string> = {
  NEW: "חדש",
  AWAITING_REPLY: "ממתין לתשובה",
  CONNECTED: "נוצר קשר",
  NO_ANSWER: "אין מענה, להתקשר",
  CONVERTED: "הומר להזמנה",
  LOST: "לא הבשיל",
};

const STATUS_COLOR: Record<string, string> = {
  NEW: "bg-[#EEF2F6] text-[#3B546E] border-[#3B546E]/15",
  AWAITING_REPLY: "bg-warning-light text-warning border-warning/25",
  CONNECTED: "bg-success-light text-success border-success/20",
  NO_ANSWER: "bg-danger-light text-danger border-danger/25",
  CONVERTED: "bg-primary-wash text-primary-dark border-primary/30",
  LOST: "bg-[#F3EEE7] text-text-muted border-border",
};

const CHANNEL_LABEL: Record<string, string> = {
  IN_APP: "באתר",
  WHATSAPP: "וואטסאפ",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("he-IL", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

export default function ReferralsTable({ initialRows }: { initialRows: Row[] }) {
  const [rows, setRows] = useState(initialRows);
  const [savingId, setSavingId] = useState<string | null>(null);

  const patch = async (id: string, data: { status?: string; adminNotes?: string }) => {
    setSavingId(id);
    try {
      await fetch(`/api/admin/referrals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } finally {
      setSavingId(null);
    }
  };

  const onStatusChange = (id: string, status: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    patch(id, { status });
  };

  const onNotesChange = (id: string, adminNotes: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, adminNotes } : r)));
  };

  if (rows.length === 0) {
    return <AdminEmpty>עדיין אין הפניות.</AdminEmpty>;
  }

  return (
    <AdminTable minWidth="min-w-[1000px]">
      <thead>
        <tr>
          <th className={TH}>לקוח</th>
          <th className={TH}>ספק</th>
          <th className={TH}>ערוץ</th>
          <th className={TH}>סטטוס</th>
          <th className={TH}>תזכורות</th>
          <th className={TH}>תאריך</th>
          <th className={TH}>הערות</th>
          <th className={TH}>ראיות</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className={cn(TR, savingId === r.id && "opacity-60")}>
            <td className={TD}>
              <div className="font-semibold text-text-main">{r.customerName}</div>
              {r.customerPhone && (
                <a
                  href={`tel:${r.customerPhone}`}
                  className="mt-0.5 inline-flex min-h-11 sm:min-h-7 items-center gap-1 text-xs font-semibold text-primary-strong hover:text-primary-dark"
                >
                  <Phone className="h-3 w-3" />
                  <span dir="ltr">{r.customerPhone}</span>
                </a>
              )}
            </td>
            <td className={TD}>
              {r.supplierSlug ? (
                <a
                  href={`/suppliers/${r.supplierSlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-text-main hover:text-primary-strong"
                >
                  {r.supplierName}
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              ) : (
                r.supplierName
              )}
              {r.hasMeeting && <div className="mt-0.5 text-xs text-success">כולל בקשת פגישה</div>}
            </td>
            <td className={`${TD} text-text-muted`}>{CHANNEL_LABEL[r.channel] ?? r.channel}</td>
            <td className={TD}>
              <select
                value={r.status}
                onChange={(e) => onStatusChange(r.id, e.target.value)}
                aria-label="סטטוס הפניה"
                className={cn(
                  "h-11 sm:h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
                  STATUS_COLOR[r.status] ?? "border-border"
                )}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </td>
            <td className={`${TD} text-text-muted`}>{r.followUpCount}</td>
            <td className={`${TD} whitespace-nowrap text-text-muted`}>{formatDate(r.createdAt)}</td>
            <td className={`${TD} min-w-[200px]`}>
              <input
                type="text"
                value={r.adminNotes}
                onChange={(e) => onNotesChange(r.id, e.target.value)}
                onBlur={(e) => patch(r.id, { adminNotes: e.target.value })}
                placeholder="הוסיפו הערה…"
                aria-label="הערות"
                className={cn(FIELD, "h-11 sm:h-9 text-xs")}
              />
            </td>
            <td className={`${TD} whitespace-nowrap`}>
              <Link
                href={`/admin/evidence?customerId=${r.customerId}&supplierId=${r.supplierId}`}
                className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-primary-strong hover:bg-primary-wash"
              >
                <FileSearch className="h-3.5 w-3.5" />
                ציר זמן
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </AdminTable>
  );
}
