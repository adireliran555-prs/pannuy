"use client";

import { cn } from "@/lib/utils";
import { formatIls } from "@/lib/event-planning";

interface BudgetBarProps {
  total: number;
  committed: number;
  overBudget: boolean;
  projectedTotal?: number;
  className?: string;
}

/** Horizontal budget meter: committed spend vs total, with an optional
 *  projected-total marker (committed + allocations for remaining items). */
export default function BudgetBar({
  total,
  committed,
  overBudget,
  projectedTotal,
  className,
}: BudgetBarProps) {
  const pct = total > 0 ? Math.min(100, Math.round((committed / total) * 100)) : 0;
  const projPct =
    total > 0 && projectedTotal !== undefined
      ? Math.min(100, Math.round((projectedTotal / total) * 100))
      : null;
  const remaining = total - committed;

  return (
    <div className={className}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-text-muted">שובץ עד כה</p>
          <p
            dir="ltr"
            className={cn(
              "font-display tnum text-3xl font-bold leading-tight",
              overBudget ? "text-danger" : "text-text-main"
            )}
          >
            {formatIls(committed)}
          </p>
        </div>
        <p className="tnum pb-1 text-sm text-text-muted">
          מתוך <span dir="ltr">{formatIls(total)}</span>
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="ניצול התקציב"
        className="relative h-2 overflow-hidden rounded-full bg-border"
      >
        <div
          className={cn(
            "h-full w-full origin-right rounded-full transition-transform duration-700 ease-out",
            overBudget ? "bg-danger" : "bg-primary-strong"
          )}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
        {projPct !== null && projPct > pct && (
          <div
            className="absolute top-0 h-full w-0.5 bg-text-main/50"
            style={{ right: `${projPct}%` }}
            title="תחזית לפי ההקצאות"
          />
        )}
      </div>

      <p
        className={cn(
          "tnum mt-2.5 text-sm font-semibold",
          overBudget ? "text-danger" : "text-success"
        )}
      >
        {overBudget ? (
          <>חריגה מהתקציב: <span dir="ltr">{formatIls(Math.abs(remaining))}</span></>
        ) : (
          <>נותרו לשיבוץ: <span dir="ltr">{formatIls(remaining)}</span></>
        )}
      </p>
    </div>
  );
}
