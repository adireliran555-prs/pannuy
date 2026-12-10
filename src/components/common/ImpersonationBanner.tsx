"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, ArrowRight } from "lucide-react";

interface Status {
  impersonating: boolean;
  kind?: "customer" | "supplier";
  label?: string;
  redirect?: string;
}

export default function ImpersonationBanner() {
  const [status, setStatus] = useState<Status | null>(null);
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    fetch("/api/impersonation-status", { cache: "no-store" })
      .then((r) => r.json())
      .then((s: Status) => {
        setStatus(s);
        if (!s.impersonating && s.redirect) {
          window.location.href = s.redirect;
        }
      })
      .catch(() => setStatus({ impersonating: false }));
  }, []);

  if (!status?.impersonating) return null;

  const stop = async () => {
    setStopping(true);
    const res = await fetch("/api/admin/stop-impersonate", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.redirect) window.location.href = j.redirect;
    else setStopping(false);
  };

  const kindLabel = status.kind === "supplier" ? "כספק" : "כלקוח";

  return (
    <div
      role="status"
      className="sticky top-0 z-[100] flex items-center justify-between gap-3 bg-warning px-4 py-2 text-white shadow-[var(--shadow-card)]"
    >
      <span className="flex min-w-0 items-center gap-2 text-sm font-bold">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span className="truncate">צפייה {kindLabel}: {status.label}</span>
      </span>
      <button
        onClick={stop}
        disabled={stopping}
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3.5 text-xs font-bold text-warning hover:bg-warning-light disabled:opacity-50"
      >
        חזרה לפאנל ניהול
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
