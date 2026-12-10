"use client";

import { CalendarX } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimeSlotPickerProps {
  slots: string[];
  selectedSlot?: string | null;
  onSlotSelect: (slot: string) => void;
  className?: string;
}

export default function TimeSlotPicker({
  slots,
  selectedSlot,
  onSlotSelect,
  className,
}: TimeSlotPickerProps) {
  if (slots.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl bg-surface px-4 py-5 text-sm text-text-muted">
        <CalendarX className="h-4 w-4 shrink-0" />
        אין שעות פנויות ביום זה. נסו יום אחר.
      </div>
    );
  }

  return (
    <div className={cn("grid grid-cols-3 gap-2 sm:grid-cols-4", className)}>
      {slots.map((slot) => {
        const isSelected = slot === selectedSlot;
        return (
          <button
            key={slot}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSlotSelect(slot)}
            className={cn(
              "tnum h-11 rounded-xl border px-3 text-sm font-semibold",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-strong focus-visible:ring-offset-2",
              isSelected
                ? "border-primary-strong bg-primary-strong text-white"
                : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
            )}
            dir="ltr"
          >
            {slot}
          </button>
        );
      })}
    </div>
  );
}
