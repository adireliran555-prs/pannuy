"use client";

import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import CalendarPicker from "@/components/common/CalendarPicker";
import Modal from "@/components/ui/Modal";
import { cn, formatIsoDateHebrew, formatIsoDateShort, parseIsoDate, toIsoDate } from "@/lib/utils";

interface DatePickerFieldProps {
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  modalTitle?: string;
  error?: string;
  minDate?: Date;
  className?: string;
  triggerClassName?: string;
  variant?: "field" | "chip" | "ghost";
  clearable?: boolean;
}

export default function DatePickerField({
  value,
  onChange,
  placeholder = "בחרו תאריך",
  modalTitle = "בחרו תאריך",
  error,
  minDate = new Date(),
  className,
  triggerClassName,
  variant = "field",
  clearable = false,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = (date: Date) => {
    onChange(toIsoDate(date));
    setOpen(false);
  };

  const displayLabel = value
    ? variant === "chip"
      ? formatIsoDateShort(value)
      : formatIsoDateHebrew(value)
    : placeholder;

  const selectedDate = value ? parseIsoDate(value) : null;

  if (variant === "ghost") {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "flex w-full items-center justify-between gap-2 border-0 bg-transparent px-0 py-1.5 text-lg font-medium text-start",
            value ? "text-text-main" : "text-text-muted",
            triggerClassName
          )}
        >
          <span className="truncate">{displayLabel}</span>
          <CalendarDays className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
        </button>

        {error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}

        <Modal open={open} onClose={() => setOpen(false)} title={modalTitle} size="sm">
          <div className="-mx-2 rounded-2xl bg-surface p-3 sm:p-4">
            <CalendarPicker
              key={value || "new"}
              selectedDate={selectedDate}
              onDaySelect={handleSelect}
              minDate={minDate}
            />
          </div>
        </Modal>
      </div>
    );
  }

  if (variant === "chip") {
    return (
      <div className={className}>
        <div
          className={cn(
            "inline-flex h-11 items-center overflow-hidden whitespace-nowrap rounded-full border text-sm font-semibold transition-colors",
            value
              ? "border-primary-strong bg-primary-strong text-white"
              : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash",
            triggerClassName
          )}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            data-no-press
            className="tnum flex h-full cursor-pointer items-center gap-2 ps-4 pe-3"
          >
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
            {value ? displayLabel : placeholder}
          </button>
          {clearable && value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="flex h-full w-10 items-center justify-center hover:bg-white/15"
              aria-label="נקו תאריך"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <Modal open={open} onClose={() => setOpen(false)} title={modalTitle} size="sm">
          <div className="-mx-2 rounded-2xl bg-surface p-3 sm:p-4">
            <CalendarPicker
              key={value || "new"}
              selectedDate={selectedDate}
              onDaySelect={handleSelect}
              minDate={minDate}
            />
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        data-no-press
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(
          "h-12 w-full min-w-0 rounded-xl border border-border-strong/70 bg-white px-4 text-base text-text-main transition-[border-color,box-shadow] duration-200",
          "hover:border-border-strong focus:outline-none focus-visible:border-primary-strong focus-visible:ring-4 focus-visible:ring-primary/15",
          "flex cursor-pointer items-center justify-between gap-2 text-start",
          error && "border-danger",
          triggerClassName
        )}
      >
        <span className={cn("min-w-0 truncate", value ? "text-text-main" : "text-text-muted")}>
          {displayLabel}
        </span>
        <CalendarDays className="h-5 w-5 shrink-0 text-text-muted" aria-hidden />
      </button>

      {error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}

      <Modal open={open} onClose={() => setOpen(false)} title={modalTitle} size="sm">
        <div className="-mx-2 rounded-2xl bg-surface p-3 sm:p-4">
          <CalendarPicker
            key={value || "new"}
            selectedDate={selectedDate}
            onDaySelect={handleSelect}
            minDate={minDate}
          />
        </div>
      </Modal>
    </div>
  );
}
