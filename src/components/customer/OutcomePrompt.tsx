"use client";

import { useState } from "react";
import { CheckCircle, Loader2, MessageCircle } from "lucide-react";
import Input from "@/components/ui/Input";
import { cn } from "@/lib/utils";

type Outcome = "NOT_CONTACTED" | "TALKING" | "CLOSED" | "CLOSED_ELSEWHERE" | "NOT_CLOSING";

const OPTIONS: { value: Outcome; label: string }[] = [
  { value: "CLOSED", label: "סגרנו איתו/ה" },
  { value: "TALKING", label: "עדיין מדברים" },
  { value: "CLOSED_ELSEWHERE", label: "סגרנו עם ספק אחר" },
  { value: "NOT_CLOSING", label: "החלטנו לא להתקדם" },
  { value: "NOT_CONTACTED", label: "לא דיברנו בסוף" },
];

interface Props {
  referralId: string;
  supplierName: string;
  onDone?: (outcome: Outcome) => void;
  className?: string;
}

/** "Did you talk to {supplier}? What happened?" — one referral. */
export default function OutcomePrompt({ referralId, supplierName, onDone, className }: Props) {
  const [selected, setSelected] = useState<Outcome | null>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (outcome: Outcome) => {
    setLoading(true);
    setError(null);
    try {
      const n = Number(amount.replace(/[^\d]/g, ""));
      const res = await fetch(`/api/referrals/${referralId}/outcome`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, ...(outcome === "CLOSED" && n > 0 ? { amountIls: n } : {}) }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(typeof j.error === "string" ? j.error : "לא הצלחנו לשמור. נסו שוב.");
        return;
      }
      setDone(true);
      onDone?.(outcome);
    } catch {
      setError("שגיאת תקשורת. נסו שוב.");
    } finally {
      setLoading(false);
    }
  };

  const pick = (o: Outcome) => {
    setSelected(o);
    if (o !== "CLOSED") void submit(o);
  };

  if (done) {
    return (
      <div
        role="status"
        className={cn(
          "rise flex items-center gap-2.5 rounded-2xl border border-success/20 bg-success-light p-4 text-sm font-semibold text-success",
          className
        )}
      >
        <CheckCircle className="h-5 w-5 flex-shrink-0" />
        תודה על העדכון לגבי {supplierName}
      </div>
    );
  }

  return (
    <div className={cn("space-y-4 rounded-2xl border border-primary/30 bg-primary-wash p-4 sm:p-5", className)}>
      <div className="flex items-start gap-3">
        <MessageCircle className="mt-1 h-5 w-5 flex-shrink-0 text-primary-strong" />
        <div>
          <p className="font-display text-lg font-bold leading-tight text-text-main">דיברתם עם {supplierName}? מה קרה?</p>
          <p className="mt-1 text-sm text-text-muted">העדכון עוזר לנו לשמור על הספקים ברמה הגבוהה ביותר.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            disabled={loading}
            onClick={() => pick(o.value)}
            aria-pressed={selected === o.value}
            className={cn(
              "min-h-11 rounded-xl border px-4 py-2.5 text-start text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
              selected === o.value
                ? "border-primary-strong bg-primary-strong text-white"
                : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      {selected === "CLOSED" && (
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <Input
              label="כמה סגרתם? (₪, לא חובה)"
              type="text"
              inputMode="numeric"
              ltr
              placeholder="לדוגמה: 8500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => submit("CLOSED")}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary-strong px-7 text-sm font-bold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "שומר…" : "שליחה"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">{error}</p>
      )}
    </div>
  );
}
