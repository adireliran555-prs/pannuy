"use client";

import { useState } from "react";
import { Check, CheckCircle, Loader2, X } from "lucide-react";

export default function RespondButtons({
  referralId,
  initialStatus,
}: {
  referralId: string;
  initialStatus: string;
}) {
  const resolved = ["CONNECTED", "CONVERTED", "LOST", "NO_ANSWER"].includes(initialStatus);
  const [done, setDone] = useState<null | "connected" | "not_connected">(
    initialStatus === "CONNECTED" || initialStatus === "CONVERTED"
      ? "connected"
      : resolved
        ? "not_connected"
        : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAnswer, setLastAnswer] = useState<"connected" | "not_connected" | null>(null);

  const respond = async (answer: "connected" | "not_connected") => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setLastAnswer(answer);
    try {
      const res = await fetch(`/api/referrals/${referralId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(typeof j.error === "string" ? j.error : "לא הצלחנו לשמור את התשובה. נסו שוב.");
        return;
      }
      setDone(answer);
    } catch {
      setError("שגיאת תקשורת. בדקו את החיבור ונסו שוב.");
    } finally {
      setLoading(false);
    }
  };

  if (done === "connected") {
    return (
      <p
        role="status"
        className="rise flex items-center justify-center gap-2 rounded-2xl border border-success/20 bg-success-light px-4 py-4 text-lg font-semibold text-success"
      >
        <CheckCircle className="h-5 w-5 flex-shrink-0" />
        מעולה! שמחים שנוצר קשר
      </p>
    );
  }
  if (done === "not_connected") {
    return (
      <p role="status" className="rise rounded-2xl bg-surface px-4 py-4 text-center text-text-muted">
        תודה על העדכון. נדאג לבדוק מה קרה ונחזור אליכם.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={loading}
        onClick={() => respond("connected")}
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary-strong px-6 font-bold text-white shadow-[0_6px_16px_-6px_rgb(122_86_54/0.55)] hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && lastAnswer === "connected" ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Check className="h-5 w-5" />
        )}
        כן, יצרנו קשר
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => respond("not_connected")}
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-6 font-bold text-text-main hover:border-primary-strong hover:bg-primary-wash disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && lastAnswer === "not_connected" ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <X className="h-5 w-5" />
        )}
        לא, עדיין לא
      </button>
      {error && (
        <div role="alert" className="rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-center text-sm font-medium text-danger">
          {error}
          {lastAnswer && (
            <button
              type="button"
              disabled={loading}
              onClick={() => respond(lastAnswer)}
              className="mx-auto mt-1 block min-h-11 px-3 font-bold underline"
            >
              נסו שוב
            </button>
          )}
        </div>
      )}
    </div>
  );
}
