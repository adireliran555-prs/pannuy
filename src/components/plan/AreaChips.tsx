"use client";

import { REGIONS } from "@/lib/regions";
import { cn } from "@/lib/utils";

interface AreaChipsProps {
  value: string[];
  onChange: (value: string[]) => void;
}

/** Multi-select pill chips for the event region(s). */
export default function AreaChips({ value, onChange }: AreaChipsProps) {
  const toggle = (id: string) => {
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id]
    );
  };

  return (
    <div className="flex flex-wrap gap-2">
      {REGIONS.map((region) => {
        const selected = value.includes(region.id);
        return (
          <button
            key={region.id}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(region.id)}
            className={cn(
              "min-h-11 rounded-full border px-4 py-2 text-sm font-semibold",
              selected
                ? "border-primary-strong bg-primary-strong text-white"
                : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong hover:bg-primary-wash"
            )}
          >
            {region.label}
          </button>
        );
      })}
    </div>
  );
}
