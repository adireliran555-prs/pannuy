"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, ShieldCheck, Search, ChevronDown } from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { AdminEmpty, FIELD } from "../_ui";
import type { EvidenceRow } from "@/lib/evidence-query";

const TYPE_LABEL: Record<string, string> = {
  PROFILE_VIEW: "צפייה בפרופיל",
  SUPPLIER_CONTACT_EXPOSED: "טלפון הספק נחשף ללקוח",
  CUSTOMER_CONTACT_EXPOSED: "טלפון הלקוח נחשף לספק",
  WHATSAPP_TAP: "לחיצה על וואטסאפ",
  SUPPLIER_SAVED: "ספק נשמר",
  SUPPLIER_UNSAVED: "ספק הוסר מהשמורים",
  MEETING_REQUESTED: "בקשת פגישה",
  MEETING_CONFIRMED: "פגישה אושרה",
  MEETING_REJECTED: "פגישה נדחתה",
  MEETING_CANCELLED: "פגישה בוטלה",
  MEETING_COMPLETED: "אירוע הושלם",
  REVIEW_CREATED: "ביקורת נכתבה",
  REFERRAL_FOLLOWUP_SENT: "תזכורת ללקוח נשלחה",
  CUSTOMER_OUTCOME_REPORTED: "הלקוח דיווח על תוצאה",
  DEAL_REPORTED: "הספק דיווח על עסקה",
  DEAL_REPORT_STATUS_CHANGED: "סטטוס דיווח עסקה שונה",
  CUSTOMER_LOGIN: "התחברות לקוח",
  SUPPLIER_LOGIN: "התחברות ספק",
  SUPPLIER_PROFILE_UPDATED: "פרופיל ספק עודכן",
  ADMIN_ACTION: "פעולת אדמין",
  AGENT_EARNING_CREATED: "עמלת סוכן נוצרה",
};

const ACTOR_LABEL: Record<string, string> = {
  customer: "לקוח",
  supplier: "ספק",
  admin: "אדמין",
  agent: "סוכן",
  system: "מערכת",
  anonymous: "אנונימי",
};

const EXPOSURE_TYPES = new Set(["SUPPLIER_CONTACT_EXPOSED", "CUSTOMER_CONTACT_EXPOSED", "WHATSAPP_TAP"]);

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "medium" });
}

interface Filters {
  customerId: string;
  supplierId: string;
  customer: string;
  supplier: string;
  type: string;
  from: string;
  to: string;
}

function toQuery(f: Filters, extra?: Record<string, string>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...f, ...(extra ?? {}) })) if (v) sp.set(k, v);
  return sp.toString();
}

export default function EvidenceExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>({
    customerId: searchParams.get("customerId") ?? "",
    supplierId: searchParams.get("supplierId") ?? "",
    customer: searchParams.get("customer") ?? "",
    supplier: searchParams.get("supplier") ?? "",
    type: searchParams.get("type") ?? "",
    from: searchParams.get("from") ?? "",
    to: searchParams.get("to") ?? "",
  });
  const [rows, setRows] = useState<EvidenceRow[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [verify, setVerify] = useState<{ ok: boolean; checked: number; brokenAtSeq?: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const load = useCallback(
    async (f: Filters, cursor?: string | null) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/evidence?${toQuery(f, cursor ? { cursor } : undefined)}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error ?? "שגיאה");
        setRows((prev) => (cursor ? [...prev, ...json.data.rows] : json.data.rows));
        setNextCursor(json.data.nextCursor);
      } catch (e) {
        setError(e instanceof Error ? e.message : "שגיאה בטעינה");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Initial fetch — SWR-style: a microtask so the effect itself does not set state.
  useEffect(() => {
    const t = setTimeout(() => void load(filters), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    router.replace(`/admin/evidence?${toQuery(filters)}`);
    void load(filters);
  };

  const clearPair = () => {
    const f = { ...filters, customerId: "", supplierId: "" };
    setFilters(f);
    router.replace(`/admin/evidence?${toQuery(f)}`);
    void load(f);
  };

  const runVerify = async () => {
    setVerifying(true);
    setVerify(null);
    try {
      const res = await fetch("/api/admin/evidence/verify");
      const json = await res.json();
      if (json.success) setVerify(json.data);
      else setError(json.error ?? "שגיאה באימות");
    } finally {
      setVerifying(false);
    }
  };

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const pairLocked = Boolean(filters.customerId || filters.supplierId);

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-border bg-white p-4">
        {pairLocked && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-warning/25 bg-warning-light px-3 py-2 text-xs text-text-main">
            <span className="font-semibold text-warning">מסונן לזוג לקוח↔ספק ספציפי</span>
            {rows[0]?.customerName && <span>לקוח: {rows[0].customerName}</span>}
            {rows[0]?.supplierName && <span>ספק: {rows[0].supplierName}</span>}
            <button
              type="button"
              onClick={clearPair}
              className="ms-auto min-h-11 sm:min-h-8 rounded-full px-2 font-semibold text-primary-strong underline hover:text-primary-dark"
            >
              נקו סינון זוג
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <input
            className={FIELD}
            placeholder="לקוח: שם או טלפון"
            aria-label="לקוח: שם או טלפון"
            value={filters.customer}
            onChange={(e) => setFilters({ ...filters, customer: e.target.value })}
          />
          <input
            className={FIELD}
            placeholder="ספק: שם / slug / טלפון"
            aria-label="ספק: שם, slug או טלפון"
            value={filters.supplier}
            onChange={(e) => setFilters({ ...filters, supplier: e.target.value })}
          />
          <select
            className={FIELD}
            aria-label="סוג אירוע"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="">כל סוגי האירועים</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input
            type="date"
            dir="ltr"
            className={cn(FIELD, "tnum")}
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            aria-label="מתאריך"
          />
          <input
            type="date"
            dir="ltr"
            className={cn(FIELD, "tnum")}
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            aria-label="עד תאריך"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={applyFilters} isLoading={loading}>
            <Search className="h-4 w-4" />
            חיפוש
          </Button>
          <a
            href={`/api/admin/evidence/export?${toQuery(filters)}`}
            className="pressable inline-flex min-h-10 items-center gap-2 rounded-full border border-border-strong bg-white px-4 text-sm font-semibold text-primary-strong hover:border-primary-strong/60 hover:bg-primary-wash"
          >
            <Download className="h-4 w-4" />
            ייצוא CSV
          </a>
          <Button size="sm" variant="secondary" onClick={runVerify} isLoading={verifying}>
            <ShieldCheck className="h-4 w-4" />
            בדיקת שלמות השרשרת
          </Button>
          {verify && (
            <span
              role="status"
              className={cn(
                "tnum inline-flex min-h-11 sm:min-h-8 items-center rounded-full border px-3 text-xs font-semibold",
                verify.ok
                  ? "border-success/20 bg-success-light text-success"
                  : "border-danger/25 bg-danger-light text-danger"
              )}
            >
              {verify.ok
                ? `השרשרת תקינה: ${verify.checked.toLocaleString("he-IL")} רשומות אומתו`
                : `שרשרת שבורה ברשומה מס׳ ${verify.brokenAtSeq} (אומתו ${verify.checked})`}
            </span>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </div>

      {rows.length === 0 && loading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-white" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5 last:border-b-0">
              <div className="skeleton-shimmer h-4 w-28 rounded-full" />
              <div className="skeleton-shimmer h-5 w-32 rounded-full" />
              <div className="skeleton-shimmer h-4 w-40 rounded-full" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <AdminEmpty>אין אירועים לסינון הזה.</AdminEmpty>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-white">
          {rows.map((r) => {
            const open = expanded.has(r.id);
            const exposure = EXPOSURE_TYPES.has(r.type);
            return (
              <div key={r.id} className="border-b border-border/70 last:border-b-0">
                <button
                  type="button"
                  data-no-press
                  onClick={() => toggle(r.id)}
                  aria-expanded={open}
                  className="w-full px-4 py-3 text-start hover:bg-primary-wash/60 focus-visible:outline-offset-[-2px]"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="tnum whitespace-nowrap text-xs text-text-muted" dir="ltr">
                      {formatDateTime(r.createdAt)}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        exposure
                          ? "border-warning/25 bg-warning-light text-warning"
                          : r.type === "ADMIN_ACTION"
                            ? "border-primary/30 bg-primary-wash text-primary-dark"
                            : "border-border bg-surface text-text-main"
                      )}
                    >
                      {TYPE_LABEL[r.type] ?? r.type}
                    </span>
                    <span className="text-xs text-text-muted">{ACTOR_LABEL[r.actorType] ?? r.actorType}</span>
                    {r.customerName && (
                      <span className="text-sm">
                        לקוח: <strong className="font-semibold">{r.customerName}</strong>
                        {r.customerPhone && (
                          <span className="tnum text-text-muted" dir="ltr">
                            {" "}
                            {r.customerPhone}
                          </span>
                        )}
                      </span>
                    )}
                    {r.supplierName && (
                      <span className="text-sm">
                        ספק: <strong className="font-semibold">{r.supplierName}</strong>
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        "ms-auto h-4 w-4 text-text-muted transition-transform duration-200",
                        open && "rotate-180"
                      )}
                    />
                  </div>
                </button>
                {open && (
                  <div className="grid grid-cols-1 gap-3 bg-surface px-4 py-4 text-xs sm:grid-cols-2">
                    <dl className="tnum space-y-1.5">
                      <div>
                        <dt className="inline text-text-muted">מס׳ רשומה:</dt>{" "}
                        <dd className="inline" dir="ltr">{r.seq}</dd>
                      </div>
                      <div>
                        <dt className="inline text-text-muted">IP:</dt>{" "}
                        <dd className="inline" dir="ltr">{r.ip ?? "—"}</dd>
                      </div>
                      <div className="break-all">
                        <dt className="inline text-text-muted">דפדפן:</dt>{" "}
                        <dd className="inline" dir="ltr">{r.userAgent ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="inline text-text-muted">מזהה סשן:</dt>{" "}
                        <dd className="inline" dir="ltr">{r.sessionId ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="inline text-text-muted">יעד:</dt>{" "}
                        <dd className="inline">
                          {r.targetType ?? "—"} <span dir="ltr">{r.targetId ?? ""}</span>
                        </dd>
                      </div>
                      <div className="break-all">
                        <dt className="inline text-text-muted">hash:</dt>{" "}
                        <dd className="inline" dir="ltr">{r.hash}</dd>
                      </div>
                    </dl>
                    <pre
                      dir="ltr"
                      className="max-h-64 overflow-auto rounded-xl border border-border bg-white p-3 font-mono text-[11px] leading-relaxed"
                    >
                      {JSON.stringify(r.payload ?? {}, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
          {nextCursor && (
            <div className="p-4 text-center">
              <Button size="sm" variant="secondary" onClick={() => load(filters, nextCursor)} isLoading={loading}>
                טענו עוד
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
