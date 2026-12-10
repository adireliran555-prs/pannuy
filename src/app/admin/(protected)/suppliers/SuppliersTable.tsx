"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Check, X, ExternalLink, LogIn, AlertTriangle, ChevronDown, Save, Trash2 } from "lucide-react";
import { cn, formatRelativeHebrew } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import { ACTION, AdminEmpty, AdminTable, FIELD, TD, TH, TR, chip } from "../_ui";

const ROW_LINK =
  "inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-text-muted hover:bg-primary-wash hover:text-primary-strong disabled:cursor-not-allowed disabled:opacity-50";

interface Row {
  id: string;
  slug: string;
  name: string;
  phone: string;
  city: string;
  categoryLabel: string;
  rating: number;
  ratingCount: number;
  isVerified: boolean;
  isActive: boolean;
  warningCount: number;
  pendingPhotos: number;
  highlights: string[];
  createdAt: string;
  meetings: number;
  views: number;
}

export default function SuppliersTable({ initialRows }: { initialRows: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "verified" | "unverified" | "inactive">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filtered = rows.filter((r) => {
    if (q && !`${r.name} ${r.city} ${r.phone}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === "verified" && !r.isVerified) return false;
    if (filter === "unverified" && r.isVerified) return false;
    if (filter === "inactive" && r.isActive) return false;
    return true;
  });

  const toggle = async (id: string, field: "isVerified" | "isActive", value: boolean) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/suppliers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    setBusyId(null);
    if (res.ok) {
      setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
      router.refresh();
    }
  };

  const impersonate = async (id: string) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/impersonate/supplier/${id}`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.redirect) window.location.href = j.redirect;
    else setBusyId(null);
  };

  const issueWarning = async (id: string) => {
    const reasonHe = window.prompt("סיבת האזהרה (תוצג לספק):");
    if (!reasonHe || !reasonHe.trim()) return;
    setBusyId(id);
    const res = await fetch(`/api/admin/suppliers/${id}/warning`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reasonHe: reasonHe.trim() }),
    });
    const j = await res.json().catch(() => ({}));
    setBusyId(null);
    if (res.ok) {
      setRows((rs) =>
        rs.map((r) =>
          r.id === id
            ? { ...r, warningCount: j.warningCount ?? r.warningCount + 1, isActive: j.deactivated ? false : r.isActive }
            : r
        )
      );
      router.refresh();
    }
  };

  const saveHighlights = async (id: string, lines: string[]) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/suppliers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ highlights: lines }),
    });
    setBusyId(null);
    if (res.ok) {
      const cleaned = lines.map((l) => l.trim()).filter((l) => l.length > 0);
      setRows((rs) => rs.map((r) => (r.id === id ? { ...r, highlights: cleaned } : r)));
      router.refresh();
    }
  };

  const removeSupplier = async (id: string) => {
    setDeleteError(null);
    setBusyId(id);
    const res = await fetch(`/api/admin/suppliers/${id}`, { method: "DELETE" });
    const j = await res.json().catch(() => ({}));
    setBusyId(null);
    if (res.ok) {
      setRows((rs) => rs.filter((r) => r.id !== id));
      setExpandedId(null);
      setDeleteTarget(null);
      router.refresh();
      return;
    }
    setDeleteError(typeof j.error === "string" ? j.error : "מחיקה נכשלה");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש לפי שם, עיר, טלפון…"
            aria-label="חיפוש ספקים"
            className={cn(FIELD, "ps-9")}
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="סינון">
          {([
            ["all", "הכל"],
            ["verified", "מאומתים"],
            ["unverified", "לא מאומתים"],
            ["inactive", "לא פעילים"],
          ] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={chip(filter === k)}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <AdminEmpty>לא נמצאו ספקים</AdminEmpty>
      ) : (
        <AdminTable minWidth="min-w-[980px]">
          <thead>
            <tr>
              <th className={TH}>שם</th>
              <th className={TH}>קטגוריה</th>
              <th className={TH}>עיר</th>
              <th className={TH}>פגישות</th>
              <th className={TH}>צפיות</th>
              <th className={TH}>סטטוס</th>
              <th className={TH}>תאריך הצטרפות</th>
              <th className={TH}><span className="sr-only">פעולות</span></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <FragmentRow key={r.id}>
                <tr className={TR}>
                  <td className={TD}>
                    <div className="font-semibold text-text-main">{r.name}</div>
                    <div className="text-xs text-text-muted"><span dir="ltr">{r.phone}</span></div>
                  </td>
                  <td className={`${TD} text-text-muted`}>{r.categoryLabel}</td>
                  <td className={`${TD} text-text-muted`}>{r.city}</td>
                  <td className={`${TD} text-text-main`}>{r.meetings}</td>
                  <td className={`${TD} text-text-main`}>{r.views}</td>
                  <td className={TD}>
                    <div className="flex flex-wrap gap-1.5">
                      <Pill on={r.isVerified} onClick={() => toggle(r.id, "isVerified", !r.isVerified)} disabled={busyId === r.id} onLabel="מאומת" offLabel="לא מאומת" />
                      <Pill on={r.isActive} onClick={() => toggle(r.id, "isActive", !r.isActive)} disabled={busyId === r.id} onLabel="פעיל" offLabel="כבוי" greenWhenOn />
                      {r.pendingPhotos > 0 && (
                        <span className="inline-flex min-h-7 items-center rounded-full border border-warning/25 bg-warning-light px-2.5 text-xs font-semibold text-warning">
                          {r.pendingPhotos} תמונות בבדיקה
                        </span>
                      )}
                      {r.warningCount > 0 && (
                        <span className="inline-flex min-h-7 items-center gap-1 rounded-full border border-danger/25 bg-danger-light px-2.5 text-xs font-semibold text-danger">
                          <AlertTriangle className="h-3 w-3" />
                          {r.warningCount} אזהרות
                        </span>
                      )}
                    </div>
                  </td>
                  <td className={`${TD} whitespace-nowrap text-xs text-text-muted`}>
                    {formatRelativeHebrew(r.createdAt)}
                  </td>
                  <td className={TD}>
                    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                      <Link href={`/suppliers/${r.slug}`} target="_blank" className={ROW_LINK}>
                        <ExternalLink className="h-3.5 w-3.5" />
                        פרופיל
                      </Link>
                      <button onClick={() => impersonate(r.id)} disabled={busyId === r.id} className={ROW_LINK}>
                        <LogIn className="h-3.5 w-3.5" />
                        צפו כספק
                      </button>
                      <button
                        onClick={() => setExpandedId((id) => (id === r.id ? null : r.id))}
                        aria-expanded={expandedId === r.id}
                        className={cn(ROW_LINK, expandedId === r.id && "bg-primary-wash text-primary-strong")}
                      >
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", expandedId === r.id && "rotate-180")} />
                        ניהול
                      </button>
                    </div>
                  </td>
                </tr>
                {expandedId === r.id && (
                  <tr className="bg-surface">
                    <td colSpan={8} className="border-b border-border px-4 py-5">
                      <SupplierDetail
                        row={r}
                        busy={busyId === r.id}
                        onWarn={() => issueWarning(r.id)}
                        onSaveHighlights={(lines) => saveHighlights(r.id, lines)}
                        onDelete={() => { setDeleteError(null); setDeleteTarget({ id: r.id, name: r.name }); }}
                      />
                    </td>
                  </tr>
                )}
              </FragmentRow>
            ))}
          </tbody>
        </AdminTable>
      )}

      <Modal
        open={deleteTarget !== null}
        onClose={() => { if (busyId === null) setDeleteTarget(null); }}
        title="מחיקת ספק"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-text-main leading-relaxed">
              למחוק לצמיתות את הספק &quot;{deleteTarget.name}&quot;? יימחקו גם פגישות, ביקורות ונתונים קשורים. לא ניתן לשחזר.
            </p>
            {deleteError && (
              <p role="alert" className="rounded-xl bg-danger-light border border-danger/25 px-3 py-2 text-sm text-danger">
                {deleteError}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => setDeleteTarget(null)}
                className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-border-strong bg-white px-4 text-sm font-semibold text-text-main hover:bg-primary-wash disabled:opacity-50"
              >
                ביטול
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => removeSupplier(deleteTarget.id)}
                className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-danger px-4 text-sm font-semibold text-white hover:bg-[#99201A] disabled:opacity-50"
              >
                {busyId === deleteTarget.id ? "מוחק…" : "מחיקה לצמיתות"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Pill({
  on,
  onClick,
  disabled,
  onLabel,
  offLabel,
  greenWhenOn,
}: {
  on: boolean;
  onClick: () => void;
  disabled?: boolean;
  onLabel: string;
  offLabel: string;
  greenWhenOn?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={cn(
        "inline-flex min-h-11 sm:min-h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50",
        on
          ? greenWhenOn
            ? "border-success/25 bg-success-light text-success hover:border-success/50"
            : "border-[#3B546E]/20 bg-[#EEF2F6] text-[#3B546E] hover:border-[#3B546E]/45"
          : "border-border bg-white text-text-muted hover:border-border-strong hover:text-text-main"
      )}
    >
      {on ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {on ? onLabel : offLabel}
    </button>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <Fragment>{children}</Fragment>;
}

function SupplierDetail({
  row,
  busy,
  onWarn,
  onSaveHighlights,
  onDelete,
}: {
  row: Row;
  busy: boolean;
  onWarn: () => void;
  onSaveHighlights: (lines: string[]) => void;
  onDelete: () => void;
}) {
  const [text, setText] = useState(row.highlights.join("\n"));
  const dirty = text !== row.highlights.join("\n");

  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-3">
      {/* Warnings */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-text-main">אזהרות</h4>
          <span className="text-xs text-text-muted">{row.warningCount} עד כה</span>
        </div>
        <p className="text-xs text-text-muted leading-relaxed">
          הוצאת אזהרה תירשם ותוצג לספק. שתי אזהרות יכבו את הספק אוטומטית.
        </p>
        <button
          onClick={onWarn}
          disabled={busy}
          className={ACTION.danger}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          הוצאת אזהרה
        </button>
      </div>

      {/* Highlights */}
      <div className="space-y-2">
        <h4 className="font-bold text-sm text-text-main">נקודות חוזק</h4>
        <p className="text-xs text-text-muted">נקודת חוזק אחת בכל שורה.</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          dir="rtl"
          className={cn(FIELD, "h-auto resize-y py-2.5")}
          placeholder={"לדוגמה:\nשירות מהיר ואדיב\nניסיון של מעל 10 שנים"}
        />
        <button
          onClick={() => onSaveHighlights(text.split("\n"))}
          disabled={busy || !dirty}
          className={ACTION.primary}
        >
          <Save className="h-3.5 w-3.5" />
          שמירה
        </button>
      </div>

      {/* Delete */}
      <div className="space-y-2">
        <h4 className="font-bold text-sm text-text-main">מחיקת ספק</h4>
        <p className="text-xs text-text-muted leading-relaxed">
          מוחק את הספק לצמיתות מהמערכת, כולל פגישות, ביקורות ותמונות. לא ניתן לשחזר.
        </p>
        <button
          onClick={onDelete}
          disabled={busy}
          className={ACTION.danger}
        >
          <Trash2 className="h-3.5 w-3.5" />
          מחיקת ספק
        </button>
      </div>
    </div>
  );
}

