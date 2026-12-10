"use client";

import { cn } from "@/lib/utils";

interface KosherToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
}

const OPTIONS: { value: boolean; label: string }[] = [
  { value: true, label: "כן, כשר" },
  { value: false, label: "לא נדרש" },
];

/** Yes/no segmented control for the kosher requirement. */
export default function KosherToggle({ value, onChange }: KosherToggleProps) {
  return (
    <div className="flex gap-1 rounded-full bg-[#F1EBE2] p-1">
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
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
