"use client";

import { Briefcase, Cake, Check, Gem, PartyPopper, Star, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EVENT_TYPES } from "@/lib/event-types";

const EVENT_ICONS: Record<string, LucideIcon> = {
  wedding: Gem,
  bar_mitzvah: Star,
  birthday: Cake,
  corporate: Briefcase,
};

interface EventTypePickerProps {
  value: string[];
  onChange: (ids: string[]) => void;
  /** Single-select (customer onboarding) vs multi-select (supplier profile). */
  multiple?: boolean;
  label?: string;
  hint?: string;
  className?: string;
}

export default function EventTypePicker({
  value,
  onChange,
  multiple = true,
  label = "סוגי אירועים",
  hint,
  className,
}: EventTypePickerProps) {
  const toggle = (id: string) => {
    if (multiple) {
      onChange(
        value.includes(id) ? value.filter((v) => v !== id) : [...value, id]
      );
      return;
    }
    onChange([id]);
  };

  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-semibold text-text-main">
        {label}
      </label>
      {hint && (
        <p className="text-xs text-text-muted mb-2">{hint}</p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {EVENT_TYPES.map(({ id, label: eventLabel }) => {
          const selected = value.includes(id);
          const Icon = EVENT_ICONS[id] ?? PartyPopper;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => toggle(id)}
              className={cn(
                "flex min-h-12 items-center gap-2.5 rounded-xl border px-3.5 py-3 text-start text-sm font-semibold",
                selected
                  ? "border-primary-strong bg-primary-strong text-white"
                  : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
              )}
            >
              <Icon
                className={cn("h-[18px] w-[18px] shrink-0", selected ? "text-white" : "text-primary-strong")}
                aria-hidden
              />
              <span className="flex-1">{eventLabel}</span>
              {multiple && selected && (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
