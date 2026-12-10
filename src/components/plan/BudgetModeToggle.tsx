"use client";

import type { BudgetMode } from "@prisma/client";
import { cn } from "@/lib/utils";

interface BudgetModeToggleProps {
  value: BudgetMode;
  onChange: (mode: BudgetMode) => void;
}

const OPTIONS: { mode: BudgetMode; label: string }[] = [
  { mode: "TOTAL", label: "תקציב כולל" },
  { mode: "PER_GUEST", label: "לפי אורח" },
];

/** Segmented control for choosing how the budget is entered. */
export default function BudgetModeToggle({
  value,
  onChange,
}: BudgetModeToggleProps) {
  return (
    <div className="flex gap-1 rounded-full bg-[#F1EBE2] p-1">
      {OPTIONS.map((opt) => {
        const active = value === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.mode)}
            className={cn(
              "min-h-11 flex-1 rounded-full py-2 text-sm font-semibold",
              active
                ? "bg-white text-text-main shadow-[var(--shadow-card)]"
                : "text-text-muted hover:text-text-main"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
