"use client";

import { VIBE_TAGS } from "@/lib/event-planning";
import { cn } from "@/lib/utils";

interface VibeChipsProps {
  value: string[];
  onChange: (value: string[]) => void;
}

/** Multi-select pill chips for the event vibe/style. */
export default function VibeChips({ value, onChange }: VibeChipsProps) {
  const toggle = (id: string) => {
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id]
    );
  };

  return (
    <div className="flex flex-wrap gap-2">
      {VIBE_TAGS.map((tag) => {
        const selected = value.includes(tag.id);
        return (
          <button
            key={tag.id}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(tag.id)}
            className={cn(
              "min-h-11 rounded-full border px-4 py-2 text-sm font-semibold",
              selected
                ? "border-primary-strong bg-primary-strong text-white"
                : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong hover:bg-primary-wash"
            )}
          >
            {tag.label}
          </button>
        );
      })}
    </div>
  );
}
